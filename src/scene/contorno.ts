/** Faixa clara na base de quem joga. Parada depois de chegar, para não gastar bateria. */
import { Color, Mesh, MeshBasicMaterial, Path, Shape } from 'three';
import type { Cor } from '../shared/config';
import { centroDaBase } from './geometria';
import { corDoJogador, placa, retanguloArredondado } from './materiais';

export function criarContorno() {
  const forma = retanguloArredondado(5.5, 5.5, 0.85);
  const furo = new Path(retanguloArredondado(4.9, 4.9, 0.75).getPoints(8));
  (forma as Shape).holes.push(furo);
  const malha = new Mesh(placa(forma, 0.14, 0.19, 0, 8), new MeshBasicMaterial({ toneMapped: false }));
  const branco = new Color('#ffffff');
  let cor = branco;

  return {
    malha,
    /** Muda de base; `avancar(1)` é o estado final. */
    apontar(daVez: Cor): void {
      const c = centroDaBase(daVez);
      malha.position.set(c.x, 0, c.z);
      cor = corDoJogador(daVez);
      this.avancar(0);
    },
    avancar(t: number, comEscala = true): void {
      malha.material.color.copy(cor).lerp(branco, 0.92 * t);
      const escala = comEscala ? 1 + 0.16 * (1 - t) : 1;
      malha.scale.set(escala, 1, escala);
    },
  };
}
