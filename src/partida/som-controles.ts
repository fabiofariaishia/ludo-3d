/** Os botões de som do tabuleiro e o painel de volumes. */
import { alternar, comEscolha, comVolume, escolhaAtual, escolhaVizinha, nomeDaEscolha, type Canal } from '../musica/escolha';
import type { Ajustes } from '../ui/armazenamento';
import { controleDeVolume } from '../ui/componentes/volume';
import { desenho, h } from '../ui/dom';
import { ICONES } from '../ui/desenhos';

const SEGURAR = 500;

export function montarControlesDeSom(
  hud: HTMLElement,
  inicial: Ajustes,
  aoMudar: (ajustes: Ajustes) => void,
  /** Um toque de confirmação, já no volume novo. */
  amostra: () => void,
): void {
  let ajustes = inicial;
  const mudar = (novos: Ajustes) => {
    ajustes = novos;
    aoMudar(novos);
    pintar();
  };

  const interruptor = (canal: Canal, id: string) => {
    let prazo: number | undefined;
    let segurou = false;
    const soltar = () => window.clearTimeout(prazo);
    return h('button', {
      type: 'button', id, class: 'som-botao',
      onpointerdown: () => {
        segurou = false;
        prazo = window.setTimeout(() => {
          segurou = true;
          abrir(true);
        }, SEGURAR);
      },
      onpointerup: soltar,
      onpointerleave: soltar,
      onpointercancel: soltar,
      oncontextmenu: (e: Event) => e.preventDefault(),
      onclick: () => {
        // o clique que encerra o toque longo não liga nem desliga
        if (segurou) return void (segurou = false);
        mudar(alternar(ajustes, canal));
        amostra();
      },
    });
  };
  const efeitos = interruptor('efeitos', 'som-efeitos');
  const musica = interruptor('musica', 'som-musica');

  const volume = (canal: Canal, rotulo: string, valor: number) =>
    controleDeVolume(rotulo, valor, (v) => mudar(comVolume(ajustes, canal, v)), canal === 'efeitos' ? amostra : undefined);
  const volumeEfeitos = volume('efeitos', 'Efeitos', ajustes.volumeEfeitos);
  const volumeMusica = volume('musica', 'Música', ajustes.volumeMusica);

  const nome = h('output', { 'aria-live': 'polite' });
  const seta = (passo: 1 | -1, rotulo: string, icone: string) =>
    h('button', {
      type: 'button', class: 'som-seta', 'aria-label': rotulo,
      onclick: () => {
        mudar(comEscolha(ajustes, escolhaVizinha(escolhaAtual(ajustes), passo)));
        amostra();
      },
    }, desenho(icone));

  const painel = h('div', { id: 'som-painel', role: 'dialog', 'aria-label': 'Som e música', hidden: true },
    volumeEfeitos.el,
    volumeMusica.el,
    h('div', { class: 'som-faixa' }, seta(-1, 'Música anterior', ICONES.voltar), nome, seta(1, 'Próxima música', ICONES.avancar)),
  );
  const mais = h('button', {
    type: 'button', id: 'som-mais', 'aria-label': 'Volumes e escolha da música', 'aria-controls': 'som-painel', 'aria-expanded': 'false',
    onclick: () => {
      abrir(painel.hidden);
      amostra();
    },
  }, desenho(ICONES.ajustes), 'Volume');
  const grupo = h('div', { id: 'som' }, mais, h('div', { class: 'som-botoes' }, efeitos, musica));

  function abrir(aberto: boolean): void {
    painel.hidden = !aberto;
    mais.setAttribute('aria-expanded', String(aberto));
  }

  function pintar(): void {
    for (const [botao, ligado, nomeDoSom, icone, mudo] of [
      [efeitos, ajustes.som, 'Sons de efeitos', ICONES.som, ICONES.somDesligado],
      [musica, ajustes.musica, 'Música de fundo', ICONES.musica, ICONES.musicaDesligada],
    ] as const) {
      botao.setAttribute('aria-pressed', String(ligado));
      botao.setAttribute('aria-label', nomeDoSom);
      // só troca o desenho quando o estado muda, para não perder o toque em andamento
      if (botao.dataset.ligado !== String(ligado)) {
        botao.dataset.ligado = String(ligado);
        botao.replaceChildren(desenho(ligado ? icone : mudo));
      }
    }
    volumeEfeitos.definir(ajustes.volumeEfeitos);
    volumeMusica.definir(ajustes.volumeMusica);
    nome.textContent = nomeDaEscolha(escolhaAtual(ajustes));
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      const alvo = e.target as Node;
      if (!painel.hidden && !painel.contains(alvo) && !grupo.contains(alvo)) abrir(false);
    },
    { capture: true },
  );

  pintar();
  hud.append(grupo, painel);
}
