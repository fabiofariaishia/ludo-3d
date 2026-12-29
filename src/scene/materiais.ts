/** Cores (lidas do tokens.css) e utilidades de geometria compartilhadas. */
import { BufferAttribute, BufferGeometry, Color, ExtrudeGeometry, Shape } from 'three';
import type { Cor } from '../shared/config';

export function token(nome: string): Color {
  return new Color(getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim());
}

export const corDoJogador = (cor: Cor) => token(cor);

/** Prepara a geometria para ser fundida: sem índice, sem UV, com cor por vértice. */
export function pintar(geometria: BufferGeometry, cor: Color): BufferGeometry {
  const g = geometria.index ? geometria.toNonIndexed() : geometria;
  g.deleteAttribute('uv');
  const total = g.getAttribute('position').count;
  const cores = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) cor.toArray(cores, i * 3);
  g.setAttribute('color', new BufferAttribute(cores, 3));
  g.clearGroups();
  return g;
}

export function retanguloArredondado(largura: number, altura: number, raio: number): Shape {
  const x = largura / 2;
  const y = altura / 2;
  const s = new Shape();
  s.moveTo(-x + raio, -y);
  s.lineTo(x - raio, -y);
  s.absarc(x - raio, -y + raio, raio, -Math.PI / 2, 0, false);
  s.lineTo(x, y - raio);
  s.absarc(x - raio, y - raio, raio, 0, Math.PI / 2, false);
  s.lineTo(-x + raio, y);
  s.absarc(-x + raio, y - raio, raio, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + raio);
  s.absarc(-x + raio, -y + raio, raio, Math.PI, Math.PI * 1.5, false);
  return s;
}

/**
 * Placa deitada no plano XZ, ocupando de `base` a `topo` em Y, com a borda chanfrada.
 * O Y da forma 2D vira -Z no mundo.
 */
export function placa(forma: Shape, base: number, topo: number, chanfro: number, curva = 5): BufferGeometry {
  const g = new ExtrudeGeometry(forma, {
    depth: topo - base - 2 * chanfro,
    bevelEnabled: chanfro > 0,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelOffset: -chanfro,
    bevelSegments: 2,
    curveSegments: curva,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, base + chanfro, 0);
  return g;
}
