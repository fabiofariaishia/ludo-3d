import { describe, expect, it } from 'vitest';
import type { Jogada } from '../../src/engine/tipos';
import { escolherNoToque, type Alvo } from '../../src/scene/toque';

const jogada = (peao: number, de: number): Jogada => ({ peao, de, para: de + 3, capturas: [] });
const alvo = (j: Jogada, x: number, y: number, dx = x + 200, dy = y): Alvo => ({ jogada: j, peao: { x, y }, destino: { x: dx, y: dy } });
const A = jogada(0, 4);
const B = jogada(1, 5);

describe('escolherNoToque', () => {
  it('escolhe o peão sob o dedo, mesmo encostado em outro', () => {
    expect(escolherNoToque({ x: 101, y: 100 }, [alvo(A, 100, 100), alvo(B, 130, 100)], 36)).toEqual({ jogada: A });
  });

  it('entre dois peões de destinos diferentes, não adivinha', () => {
    expect(escolherNoToque({ x: 107, y: 100 }, [alvo(A, 100, 100), alvo(B, 113, 100)], 36)).toMatchObject({ ambiguo: [A, B] });
    expect(escolherNoToque({ x: 100, y: 100 }, [alvo(A, 100, 100), alvo(B, 108, 100)], 36)).toMatchObject({ ambiguo: [A, B] });
  });

  it('peões da mesma casa dão a mesma jogada: qualquer um serve', () => {
    const gemeo = jogada(2, 4);
    const r = escolherNoToque({ x: 104, y: 100 }, [alvo(A, 100, 100), alvo(gemeo, 110, 100), alvo(jogada(3, 4), 105, 108)], 36);
    expect(r).toHaveProperty('jogada.de', 4);
  });

  it('o toque no destino também vale', () => {
    expect(escolherNoToque({ x: 301, y: 100 }, [alvo(A, 100, 100), alvo(B, 100, 200)], 36)).toEqual({ jogada: A });
  });

  it('destino de um sobre o peão de outro: vale o peão', () => {
    expect(escolherNoToque({ x: 200, y: 100 }, [alvo(A, 100, 100, 200, 100), alvo(B, 200, 100)], 36)).toEqual({ jogada: B });
  });

  it('longe de tudo não escolhe nada', () => {
    expect(escolherNoToque({ x: 0, y: 0 }, [alvo(A, 100, 100)], 36)).toBeNull();
  });
});
