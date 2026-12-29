import { describe, expect, it } from 'vitest';
import { Gestos, ToqueDuplo } from '../../src/partida/gestos';

describe('Gestos', () => {
  it('um dedo parado é toque; arrastado, gira sem tocar', () => {
    const g = new Gestos();
    g.pressionar(1, 10, 10, 0);
    expect(g.mover(1, 14, 10)).toBeNull();
    expect(g.soltar(1, 50)).toEqual({ tipo: 'toque', x: 10, y: 10 });

    g.pressionar(2, 10, 10, 100);
    expect(g.mover(2, 30, 10)).toEqual({ tipo: 'girar', dx: 20, dy: 0 });
    expect(g.mover(2, 35, 12)).toEqual({ tipo: 'girar', dx: 5, dy: 2 });
    expect(g.soltar(2, 200)).toBeNull();
  });

  it('dois dedos: fator pela distância, foco no meio e deslocamento do meio', () => {
    const g = new Gestos();
    g.pressionar(1, 100, 100, 0);
    g.pressionar(2, 200, 100, 0);
    expect(g.mover(2, 300, 100)).toEqual({ tipo: 'pinca', comecou: true, foco: { x: 200, y: 100 }, fator: 2, dx: 50, dy: 0 });
    expect(g.mover(2, 300, 100)).toMatchObject({ comecou: false, fator: 1 });
  });

  it('quando um dedo sai, o outro não toca nem gira', () => {
    const g = new Gestos();
    g.pressionar(1, 100, 100, 0);
    g.pressionar(2, 200, 100, 0);
    expect(g.soltar(2, 10)).toBeNull();
    expect(g.mover(1, 180, 180)).toBeNull();
    expect(g.soltar(1, 20)).toBeNull();
  });

  it('logo depois da pinça nada é tocado; passado o intervalo, volta ao normal', () => {
    const g = new Gestos();
    g.pressionar(1, 100, 100, 0);
    g.pressionar(2, 200, 100, 0);
    expect(g.bloqueado(5)).toBe(true);
    g.soltar(1, 10);
    g.soltar(2, 20);
    expect(g.bloqueado(100)).toBe(true);
    g.pressionar(3, 50, 50, 100);
    expect(g.soltar(3, 130)).toBeNull();
    expect(g.bloqueado(400)).toBe(false);
    g.pressionar(4, 50, 50, 400);
    expect(g.soltar(4, 430)).toMatchObject({ tipo: 'toque' });
  });

  it('pointercancel dos dois dedos encerra o gesto', () => {
    const g = new Gestos();
    g.pressionar(1, 100, 100, 0);
    g.pressionar(2, 200, 100, 0);
    g.cancelar(1, 10);
    g.cancelar(2, 10);
    expect(g.mover(1, 0, 0)).toBeNull();
    g.pressionar(5, 30, 30, 1000);
    expect(g.mover(5, 60, 30)).toEqual({ tipo: 'girar', dx: 30, dy: 0 });
  });

  it('um dedo cancelado não toca', () => {
    const g = new Gestos();
    g.pressionar(1, 10, 10, 0);
    g.cancelar(1, 5);
    expect(g.soltar(1, 10)).toBeNull();
  });
});

describe('ToqueDuplo', () => {
  it('dois toques à toa, perto e rápidos', () => {
    const d = new ToqueDuplo();
    expect(d.registrar(10, 10, 0, false)).toBe(false);
    expect(d.registrar(14, 12, 200, false)).toBe(true);
    // o terceiro começa de novo
    expect(d.registrar(14, 12, 300, false)).toBe(false);
  });

  it('não vale se for lento ou longe', () => {
    const d = new ToqueDuplo();
    d.registrar(10, 10, 0, false);
    expect(d.registrar(10, 10, 900, false)).toBe(false);
    expect(d.registrar(200, 10, 1000, false)).toBe(false);
  });

  it('toque que escolheu peão ou lançou o dado não conta', () => {
    const d = new ToqueDuplo();
    d.registrar(10, 10, 0, true);
    expect(d.registrar(10, 10, 100, false)).toBe(false);
    d.registrar(10, 10, 2000, false);
    expect(d.registrar(10, 10, 2100, true)).toBe(false);
    expect(d.registrar(10, 10, 2200, false)).toBe(false);
  });
});
