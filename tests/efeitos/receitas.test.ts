import { describe, expect, it } from 'vitest';
import { receita, type NomeDoSom } from '../../src/efeitos/receitas';

const NOMES: NomeDoSom[] = [
  'dado', 'passo', 'saida', 'captura', 'casaSegura', 'chegada', 'suaVez', 'terceiroSeis', 'toque', 'vitoria',
];
const fim = (nome: NomeDoSom, p?: number) => Math.max(0, ...receita(nome, p).map((c) => c.inicio + c.duracao));

describe('receitas', () => {
  it.each(NOMES)('%s tem camadas válidas e é curta', (nome) => {
    const camadas = receita(nome);
    expect(camadas.length).toBeGreaterThan(0);
    for (const c of camadas) {
      expect(c.inicio).toBeGreaterThanOrEqual(0);
      expect(c.duracao).toBeGreaterThan(0);
      expect(c.volume).toBeGreaterThan(0);
      expect(c.volume).toBeLessThanOrEqual(1);
      expect(c.freq).toBeGreaterThan(50);
      expect(c.freqFinal ?? c.freq).toBeGreaterThan(50);
    }
    expect(fim(nome)).toBeLessThanOrEqual(nome === 'vitoria' ? 2 : 1);
  });

  it.each([382, 850, 1275])('o dado de %i ms bate na mesa nos quiques da animação', (ms) => {
    const d = ms / 1000;
    const batidas = receita('dado', ms).filter((c) => c.tipo === 'tom').map((c) => c.inicio);
    // a cena quica em sin(t * 2,5π): toca a mesa em 40%, 80% e no fim
    expect(batidas).toHaveLength(3);
    expect(batidas[0]).toBeCloseTo(0.4 * d, 3);
    expect(batidas[1]).toBeCloseTo(0.8 * d, 3);
    expect(batidas[2]).toBeCloseTo(0.97 * d, 3);
    expect(Math.abs(fim('dado', ms) - d)).toBeLessThan(0.1);
    // chacoalho antes da primeira batida
    expect(receita('dado', ms).filter((c) => c.tipo === 'ruido' && c.inicio < 0.4 * d).length).toBeGreaterThan(3);
  });

  it('duração absurda do dado é limitada', () => {
    expect(fim('dado', 0)).toBeGreaterThan(0.1);
    expect(fim('dado', 60000)).toBeLessThan(3.2);
    expect(fim('dado', NaN)).toBeCloseTo(fim('dado', 850), 5);
  });

  it('o passo sobe a cada casa, até um teto', () => {
    const altura = (n: number) => receita('passo', n)[0]!.freq;
    for (let n = 1; n <= 6; n++) expect(altura(n)).toBeGreaterThan(altura(n - 1));
    expect(altura(100)).toBe(altura(12));
    expect(altura(6) / altura(0)).toBeLessThan(1.5);
  });
});
