import { CORES, urlDaPartida, type Cor, type Modo, type Nivel } from '../../shared/config';
import { interruptor, segmentos } from '../componentes/controles';
import { abrirDialogo } from '../componentes/dialogo';
import { jogadoresSalvos, type Tela } from '../contexto';
import { NOME_COR, SIMBOLO_COR } from '../cores';
import { desenho, h } from '../dom';
import { ICONES, peaoSVG } from '../desenhos';
import {
  AVATAR_CONVIDADO, AVATAR_MAQUINA, contar, distribuirAssentos, montarConfig, regrasDoModo, type Assento, type Rascunho,
} from '../partida-config';
import { moldura } from './moldura';

/** Fica na memória para quem vai e volta entre as telas. */
let rascunho: Rascunho | undefined;

const RESUMO_MODO: Record<Modo, string> = {
  classico: 'Só o 6 tira da base. A partida completa.',
  rapido: 'Começa com 2 peões fora e captura dá nova jogada.',
};

export function telaPartida(): Tela {
  const jogadores = jogadoresSalvos();
  if (!rascunho) {
    rascunho = { assentos: distribuirAssentos(1, 3, jogadores), regras: regrasDoModo('classico') };
  } else {
    // Quem foi excluído vira convidado.
    for (const cor of CORES) {
      const a = rascunho.assentos[cor];
      if (a.tipo === 'humano' && a.jogadorId && !jogadores.some((j) => j.id === a.jogadorId)) {
        rascunho.assentos[cor] = { tipo: 'humano', jogadorId: null };
      }
    }
  }
  const r = rascunho;

  const contagem = h('div', { class: 'contagem' });
  const lugares = h('div', { class: 'lugares' });
  const opcionais = h('div', { class: 'opcionais' });
  const erro = h('p', { class: 'erro', role: 'alert' });
  const comecar = h('button', { type: 'button', class: 'botao verde grande', onclick: iniciar }, desenho(ICONES.jogar), 'Começar partida');

  function iniciar(): void {
    const montagem = montarConfig(r, jogadores);
    if (montagem.ok) window.location.href = urlDaPartida(montagem.config);
  }

  function mudar(assentos: Rascunho['assentos']): void {
    const foco = document.activeElement?.getAttribute('data-foco');
    r.assentos = assentos;
    pintar();
    if (foco) document.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus();
  }

  function passo(rotulo: string, valor: number, minimo: number, maximo: number, aoMudar: (v: number) => void): HTMLElement {
    const botao = (delta: number, icone: string, verbo: string) =>
      h('button', {
        type: 'button', class: 'botao redondo amarelo', 'aria-label': `${verbo} ${rotulo.toLowerCase()}`, 'data-foco': `${rotulo}${delta}`,
        disabled: valor + delta < minimo || valor + delta > maximo,
        onclick: () => aoMudar(valor + delta),
      }, desenho(icone));
    return h('div', { class: 'passo' },
      h('b', {}, rotulo),
      h('div', {}, botao(-1, ICONES.menos, 'Menos'), h('output', { 'aria-label': rotulo }, String(valor)), botao(1, ICONES.mais, 'Mais')),
    );
  }

  function escolherPessoa(cor: Cor): void {
    const lista = h('div', { class: 'pessoas' });
    const opcoes = [{ id: null as string | null, nome: 'Convidado', avatar: AVATAR_CONVIDADO }, ...jogadores];
    const atual = r.assentos[cor];
    const dialogo = abrirDialogo(`Quem joga de ${NOME_COR[cor].toLowerCase()}?`, lista);
    for (const o of opcoes) {
      const outra = o.id === null ? undefined : CORES.find((c) => { const a = r.assentos[c]; return c !== cor && a.tipo === 'humano' && a.jogadorId === o.id; });
      lista.append(h('button', {
        type: 'button', class: 'botao', 'aria-pressed': String(atual.tipo === 'humano' && atual.jogadorId === o.id),
        onclick: () => {
          const novos = { ...r.assentos, [cor]: { tipo: 'humano', jogadorId: o.id } as Assento };
          // Jogador já sentado em outra cor troca de lugar.
          if (outra) novos[outra] = atual;
          dialogo.close();
          mudar(novos);
        },
      }, h('span', { class: 'retrato', 'aria-hidden': 'true' }, o.avatar), h('span', { class: 'quem' }, h('b', {}, o.nome), outra ? h('small', {}, `agora no ${NOME_COR[outra].toLowerCase()}`) : null)));
    }
    const fechar = h('button', { type: 'button', class: 'botao', onclick: () => dialogo.close() }, 'Cancelar');
    dialogo.append(h('div', { class: 'acoes' },
      h('a', { class: 'botao azul', href: '#/jogadores' }, 'Cadastrar jogadores'), fechar));
  }

  function lugar(cor: Cor): HTMLElement {
    const assento = r.assentos[cor];
    const nome = NOME_COR[cor];
    const tipo = segmentos<Assento['tipo']>(
      `Quem ocupa o ${nome.toLowerCase()}`,
      [['humano', 'Pessoa'], ['maquina', 'Robô'], ['vazio', 'Vazio']],
      assento.tipo,
      (novo) => {
        if (novo === assento.tipo) return;
        const proximo: Assento = novo === 'maquina' ? { tipo: 'maquina', nivel: 'medio' } : novo === 'humano' ? { tipo: 'humano', jogadorId: null } : { tipo: 'vazio' };
        mudar({ ...r.assentos, [cor]: proximo });
      },
    );
    for (const b of tipo.children) b.setAttribute('data-foco', `${cor}-${b.getAttribute('data-valor')}`);

    let detalhe: HTMLElement;
    if (assento.tipo === 'humano') {
      const j = jogadores.find((x) => x.id === assento.jogadorId);
      detalhe = h('button', { type: 'button', class: 'quem-joga', 'data-foco': `${cor}-quem`, onclick: () => escolherPessoa(cor) },
        h('span', { class: 'retrato', 'aria-hidden': 'true' }, j?.avatar ?? AVATAR_CONVIDADO),
        h('b', {}, j?.nome ?? 'Convidado'),
        h('span', { class: 'trocar' }, 'Trocar'),
      );
    } else if (assento.tipo === 'maquina') {
      detalhe = h('div', { class: 'nivel' },
        h('span', { class: 'retrato', 'aria-hidden': 'true' }, AVATAR_MAQUINA),
        segmentos<Nivel>(`Nível do robô ${nome.toLowerCase()}`, [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], assento.nivel,
          (nivel) => (r.assentos = { ...r.assentos, [cor]: { tipo: 'maquina', nivel } })),
      );
    } else {
      detalhe = h('p', { class: 'ninguem' }, 'Ninguém joga com esta cor.');
    }

    return h('section', { class: `lugar-cartao cor-${cor} ${assento.tipo}`, 'aria-label': nome, 'data-cor': cor },
      h('header', {}, desenho(peaoSVG(cor), 'desenho mini-peao'), h('h3', {}, h('span', { class: 'simbolo', 'aria-hidden': 'true' }, SIMBOLO_COR[cor]), ` ${nome}`), tipo),
      detalhe,
    );
  }

  function pintar(): void {
    const { humanos, maquinas } = contar(r.assentos);
    contagem.replaceChildren(
      passo('Pessoas', humanos, 1, 4, (v) => mudar(distribuirAssentos(v, Math.min(maquinas, 4 - v), jogadores, r.assentos))),
      passo('Robôs', maquinas, humanos === 1 ? 1 : 0, 4 - humanos, (v) => mudar(distribuirAssentos(humanos, v, jogadores, r.assentos))),
    );
    // Na ordem visual do tabuleiro: em cima vermelho e verde, embaixo azul e amarelo.
    lugares.replaceChildren(...(['vermelho', 'verde', 'azul', 'amarelo'] as const).map(lugar));
    const montagem = montarConfig(r, jogadores);
    erro.textContent = montagem.ok ? '' : montagem.erros.join(' ');
    comecar.disabled = !montagem.ok;
  }

  function pintarRegras(): void {
    opcionais.replaceChildren(
      interruptor('Sair também com 1', 'O 1 e o 6 tiram peão da base.', r.regras.sairComUm, (v) => (r.regras.sairComUm = v)),
      interruptor('Bloqueio', 'Dois peões iguais juntos fecham a passagem.', r.regras.bloqueio, (v) => (r.regras.bloqueio = v)),
      interruptor('Bônus', 'Capturar ou chegar dá nova jogada.', r.regras.bonus, (v) => (r.regras.bonus = v)),
    );
  }

  const modos = h('div', { class: 'modos', role: 'radiogroup', 'aria-label': 'Modo de jogo' });
  for (const [modo, nome] of [['classico', 'Clássico'], ['rapido', 'Rápido']] as const) {
    modos.append(h('button', {
      type: 'button', role: 'radio', 'data-modo': modo, 'aria-checked': String(r.regras.modo === modo),
      onclick: () => {
        if (r.regras.modo === modo) return;
        r.regras = regrasDoModo(modo);
        for (const b of modos.children) b.setAttribute('aria-checked', String(b.getAttribute('data-modo') === modo));
        pintarRegras();
      },
    }, h('b', {}, nome), h('small', {}, RESUMO_MODO[modo])));
  }

  const contraRobos = h('button', {
    type: 'button', class: 'botao azul atalho',
    onclick: () => mudar(distribuirAssentos(1, 3, jogadores)),
  }, 'Eu contra 3 robôs');

  pintar();
  pintarRegras();

  return {
    el: moldura('partida', 'Nova partida',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel quem-painel' }, h('h2', {}, 'Quem joga?'), contraRobos, contagem),
        lugares,
        h('section', { class: 'painel modo-painel' }, h('h2', {}, 'Modo'), modos),
        h('section', { class: 'painel regras-painel' }, h('h2', {}, 'Regras opcionais'), opcionais),
        h('footer', { class: 'rodape' }, erro, comecar),
      ),
    ),
  };
}
