import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { arrumarPeoes, faceParaCima, lugarDoPeao, quaternionDaFace } from '../../src/scene/geometria';
import { CORES } from '../../src/shared/config';
import { cenario } from '../engine/apoio';

const chave = (p: { x: number; z: number }) => `${p.x},${p.z}`;

describe('geometria do tabuleiro', () => {
  it('a pista tem 52 casas distintas e contíguas', () => {
    const pista = Array.from({ length: 51 }, (_, p) => lugarDoPeao('vermelho', p, 0));
    pista.push(lugarDoPeao('azul', 12, 0)); // casa 51
    expect(new Set(pista.map(chave)).size).toBe(52);
    pista.forEach((a, i) => {
      const b = pista[(i + 1) % 52]!;
      // nas quinas do centro a pista avança na diagonal
      expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))).toBe(1);
    });
  });

  it('a saída de cada cor é a casa 13 * assento do vermelho', () => {
    CORES.forEach((cor, i) => {
      const esperado = i < 3 ? lugarDoPeao('vermelho', 13 * i, 0) : lugarDoPeao('vermelho', 39, 0);
      expect(lugarDoPeao(cor, 0, 0)).toEqual(esperado);
    });
  });

  it('a reta final segue da pista até o centro', () => {
    expect(lugarDoPeao('vermelho', 50, 0)).toEqual({ x: -7, z: 0 });
    expect(lugarDoPeao('vermelho', 51, 0)).toEqual({ x: -6, z: 0 });
    expect(lugarDoPeao('vermelho', 55, 0)).toEqual({ x: -2, z: 0 });
    expect(lugarDoPeao('verde', 51, 0)).toEqual({ x: 0, z: -6 });
  });

  it('peões na mesma casa não se sobrepõem', () => {
    const e = cenario({ peoes: { vermelho: [8, 8, -1, 56], amarelo: [34, 34, 34, 56] } });
    const lugares = arrumarPeoes(e);
    const juntos = [lugares[0]![0]!, lugares[0]![1]!, ...lugares[1]!.slice(0, 3)];
    juntos.forEach((a, i) =>
      juntos.slice(i + 1).forEach((b) => {
        // raio do peão na escala 1 é 0,43
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(0.43 * (a.escala + b.escala) - 1e-9);
      }),
    );
  });

  it('peões que chegaram ficam grandes e sem se sobrepor', () => {
    const e = cenario({ peoes: { vermelho: [56, 56, 56, 56], amarelo: [-1, -1, -1, -1] } });
    const chegados = arrumarPeoes(e)[0]!;
    chegados.forEach((a, i) => {
      expect(a.escala).toBeGreaterThanOrEqual(0.65);
      chegados.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(0.43 * (a.escala + b.escala) - 0.01);
      });
    });
  });

  it('o dado para com a face sorteada para cima', () => {
    for (let v = 1; v <= 6; v++) {
      const q = quaternionDaFace(v);
      expect(faceParaCima(q)).toBe(v);
      const girado = q.clone().premultiply(quaternionDaFace(1).setFromAxisAngle(new Vector3(0, 1, 0), 0.7));
      expect(faceParaCima(girado)).toBe(v);
    }
  });
});
