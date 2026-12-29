import { describe, expect, it } from 'vitest';
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import { REGRAS_PADRAO, type Nivel } from '../../src/shared/config';
import { cenario, rolar } from '../engine/apoio';

const NIVEIS: Nivel[] = ['facil', 'medio', 'dificil'];

/** Partida de 2 jogadores; devolve o índice do vencedor. */
function duelar(niveis: [Nivel, Nivel], semente: number): number {
  let e = criarPartida(['vermelho', 'amarelo'], REGRAS_PADRAO.classico, semente);
  for (let passos = 0; e.fase !== 'fim' && passos < 20000; passos++) {
    if (e.fase === 'rolar') {
      e = aplicar(e, { tipo: 'rolar' }).estado;
      continue;
    }
    const peao = escolherJogada(e, niveis[e.vez]!);
    if (!jogadasLegais(e).some((j) => j.peao === peao)) throw new Error('A máquina escolheu jogada ilegal.');
    e = aplicar(e, { tipo: 'mover', peao }).estado;
  }
  return e.jogadores.findIndex((j) => j.cor === e.vencedor);
}

/** Fração de vitórias de `a` contra `b`, alternando quem começa. */
function aproveitamento(a: Nivel, b: Nivel, partidas: number): number {
  let vitorias = 0;
  for (let s = 0; s < partidas; s++) {
    const aPrimeiro = s % 2 === 0;
    const v = duelar(aPrimeiro ? [a, b] : [b, a], 5000 + s);
    if (v === (aPrimeiro ? 0 : 1)) vitorias++;
  }
  return vitorias / partidas;
}

describe('máquina', () => {
  it.each(NIVEIS)('%s escolhe só jogada legal e não altera o estado', (nivel) => {
    const e = rolar(cenario({ peoes: { vermelho: [54, 10, -1, -1], amarelo: [-1, -1, -1, -1] } }), 5).estado;
    const copia = JSON.stringify(e);
    expect(escolherJogada(e, nivel)).toBe(1);
    expect(JSON.stringify(e)).toBe(copia);
  });

  it.each(['medio', 'dificil'] as const)('%s captura quando pode', (nivel) => {
    const e = rolar(cenario({ peoes: { vermelho: [40, 27, -1, -1], amarelo: [4, -1, -1, -1] } }), 3).estado;
    expect(escolherJogada(e, nivel)).toBe(1);
  });

  it.each(['medio', 'dificil'] as const)('%s, no rápido, leva o segundo peão ao centro em vez de capturar', (nivel) => {
    // peão 1 chega com 3 e vence; peão 2 capturaria o amarelo quase em casa (casa 23)
    const e = rolar(cenario({ peoes: { vermelho: [56, 53, 20, -1], amarelo: [49, -1, -1, -1] }, regras: REGRAS_PADRAO.rapido }), 3).estado;
    expect(jogadasLegais(e).map((j) => [j.peao, j.capturas.length])).toContainEqual([2, 1]);
    expect(escolherJogada(e, nivel)).toBe(1);
  });

  it('difícil não para na frente de um adversário quando há opção segura', () => {
    // peão 0 cairia 2 casas à frente do amarelo (casa 28); peão 1 anda longe de todos
    const e = rolar(cenario({ peoes: { vermelho: [27, 40, -1, -1], amarelo: [2, -1, -1, -1] } }), 3).estado;
    expect(escolherJogada(e, 'dificil')).toBe(1);
  });

  it('fácil varia a escolha conforme o sorteio', () => {
    const escolhas = new Set<number>();
    for (let s = 0; s < 40; s++) {
      const e = rolar(cenario({ peoes: { vermelho: [3, 10, 20, 30], amarelo: [-1, -1, -1, -1] } }), 2).estado;
      escolhas.add(escolherJogada({ ...e, semente: s }, 'facil'));
    }
    expect(escolhas.size).toBeGreaterThan(2);
  });

  it('níveis mais altos vencem mais', { timeout: 60000 }, () => {
    expect(aproveitamento('medio', 'facil', 400)).toBeGreaterThan(0.55);
    expect(aproveitamento('dificil', 'facil', 400)).toBeGreaterThan(0.65);
    expect(aproveitamento('dificil', 'medio', 800)).toBeGreaterThan(0.52);
  });
});
