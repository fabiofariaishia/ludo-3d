import { describe, expect, it } from 'vitest';
import { sortearDado } from '../../src/engine/aleatorio';
import { criarPartida, sortearPrimeiro } from '../../src/engine/motor';
import { CORES, REGRAS_PADRAO } from '../../src/shared/config';

const partida = (quantos: number, semente: number) => criarPartida(CORES.slice(0, quantos), REGRAS_PADRAO.classico, semente);

describe('sorteio de quem começa', () => {
  it('a mesma semente sorteia o mesmo jogador, sem alterar o estado recebido', () => {
    const e = partida(4, 77);
    const copia = structuredClone(e);
    expect(sortearPrimeiro(e)).toEqual(sortearPrimeiro(e));
    expect(e).toEqual(copia);
  });

  it('só muda a vez e a semente', () => {
    const e = partida(3, 5);
    const s = sortearPrimeiro(e);
    expect(s).toEqual({ ...e, vez: s.vez, semente: s.semente });
    expect(s.semente).not.toBe(e.semente);
  });

  it.each([2, 3, 4])('é equilibrado com %i jogadores e não vicia o primeiro dado', (quantos) => {
    const total = 60000;
    const casos = Array.from({ length: quantos * 6 }, () => 0);
    for (let s = 0; s < total; s++) {
      const e = sortearPrimeiro(partida(quantos, s * 7919));
      casos[e.vez * 6 + sortearDado(e.semente).valor - 1]!++;
    }
    const esperado = total / casos.length;
    const qui = casos.reduce((a, b) => a + (b - esperado) ** 2 / esperado, 0);
    // p = 0,001 para 11, 17 e 23 graus de liberdade
    expect(qui).toBeLessThan({ 2: 31.3, 3: 40.8, 4: 49.7 }[quantos]!);
  });
});
