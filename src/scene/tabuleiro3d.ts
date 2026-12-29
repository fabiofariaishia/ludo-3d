/** Tabuleiro procedural, fundido numa única malha (uma chamada de desenho). */
import { BufferGeometry, Color, CylinderGeometry, Mesh, MeshLambertMaterial, Shape } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ESTRELAS, SAIDAS } from '../engine/tabuleiro';
import { CORES } from '../shared/config';
import { centroDaBase, girar, lugarDoPeao, PISTA } from './geometria';
import { corDoJogador, pintar, placa, retanguloArredondado, token } from './materiais';

/** Altura da face de cima de cada região (onde os peões pisam). */
export const ALTURA_CASA = 0.1;
export const ALTURA_BASE = 0.2;

function estrela(raio: number): Shape {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? raio * 0.48 : raio;
    if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a));
    else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  return s;
}

export function criarTabuleiro(): Mesh {
  const partes: BufferGeometry[] = [];
  const papel = token('papel');
  const branco = new Color('#ffffff');
  const fundo = new Color('#cfc3ac');
  const ouro = token('amarelo');

  const por = (forma: Shape, x: number, z: number, base: number, topo: number, cor: Color, chanfro = 0.03) => {
    const g = placa(forma, base, topo, chanfro);
    g.translate(x, 0, z);
    partes.push(pintar(g, cor));
  };
  const disco = (raio: number, x: number, z: number, topo: number, cor: Color) => {
    const g = new CylinderGeometry(raio, raio, 0.04, 28);
    g.translate(x, topo - 0.02, z);
    partes.push(pintar(g, cor));
  };

  // moldura, corpo e fundo das casas
  por(retanguloArredondado(16.1, 16.1, 1.1), 0, 0, -0.8, -0.06, token('fundo-claro'), 0.18);
  por(retanguloArredondado(15.7, 15.7, 0.9), 0, 0, -0.1, 0, papel, 0.04);
  por(retanguloArredondado(15.05, 15.05, 0.35), 0, 0, -0.04, 0.02, fundo, 0.01);

  CORES.forEach((cor, q) => {
    const tinta = corDoJogador(cor);
    const clara = tinta.clone().lerp(branco, 0.72);
    const c = centroDaBase(cor);
    por(retanguloArredondado(5.9, 5.9, 0.8), c.x, c.z, 0, 0.14, tinta, 0.07);
    por(retanguloArredondado(4.5, 4.5, 0.9), c.x, c.z, 0.08, 0.17, papel, 0.03);
    disco(0.85, c.x, c.z, 0.185, clara);
    for (let i = 0; i < 4; i++) {
      const e = lugarDoPeao(cor, -1, i);
      disco(0.55, e.x, e.z, 0.195, tinta);
      disco(0.4, e.x, e.z, ALTURA_BASE, clara);
    }
    // reta final colorida
    for (let p = 51; p <= 55; p++) {
      const casa = lugarDoPeao(cor, p, 0);
      por(retanguloArredondado(0.93, 0.93, 0.16), casa.x, casa.z, 0, ALTURA_CASA, tinta);
    }
    // triângulo do centro: desenhado para o vermelho e girado
    const [a, b, o] = [girar({ x: -1.47, z: -1.47 }, q), girar({ x: -1.47, z: 1.47 }, q), girar({ x: -0.02, z: 0 }, q)];
    const t = new Shape();
    t.moveTo(a.x, -a.z);
    t.lineTo(b.x, -b.z);
    t.lineTo(o.x, -o.z);
    // mais escuro que os peões, para os que chegaram aparecerem
    por(t, 0, 0, 0, ALTURA_CASA + 0.02, tinta.clone().multiplyScalar(0.55), 0.03);
  });

  PISTA.forEach((casa, i) => {
    const saida = SAIDAS.indexOf(i);
    const cor = saida >= 0 ? corDoJogador(CORES[saida]!) : branco;
    por(retanguloArredondado(0.93, 0.93, 0.16), casa.x, casa.z, 0, ALTURA_CASA, cor);
    if (saida >= 0) por(estrela(0.34), casa.x, casa.z, ALTURA_CASA - 0.01, ALTURA_CASA + 0.012, branco, 0);
    else if (ESTRELAS.includes(i)) por(estrela(0.37), casa.x, casa.z, ALTURA_CASA - 0.01, ALTURA_CASA + 0.012, ouro, 0);
  });

  disco(0.34, 0, 0, ALTURA_CASA + 0.05, papel);
  por(estrela(0.27), 0, 0, ALTURA_CASA + 0.04, ALTURA_CASA + 0.075, ouro, 0);

  const malha = new Mesh(
    mergeGeometries(partes),
    // cobre quase toda a tela: sombreamento simples, bem mais barato que o físico
    new MeshLambertMaterial({ vertexColors: true }),
  );
  malha.receiveShadow = true;
  return malha;
}
