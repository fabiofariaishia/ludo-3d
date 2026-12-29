import { criarPausa } from '../componentes/pausa';
import { criarResultado } from '../componentes/resultado';
import { ajustesSalvos, guardarAjustes, type Tela } from '../contexto';
import { desenho, h } from '../dom';
import { tabuleiroSVG } from '../desenhos';

const ir = (rota: string) => () => {
  window.location.hash = rota;
};

/** Fundo que imita a partida, só para mostrar os componentes. */
const fundo = (camada: HTMLElement): Tela => ({
  el: h('div', { class: 'ui tela demonstracao' }, desenho(tabuleiroSVG(), 'desenho tabuleiro-demo'), camada),
});

export function telaPausa(): Tela {
  return fundo(criarPausa({
    ajustes: ajustesSalvos(),
    aoMudarAjustes: guardarAjustes,
    aoContinuar: ir('#/resultado'),
    aoReiniciar: ir('#/partida'),
    aoSair: ir('#/'),
  }));
}

export function telaResultado(): Tela {
  return fundo(criarResultado({
    classificacao: [
      { cor: 'azul', nome: 'Ana', avatar: '🦊', detalhe: '4 no centro' },
      { cor: 'vermelho', nome: 'Robô Vermelho', avatar: '🤖', detalhe: '3 no centro' },
      { cor: 'amarelo', nome: 'Beto', avatar: '🐼', detalhe: '1 no centro' },
      { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', detalhe: '0 no centro' },
    ],
    aoJogarDeNovo: ir('#/partida'),
    aoMenu: ir('#/'),
  }));
}
