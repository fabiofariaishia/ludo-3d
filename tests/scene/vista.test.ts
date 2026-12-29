import { describe, expect, it } from 'vitest';
import {
  ampliar, aproximar, deslocar, interpolar, limitar, pincar, redimensionar, visivel, VISTA_PADRAO, ZOOM_MAXIMO, type Ponto, type Vista,
} from '../../src/scene/vista';

const tela = { largura: 400, altura: 800 };
/** Onde um ponto do enquadramento padrão aparece na tela. */
const naTela = (v: Vista, p: Ponto) => ({ x: (p.x - v.x) * v.zoom, y: (p.y - v.y) * v.zoom });

describe('vista', () => {
  it('aproxima mantendo parado o ponto entre os dedos', () => {
    const foco = { x: 100, y: 600 };
    const v = ampliar({ ...VISTA_PADRAO }, 2, foco, tela);
    expect(v.zoom).toBe(2);
    expect(naTela(v, foco)).toEqual(foco);
  });

  it('não passa de 3x nem afasta além do padrão', () => {
    expect(ampliar({ ...VISTA_PADRAO }, 10, { x: 200, y: 400 }, tela).zoom).toBe(ZOOM_MAXIMO);
    const v = ampliar({ zoom: 2, x: 150, y: 300 }, 0.1, { x: 10, y: 10 }, tela);
    expect(v).toEqual(VISTA_PADRAO);
  });

  it('o deslocamento acompanha os dedos e para na borda da tela', () => {
    const v = { zoom: 2, x: 100, y: 200 };
    const a = deslocar(v, 40, -20, tela);
    expect(naTela(a, { x: 200, y: 300 })).toEqual({ x: naTela(v, { x: 200, y: 300 }).x + 40, y: naTela(v, { x: 200, y: 300 }).y - 20 });
    expect(deslocar(v, 9999, 9999, tela)).toEqual({ zoom: 2, x: 0, y: 0 });
    expect(deslocar(v, -9999, -9999, tela)).toEqual({ zoom: 2, x: 200, y: 400 });
    expect(deslocar({ ...VISTA_PADRAO }, -50, 80, tela)).toEqual(VISTA_PADRAO);
    const limitada = limitar({ zoom: 3, x: -5, y: 9999 }, tela);
    expect(limitada.x).toBe(0);
    expect(limitada.y).toBeCloseTo(800 * (2 / 3));
  });

  it('arrastar os dois dedos no teto do zoom não afasta sozinho', () => {
    // cada dedo manda o seu evento: a distância cresce no de um e encolhe no do outro
    let estado = { vista: { zoom: 3, x: 100, y: 200 } as Vista, pedido: 3 };
    for (let i = 0; i < 30; i++) {
      for (const fator of [1.5, 1 / 1.5]) {
        estado = pincar(estado.vista, estado.pedido, { foco: { x: 200, y: 400 }, fator, dx: -2, dy: 0 }, tela);
      }
    }
    expect(estado.vista.zoom).toBeCloseTo(3);
  });

  it('girar o aparelho mantém o zoom, o mesmo centro e uma vista válida', () => {
    const deitado = { largura: 800, altura: 400 };
    const v = redimensionar({ zoom: 2, x: 100, y: 200 }, tela, deitado);
    expect(v.zoom).toBe(2);
    expect((v.x + 200) / 800).toBeCloseTo((100 + 100) / 400);
    expect((v.y + 100) / 400).toBeCloseTo((200 + 200) / 800);
    expect(redimensionar({ zoom: 3, x: 266, y: 533 }, tela, deitado).x).toBeLessThanOrEqual(800 * (2 / 3));
  });

  it('interpola para a animação de volta', () => {
    expect(interpolar({ zoom: 3, x: 100, y: 50 }, VISTA_PADRAO, 0.5)).toEqual({ zoom: 2, x: 50, y: 25 });
  });

  it('aproxima de peões juntos até separá-los, no máximo 3x', () => {
    const pontos = [{ x: 100, y: 200 }, { x: 122, y: 200 }];
    const v = aproximar({ ...VISTA_PADRAO }, pontos, tela);
    expect(v.zoom).toBeGreaterThanOrEqual(2);
    expect(v.zoom).toBeLessThanOrEqual(ZOOM_MAXIMO);
    const [a, b] = pontos.map((p) => naTela(v, p));
    expect(b!.x - a!.x).toBeGreaterThanOrEqual(22 * v.zoom - 0.01);
    for (const p of [a!, b!]) expect(visivel(p, tela)).toBe(true);
    expect(aproximar({ ...VISTA_PADRAO }, [pontos[0]!, pontos[0]!], tela).zoom).toBe(ZOOM_MAXIMO);
  });

  it('sabe o que está fora da tela', () => {
    expect(visivel({ x: 200, y: 400 }, tela, 20)).toBe(true);
    expect(visivel({ x: -1, y: 400 }, tela)).toBe(false);
    expect(visivel({ x: 390, y: 400 }, tela, 20)).toBe(false);
  });
});
