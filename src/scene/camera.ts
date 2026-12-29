/** Câmera que enquadra o tabuleiro na área livre da tela e orbita com limites. */
import { PerspectiveCamera, Vector3 } from 'three';
import * as Vistas from './vista';
import type { Movimento, Ponto, Vista } from './vista';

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
  /** Canto do enquadramento padrão, antes do zoom. */
  private origem = { x: 0, y: 0 };
  private vista: Vista = { ...Vistas.VISTA_PADRAO };
  private pedido = 1;

  ajustar(largura: number, altura: number, area: Area): void {
    if (this.largura > 1) this.vista = Vistas.redimensionar(this.vista, this.tela, { largura, altura });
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
    return this.inclinacao ?? this.inclinacaoPadrao();
  }

  /** Em pé a vista é mais de cima, para o tabuleiro aproveitar a largura. */
  private inclinacaoPadrao(): number {
    return this.area.altura >= this.area.largura ? 0.34 : 0.62;
  }

  private get tela() {
    return { largura: this.largura, altura: this.altura };
  }

  get zoom(): number {
    return this.vista.zoom;
  }

  /** A vista foi mexida (zoom, deslocamento ou giro). */
  get alterada(): boolean {
    return this.vista.zoom > 1.001 || this.giro !== 0 || this.inclinacao !== null;
  }

  /** Pinça ou roda: o conteúdo acompanha os dedos e amplia em torno do foco. */
  pincar(movimento: Movimento, comecou: boolean): void {
    const passo = Vistas.pincar(this.vista, comecou ? this.vista.zoom : this.pedido, movimento, this.tela);
    this.vista = passo.vista;
    this.pedido = passo.pedido;
    this.aplicarVista();
  }

  /** Devolve a transição até a vista que separa `pontos`, para `k` de 0 a 1. */
  transicaoAte(pontos: Ponto[]): (k: number) => void {
    const de = this.vista;
    const para = Vistas.aproximar(de, pontos, this.tela);
    return (k) => {
      this.vista = Vistas.interpolar(de, para, k);
      this.aplicarVista();
    };
  }

  /** Transição de volta ao enquadramento padrão. */
  transicaoAoPadrao(): (k: number) => void {
    const de = this.vista;
    const giro = this.giro;
    const inclinacao = this.inclinacaoAtual();
    return (k) => {
      this.vista = Vistas.interpolar(de, Vistas.VISTA_PADRAO, k);
      this.giro = giro * (1 - k);
      this.inclinacao = k < 1 ? inclinacao + (this.inclinacaoPadrao() - inclinacao) * k : null;
      this.enquadrar();
    };
  }

  /** O ponto da tela está na área que a HUD deixa livre? */
  naAreaLivre(p: Ponto): boolean {
    return Vistas.visivel({ x: p.x - this.area.x, y: p.y - this.area.y }, this.area);
  }

  private aplicarVista(): void {
    const { zoom, x, y } = this.vista;
    this.camera.setViewOffset(
      this.largura,
      this.altura,
      this.origem.x + x,
      this.origem.y + y,
      this.largura / zoom,
      this.altura / zoom,
    );
    this.camera.updateProjectionMatrix();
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
    this.origem = {
      x: (l.minX + l.maxX) / 2 - (area.x + area.largura / 2),
      y: (l.minY + l.maxY) / 2 - (area.y + area.altura / 2),
    };
    this.aplicarVista();
  }
}
