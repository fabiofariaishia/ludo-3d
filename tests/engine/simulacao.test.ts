import { describe, expect, it } from 'vitest';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import { CENTRO } from '../../src/engine/tabuleiro';
import { CORES, type Regras } from '../../src/shared/config';

describe('partidas inteiras simuladas', () => {
  const variantes: Regras[] = [];
  for (const modo of ['classico', 'rapido'] as const)
    for (const sairComUm of [false, true])
      for (const bloqueio of [false, true])
        for (const bonus of [false, true]) variantes.push({ modo, sairComUm, bloqueio, bonus });

  it('sempre terminam, com 2, 3 e 4 jogadores e todas as opções', () => {
    for (const [v, regras] of variantes.entries()) {
      for (const quantos of [2, 3, 4]) {
        for (let s = 0; s < 10; s++) {
          let e = criarPartida(CORES.slice(0, quantos), regras, 1000 * v + 100 * quantos + s);
          let passos = 0;
          while (e.fase !== 'fim' && passos < 20000) {
            const jogadas = jogadasLegais(e);
            const escolha = jogadas[passos % Math.max(1, jogadas.length)];
            e = aplicar(e, e.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolha!.peao }).estado;
            passos++;
          }
          expect(e.fase).toBe('fim');
          const vencedor = e.jogadores.find((j) => j.cor === e.vencedor)!;
          expect(vencedor.peoes).toEqual([CENTRO, CENTRO, CENTRO, CENTRO]);
        }
      }
    }
  });
});
