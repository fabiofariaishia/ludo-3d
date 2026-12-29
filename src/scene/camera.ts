/** Câmera que enquadra o tabuleiro na área livre da tela e orbita com limites. */
import { PerspectiveCamera, Vector3 } from 'three';

export interface Area {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

const LIMITE_GIRO = Math.PI / 4;
const INCLINACAO_MIN = 0.08;
const INCLINACAO_MAX = 0.95;

const CANTOS: Vector3[] = [];
for (const x of [-8.05, 8.05]) for (const z of [-8.05, 8.05]) for (const y of [-0.8, 0.2]) CANTOS.push(new Vector3(x, y, z));
// altura dos peões nas bases de trás
for (const x of [-6, 6]) CANTOS.push(new Vector3(x, 1.4, -6));

export class CameraDoJogo {
  readonly camera = new PerspectiveCamera(30, 1, 1, 400);
  private giro = 0;
  private inclinacao: number | null = null;
  private largura = 1;
  private altura = 1;
  private area: Area = { x: 0, y: 0, largura: 1, altura: 1 };

  ajustar(largura: number, altura: number, area: Area): void {
    this.largura = largura;
    this.altura = altura;
    this.area = area;
    this.enquadrar();
  }

  orbitar(dx: number, dy: number): void {
    this.giro = Math.max(-LIMITE_GIRO, Math.min(LIMITE_GIRO, this.giro - dx * 0.006));
    this.inclinacao = Math.max(INCLINACAO_MIN, Math.min(INCLINACAO_MAX, this.inclinacaoAtual() - dy * 0.005));
    this.enquadrar();
  }

  private inclinacaoAtual(): number {
    // em pé a vista é mais de cima, para o tabuleiro aproveitar a largura
    return this.inclinacao ?? (this.area.altura >= this.area.largura ? 0.34 : 0.62);
  }

  private enquadrar(): void {
    const { camera, area } = this;
    camera.aspect = this.largura / this.altura;
    camera.clearViewOffset();
    const t = this.inclinacaoAtual();
    const direcao = new Vector3(Math.sin(t) * Math.sin(this.giro), Math.cos(t), Math.sin(t) * Math.cos(this.giro));

    const limites = (distancia: number) => {
      camera.position.copy(direcao).multiplyScalar(distancia);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const canto of CANTOS) {
        const p = canto.clone().project(camera);
        const x = ((p.x + 1) / 2) * this.largura;
        const y = ((1 - p.y) / 2) * this.altura;
        [minX, maxX, minY, maxY] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minY, y), Math.max(maxY, y)];
      }
      return { minX, maxX, minY, maxY };
    };

    let perto = 15;
    let longe = 300;
    for (let i = 0; i < 30; i++) {
      const meio = (perto + longe) / 2;
      const l = limites(meio);
      if (l.maxX - l.minX <= area.largura && l.maxY - l.minY <= area.altura) longe = meio;
      else perto = meio;
    }
    const l = limites(longe);
    camera.setViewOffset(
      this.largura,
      this.altura,
      (l.minX + l.maxX) / 2 - (area.x + area.largura / 2),
      (l.minY + l.maxY) / 2 - (area.y + area.altura / 2),
      this.largura,
      this.altura,
    );
    camera.updateProjectionMatrix();
  }
}
