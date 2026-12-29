/** Dado com cantos arredondados e pips, numa malha só. */
import { CircleGeometry, Color, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NORMAIS_DO_DADO } from './geometria';
import { pintar, token } from './materiais';

export const LADO_DO_DADO = 1.3;

/** Posições dos pips numa grade de -1 a 1. */
export const PIPS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
];

export function criarDado(): Mesh {
  const meio = LADO_DO_DADO / 2;
  const partes = [pintar(new RoundedBoxGeometry(LADO_DO_DADO, LADO_DO_DADO, LADO_DO_DADO, 4, 0.24), new Color('#ffffff'))];
  const tinta = token('tinta');
  const frente = new Vector3(0, 0, 1);
  NORMAIS_DO_DADO.forEach((normal, face) => {
    const q = new Quaternion().setFromUnitVectors(frente, normal);
    for (const [u, v] of PIPS[face]!) {
      const pip = new CircleGeometry(face === 0 ? 0.2 : 0.12, 20);
      pip.translate(u * 0.3, v * 0.3, meio + 0.004);
      pip.applyQuaternion(q);
      partes.push(pintar(pip, face === 0 ? token('vermelho') : tinta));
    }
  });
  const dado = new Mesh(mergeGeometries(partes), new MeshStandardMaterial({ vertexColors: true, roughness: 0.18 }));
  dado.castShadow = true;
  return dado;
}
