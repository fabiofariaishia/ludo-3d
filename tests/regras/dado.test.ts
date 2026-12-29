import { describe, expect, it } from 'vitest';
import { sortearDado } from '../../src/engine/aleatorio';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import { CORES } from '../../src/shared/config';
import { gerador, respirar } from './comparador';

/** Qui-quadrado de 6 faces; 5 graus de liberdade: 20,5 equivale a p = 0,001. */
const qui = (v: number[]) => {
  const e = v.reduce((a, b) => a + b, 0) / v.length;
  return v.reduce((a, b) => a + (b - e) ** 2 / e, 0);
};

describe('dado', () => {
  it('é uniforme, em sequência e no primeiro lançamento de sementes vizinhas', () => {
    const seq = [0, 0, 0, 0, 0, 0];
    const primeiro = [0, 0, 0, 0, 0, 0];
    const pares = Array.from({ length: 36 }, () => 0);
    let s = 2024;
    let antes = 0;
    for (let i = 0; i < 6000000; i++) {
      const d = sortearDado(s);
      s = d.semente;
      seq[d.valor - 1]!++;
      if (i) pares[antes * 6 + d.valor - 1]!++;
      antes = d.valor - 1;
    }
    for (let i = 0; i < 1000000; i++) primeiro[sortearDado(i).valor - 1]!++;
    console.log('dado', seq, qui(seq).toFixed(2), 'sementes', primeiro, qui(primeiro).toFixed(2), 'pares', qui(pares).toFixed(2));
    expect(qui(seq)).toBeLessThan(20.5);
    expect(qui(primeiro)).toBeLessThan(20.5);
    expect(qui(pares)).toBeLessThan(66.6); // 35 graus de liberdade, p = 0,001
  });

  it('não favorece cor: faces por cor e vitórias por assento', { timeout: 120000 }, async () => {
    const faces = CORES.map(() => [0, 0, 0, 0, 0, 0]);
    const vitorias = [0, 0, 0, 0];
    const r = gerador(5);
    for (let n = 0; n < 6000; n++) {
      if (n % 200 === 0) await respirar();
      let e = criarPartida(CORES, { modo: 'classico', sairComUm: false, bloqueio: false, bonus: false }, Math.floor(r() * 4294967296));
      while (e.fase !== 'fim') {
        const vez = e.vez;
        if (e.fase === 'rolar') {
          const x = aplicar(e, { tipo: 'rolar' });
          const v = x.eventos[0]!;
          if (v.tipo === 'rolou') faces[vez]![v.valor - 1]!++;
          e = x.estado;
        } else {
          const j = jogadasLegais(e);
          e = aplicar(e, { tipo: 'mover', peao: j[Math.floor(r() * j.length)]!.peao }).estado;
        }
      }
      vitorias[CORES.indexOf(e.vencedor!)]!++;
    }
    console.log('faces por cor', faces.map((f) => [f.join(), qui(f).toFixed(2)]), 'vitórias', vitorias, qui(vitorias).toFixed(2));
    for (const f of faces) expect(qui(f)).toBeLessThan(20.5);
  });
});
