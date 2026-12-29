/** A música em "Nova partida": anterior e próxima, e um trecho para ouvir. */
import { comEscolha, escolhaAtual, escolhaVizinha, nomeDaEscolha, SEM_MUSICA } from '../../musica/escolha';
import { criarMusica, type Musica } from '../../musica/tocador';
import { AJUSTES_PADRAO } from '../armazenamento';
import { ajustesSalvos, guardarAjustes } from '../contexto';
import { desenho, h } from '../dom';
import { ICONES } from '../desenhos';

const TRECHO = 20_000;

export function escolhaDeMusica(): { el: HTMLElement; parar(): void; destruir(): void } {
  let tocador: Musica | null = null;
  let prazo: number | undefined;
  let ouvindo = false;

  const nome = h('output', { class: 'musica-nome', 'aria-live': 'polite' });
  const ouvir = h('button', { type: 'button', class: 'botao azul ouvir', onclick: () => (ouvindo ? parar() : tocar()) });

  function pintar(): void {
    const escolha = escolhaAtual(ajustesSalvos());
    nome.textContent = nomeDaEscolha(escolha);
    ouvir.disabled = escolha === SEM_MUSICA;
    ouvir.replaceChildren(desenho(ouvindo ? ICONES.parar : ICONES.jogar), ouvindo ? 'Parar' : 'Ouvir trecho');
  }

  function tocar(): void {
    const { faixa, volumeMusica } = ajustesSalvos();
    tocador ??= criarMusica();
    tocador.definir({ musica: true, faixa, volumeMusica: volumeMusica || AJUSTES_PADRAO.volumeMusica });
    tocador.liberar();
    ouvindo = true;
    prazo = window.setTimeout(parar, TRECHO);
    pintar();
  }

  function parar(): void {
    window.clearTimeout(prazo);
    if (!ouvindo) return;
    ouvindo = false;
    tocador?.definir({ musica: false, faixa: '', volumeMusica: 0 });
    pintar();
  }

  function mover(passo: 1 | -1): void {
    parar();
    const ajustes = ajustesSalvos();
    guardarAjustes(comEscolha(ajustes, escolhaVizinha(escolhaAtual(ajustes), passo)));
    pintar();
  }

  const seta = (passo: 1 | -1, rotulo: string, icone: string) =>
    h('button', { type: 'button', class: 'botao redondo amarelo', 'aria-label': rotulo, onclick: () => mover(passo) }, desenho(icone));
  const aoOcultar = () => document.hidden && parar();
  document.addEventListener('visibilitychange', aoOcultar);
  pintar();

  return {
    el: h('section', { class: 'painel musica-painel' },
      h('h2', {}, 'Música'),
      h('div', { class: 'musica-linha' },
        h('div', { class: 'musica-escolha' }, seta(-1, 'Música anterior', ICONES.voltar), nome, seta(1, 'Próxima música', ICONES.avancar)),
        ouvir,
      ),
    ),
    parar,
    destruir() {
      parar();
      document.removeEventListener('visibilitychange', aoOcultar);
      tocador?.encerrar();
    },
  };
}
