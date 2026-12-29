import { CORES, type Cor } from '../../shared/config';
import { MAX_JOGADORES, MAX_NOME, type Jogador } from '../armazenamento';
import { abrirDialogo, confirmar } from '../componentes/dialogo';
import { guardarJogadores, jogadoresSalvos, type Tela } from '../contexto';
import { NOME_COR, SIMBOLO_COR } from '../cores';
import { desenho, h } from '../dom';
import { ICONES, peaoSVG } from '../desenhos';
import { moldura } from './moldura';

export const AVATARES = ['🦊', '🐼', '🐯', '🐸', '🦁', '🐵', '🐨', '🦄', '🐙', '🐧', '🐰', '🐶'];

export function telaJogadores(): Tela {
  let jogadores = jogadoresSalvos();
  const aviso = h('p', { class: 'aviso', role: 'status' });
  const grade = h('ul', { class: 'fichas' });

  function gravar(lista: Jogador[]): void {
    jogadores = lista;
    const ok = guardarJogadores(lista);
    pintar();
    if (!ok) aviso.textContent = 'Não foi possível salvar neste aparelho.';
  }

  function ficha(j: Jogador): HTMLElement {
    return h('li', { class: `ficha cor-${j.corPreferida}` },
      h('span', { class: 'retrato', 'aria-hidden': 'true' }, j.avatar),
      h('span', { class: 'quem' },
        h('b', {}, j.nome),
        h('small', {}, `${SIMBOLO_COR[j.corPreferida]} prefere ${NOME_COR[j.corPreferida].toLowerCase()}`),
      ),
      h('button', { type: 'button', class: 'botao redondo azul', 'aria-label': `Editar ${j.nome}`, onclick: () => editar(j) }, desenho(ICONES.editar)),
      h('button', {
        type: 'button', class: 'botao redondo vermelho', 'aria-label': `Excluir ${j.nome}`,
        onclick: () => confirmar('Excluir jogador?', `${j.nome} será apagado deste aparelho.`, 'Excluir', () => gravar(jogadores.filter((x) => x.id !== j.id))),
      }, desenho(ICONES.excluir)),
    );
  }

  function pintar(): void {
    const cheio = jogadores.length >= MAX_JOGADORES;
    aviso.textContent = cheio
      ? `Limite de ${MAX_JOGADORES} jogadores atingido. Exclua um para cadastrar outro.`
      : `${jogadores.length} de ${MAX_JOGADORES} jogadores cadastrados.`;
    aviso.classList.toggle('cheio', cheio);
    grade.replaceChildren(...jogadores.map(ficha));
    for (let vaga = jogadores.length; vaga < MAX_JOGADORES; vaga += 1) {
      grade.append(h('li', {},
        h('button', { type: 'button', class: 'vaga', onclick: () => editar() }, desenho(ICONES.mais), h('span', {}, 'Novo jogador')),
      ));
    }
  }

  function editar(atual?: Jogador): void {
    const emUso = new Set(jogadores.map((j) => j.corPreferida));
    let avatar = atual?.avatar ?? AVATARES.find((a) => !jogadores.some((j) => j.avatar === a))!;
    let cor: Cor = atual?.corPreferida ?? CORES.find((c) => !emUso.has(c)) ?? 'vermelho';

    const nome = h('input', { type: 'text', id: 'nome-jogador', maxlength: MAX_NOME, autocomplete: 'off', enterkeyhint: 'done', placeholder: 'Ex.: Ana' });
    nome.value = atual?.nome ?? '';
    const erro = h('p', { class: 'erro', role: 'alert' });

    const escolha = <T extends string>(classe: string, rotulo: string, valores: readonly T[], marcado: T, pintarItem: (v: T) => (Node | string)[], nomeItem: (v: T) => string, aoEscolher: (v: T) => void) => {
      const grupo = h('div', { class: classe, role: 'radiogroup', 'aria-label': rotulo });
      for (const valor of valores) {
        const b = h('button', {
          type: 'button', role: 'radio', 'aria-label': nomeItem(valor), 'aria-checked': String(valor === marcado), 'data-valor': valor,
          onclick: () => {
            for (const outro of grupo.children) outro.setAttribute('aria-checked', String(outro === b));
            aoEscolher(valor);
          },
        }, ...pintarItem(valor));
        grupo.append(b);
      }
      return grupo;
    };

    const cancelar = h('button', { type: 'button', class: 'botao' }, 'Cancelar');
    const formulario = h('form', { novalidate: true },
      h('label', { class: 'campo', for: 'nome-jogador' }, 'Nome'),
      nome,
      erro,
      h('span', { class: 'campo' }, 'Avatar'),
      escolha('avatares', 'Avatar', AVATARES, avatar, (a) => [a], (a) => `Avatar ${a}`, (a) => (avatar = a)),
      h('span', { class: 'campo' }, 'Cor preferida'),
      escolha('paleta', 'Cor preferida', CORES, cor, (c) => [desenho(peaoSVG(c)), h('span', {}, NOME_COR[c])], (c) => NOME_COR[c], (c) => (cor = c)),
      h('div', { class: 'acoes' }, cancelar, h('button', { type: 'submit', class: 'botao verde' }, 'Salvar')),
    );
    const dialogo = abrirDialogo(atual ? 'Editar jogador' : 'Novo jogador', formulario);
    cancelar.addEventListener('click', () => dialogo.close());
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const limpo = nome.value.trim();
      const repetido = jogadores.some((j) => j.id !== atual?.id && j.nome.toLocaleLowerCase('pt-BR') === limpo.toLocaleLowerCase('pt-BR'));
      if (!limpo || repetido) {
        erro.textContent = limpo ? 'Já existe um jogador com esse nome.' : 'Digite um nome.';
        nome.focus();
        return;
      }
      const id = atual?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const novo: Jogador = { id, nome: limpo, avatar, corPreferida: cor };
      dialogo.close();
      gravar(atual ? jogadores.map((j) => (j.id === id ? novo : j)) : [...jogadores, novo]);
    });
  }

  pintar();
  return { el: moldura('jogadores', 'Jogadores', h('div', { class: 'corpo' }, aviso, grade)) };
}
