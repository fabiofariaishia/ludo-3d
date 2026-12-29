import { desenho, h } from '../dom';
import { ICONES } from '../desenhos';

/** Cabeçalho com voltar e corpo rolável, comum às telas internas. */
export function moldura(classe: string, titulo: string, ...conteudo: (Node | null)[]): HTMLElement {
  return h(
    'div',
    { class: `ui tela ${classe}` },
    h('header', { class: 'topo' },
      h('a', { class: 'botao redondo amarelo', href: '#/', 'aria-label': 'Voltar ao início' }, desenho(ICONES.voltar)),
      h('h1', {}, titulo),
    ),
    ...conteudo.filter((c): c is Node => c !== null),
  );
}
