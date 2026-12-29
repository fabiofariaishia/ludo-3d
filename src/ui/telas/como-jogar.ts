import type { Modo } from '../../shared/config';
import { segmentos } from '../componentes/controles';
import type { Tela } from '../contexto';
import { desenho, h } from '../dom';
import { dadoSVG, peaoSVG, tabuleiroSVG } from '../desenhos';
import { moldura } from './moldura';

const seta = '<svg viewBox="0 0 40 24"><path d="M3 12h28M22 3l11 9-11 9" fill="none" stroke="#1d2433" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const estrela = '<svg viewBox="0 0 48 48"><rect x="2" y="2" width="44" height="44" rx="10" fill="#fff" stroke="#c4b595" stroke-width="2"/><path d="M24 8l4.8 10 11 1.4-8 7.600 2 10.900L24 32.600 14.200 37.900l2-10.900-8-7.600 11-1.400z" fill="#8a93a6"/></svg>';

const peca = (marcacao: string, classe = '') => desenho(marcacao, `desenho peca ${classe}`);
const dado = (v: 1 | 3 | 5 | 6) => peca(dadoSVG(v), 'dado');
const sinal = () => peca(seta, 'seta');

type Regra = [titulo: string, texto: string, ilustracao: () => Node[]];

const tabuleiro = () => [peca(tabuleiroSVG(), 'mini-tabuleiro')];
const vencer: Regra = ['Vença', 'Ganha quem levar os 4 peões ao centro. É preciso tirar o número exato para entrar.', tabuleiro];
const vencerRapido: Regra = ['Vença', 'Ganha quem levar 2 peões ao centro. É preciso tirar o número exato para entrar.', tabuleiro];
const capturar: Regra = ['Capture', 'Caiu na casa de um adversário? Ele volta para a base.', () => [peca(peaoSVG('azul')), sinal(), peca(peaoSVG('vermelho'), 'tombado')]];
const seguras: Regra = ['Casas seguras', 'Nas estrelas e nas casas de saída ninguém é capturado.', () => [peca(estrela), peca(peaoSVG('verde'))]];
const tres: Regra = ['Cuidado com o 6', 'O 6 dá nova jogada, mas o terceiro 6 seguido passa a vez sem mover.', () => [dado(6), dado(6), dado(6)]];

const REGRAS: Record<Modo, Regra[]> = {
  classico: [
    ['Saia da base', 'Os 4 peões começam na base. Só o 6 coloca um deles na saída.', () => [dado(6), sinal(), peca(peaoSVG('vermelho'))]],
    ['Ande pela pista', 'Jogue o dado e escolha um peão. Ele dá a volta e sobe pela reta da sua cor.', () => [dado(3), sinal(), peca(peaoSVG('amarelo'))]],
    tres, capturar, seguras, vencer,
  ],
  rapido: [
    ['Já comece jogando', 'Cada jogador começa com 2 peões na casa de saída. Os outros 2 saem com 6.', () => [peca(peaoSVG('vermelho')), peca(peaoSVG('vermelho'))]],
    ['Ganhe jogadas', 'Capturar um adversário ou chegar ao centro dá nova jogada.', () => [peca(peaoSVG('azul')), sinal(), dado(5)]],
    tres, capturar, seguras, vencerRapido,
  ],
};

export function telaComoJogar(): Tela {
  const lista = h('ol', { class: 'regras' });
  const pintar = (modo: Modo) =>
    lista.replaceChildren(...REGRAS[modo].map(([titulo, texto, ilustracao], i) =>
      h('li', { class: 'painel' },
        h('div', { class: 'ilustracao', 'aria-hidden': 'true' }, ...ilustracao()),
        h('h2', {}, h('span', { class: 'numero' }, String(i + 1)), titulo),
        h('p', {}, texto),
      )));
  const escolha = segmentos<Modo>('Modo de jogo', [['classico', 'Clássico'], ['rapido', 'Rápido']], 'classico', pintar);
  pintar('classico');

  return {
    el: moldura('como-jogar', 'Como jogar',
      h('div', { class: 'corpo' },
        escolha,
        lista,
        h('section', { class: 'painel opcionais-ajuda' },
          h('h2', {}, 'Regras opcionais'),
          h('p', {}, h('b', {}, 'Sair com 1: '), 'o 1 também tira peão da base.'),
          h('p', {}, h('b', {}, 'Bloqueio: '), 'dois peões da mesma cor na mesma casa fecham a passagem dos adversários.'),
          h('p', {}, h('b', {}, 'Bônus: '), 'capturar ou chegar ao centro dá nova jogada (já vem ligado no Rápido).'),
        ),
      ),
    ),
  };
}
