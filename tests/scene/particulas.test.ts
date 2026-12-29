import { Color, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MAX_PARTICULAS, Particulas } from '../../src/scene/particulas';

const emitir = (p: Particulas, receita: Parameters<Particulas['emitir']>[0] = 'captura') =>
  p.emitir(receita, new Vector3(), new Color('#ff0000'));

describe('Particulas', () => {
  it('nascem, vivem pouco e somem, para o desenho poder parar', () => {
    const p = new Particulas();
    emitir(p);
    expect(p.ativas).toBe(true);
    expect(p.quantidade).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) p.avancar(50);
    expect(p.ativas).toBe(false);
    expect(p.quantidade).toBe(0);
  });

  it('emitidas no chão, sobem antes de cair', () => {
    const p = new Particulas();
    p.emitir('chegada', new Vector3(0, 0.1, 0), new Color('#ff0000'));
    for (let i = 0; i < 12; i++) p.avancar(16);
    const matriz = new Matrix4();
    const alturas = Array.from({ length: p.quantidade }, (_, i) => {
      p.malha.getMatrixAt(i, matriz);
      return new Vector3().setFromMatrixPosition(matriz).y;
    });
    expect(Math.max(...alturas)).toBeGreaterThan(0.8);
    expect(Math.min(...alturas)).toBeGreaterThan(0.3);
  });

  it('não passam do teto de peças reaproveitadas', () => {
    const p = new Particulas();
    for (let i = 0; i < 30; i++) emitir(p, 'confete');
    expect(p.quantidade).toBe(MAX_PARTICULAS);
  });

  it('com reduzir movimento não há nenhuma', () => {
    const p = new Particulas();
    emitir(p);
    p.desligadas = true;
    p.limpar();
    emitir(p, 'confete');
    expect(p.quantidade).toBe(0);
    expect(p.ativas).toBe(false);
  });

  it('avançar zero não muda nada (pausa)', () => {
    const p = new Particulas();
    emitir(p, 'poeira');
    const antes = p.quantidade;
    for (let i = 0; i < 100; i++) p.avancar(0);
    expect(p.quantidade).toBe(antes);
    expect(antes).toBeGreaterThan(0);
  });
});
