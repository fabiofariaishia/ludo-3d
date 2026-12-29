/** Onde cada coisa fica no tabuleiro 3D. 1 unidade = 1 casa; centro em (0, 0). */
import { Quaternion, Vector3 } from 'three';
import { CORES, type Cor } from '../shared/config';
import { BASE, casaDaPista, CENTRO, ULTIMA_DA_PISTA } from '../engine/tabuleiro';
import type { EstadoJogo } from '../engine/tipos';

export const RAIO_DO_PEAO = 0.43;
export const ESCALA_NO_CENTRO = 0.66;
/** Encaixes no triângulo vermelho: três ao fundo e um à frente. */
const NO_CENTRO: readonly Ponto[] = [
  { x: -1.18, z: -0.58 },
  { x: -1.18, z: 0 },
  { x: -1.18, z: 0.58 },
  { x: -0.62, z: 0 },
];

export interface Ponto {
  x: number;
  z: number;
}

export interface Lugar extends Ponto {
  escala: number;
}

/** Quartos de volta (sentido horário) de cada cor em relação ao vermelho. */
export function girar(ponto: Ponto, quartos: number): Ponto {
  let { x, z } = ponto;
  for (let i = 0; i < quartos; i++) [x, z] = [-z, x];
  return { x: x + 0, z: z + 0 };
}

/** Primeiro quarto da pista, como [linha, coluna] da grade 15 x 15, a partir da saída vermelha. */
const QUARTO: readonly (readonly [number, number])[] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
];

/** As 52 casas da pista, na ordem do jogo. */
export const PISTA: readonly Ponto[] = CORES.flatMap((_, q) =>
  QUARTO.map(([linha, coluna]) => girar({ x: coluna - 7, z: linha - 7 }, q)),
);

/** Centro da base vermelha e distância dos encaixes até ele. */
export const CENTRO_DA_BASE: Ponto = { x: -4.5, z: -4.5 };
export const ENCAIXE = 1.35;

export function centroDaBase(cor: Cor): Ponto {
  return girar(CENTRO_DA_BASE, CORES.indexOf(cor));
}

export function lugarDoPeao(cor: Cor, progresso: number, peao: number): Ponto {
  const quartos = CORES.indexOf(cor);
  if (progresso === BASE) {
    return girar(
      { x: CENTRO_DA_BASE.x + (peao % 2 ? ENCAIXE : -ENCAIXE), z: CENTRO_DA_BASE.z + (peao < 2 ? -ENCAIXE : ENCAIXE) },
      quartos,
    );
  }
  if (progresso <= ULTIMA_DA_PISTA) return { ...PISTA[casaDaPista(cor, progresso)!]! };
  if (progresso < CENTRO) return girar({ x: progresso - 57, z: 0 }, quartos);
  return girar(NO_CENTRO[peao]!, quartos);
}

/** Posição e tamanho de todos os peões (mesma ordem de `estado.jogadores`). */
export function arrumarPeoes(estado: EstadoJogo): Lugar[][] {
  const lugares = estado.jogadores.map((j) =>
    j.peoes.map((p, i): Lugar => ({ ...lugarDoPeao(j.cor, p, i), escala: p === CENTRO ? ESCALA_NO_CENTRO : 1 })),
  );
  const casas = new Map<string, Lugar[]>();
  estado.jogadores.forEach((j, a) =>
    j.peoes.forEach((p, i) => {
      if (p === BASE || p === CENTRO) return;
      const lugar = lugares[a]![i]!;
      const chave = `${lugar.x},${lugar.z}`;
      casas.set(chave, [...(casas.get(chave) ?? []), lugar]);
    }),
  );
  // Vários peões na mesma casa: encolhem e se espalham numa grade.
  for (const grupo of casas.values()) {
    if (grupo.length < 2) continue;
    const colunas = grupo.length <= 4 ? 2 : grupo.length <= 9 ? 3 : 4;
    const linhas = Math.ceil(grupo.length / colunas);
    const passo = 1.04 / colunas;
    const escala = Math.min(0.68, passo / (2 * RAIO_DO_PEAO));
    grupo.forEach((lugar, k) => {
      lugar.x += ((k % colunas) - (colunas - 1) / 2) * passo;
      lugar.z += (Math.floor(k / colunas) - (linhas - 1) / 2) * passo;
      lugar.escala = escala;
    });
  }
  return lugares;
}

/** Direção de cada face no dado parado sem rotação (faces opostas somam 7). */
export const NORMAIS_DO_DADO: readonly Vector3[] = [
  new Vector3(0, 1, 0), // 1
  new Vector3(1, 0, 0), // 2
  new Vector3(0, 0, 1), // 3
  new Vector3(0, 0, -1), // 4
  new Vector3(-1, 0, 0), // 5
  new Vector3(0, -1, 0), // 6
];

/** Rotação que deixa a face pedida virada para cima. */
export function quaternionDaFace(valor: number): Quaternion {
  return new Quaternion().setFromUnitVectors(NORMAIS_DO_DADO[valor - 1]!, new Vector3(0, 1, 0));
}

export function faceParaCima(q: Quaternion): number {
  const alturas = NORMAIS_DO_DADO.map((n) => n.clone().applyQuaternion(q).y);
  return alturas.indexOf(Math.max(...alturas)) + 1;
}
