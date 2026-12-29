/** Partículas curtas (poeira, faíscas, confete) numa malha instanciada de peças reaproveitadas. */
import {
  BoxGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
  type Color,
} from 'three';

export type Receita = 'impacto' | 'poeira' | 'captura' | 'chegada' | 'confete';
export const MAX_PARTICULAS = 160;

interface Molde {
  total: number;
  /** Vida em ms. */
  vida: number;
  /** Velocidade horizontal e vertical, em casas por segundo. */
  lado: number;
  cima: number;
  gravidade: number;
  tamanho: number;
  /** Cores alternadas com a pedida, para o efeito não sumir sobre a casa da mesma cor. */
  extras?: readonly number[];
}

const MOLDES: Readonly<Record<Receita, Molde>> = {
  impacto: { total: 14, vida: 360, lado: 7.5, cima: 2.2, gravidade: 9, tamanho: 0.22 },
  poeira: { total: 6, vida: 260, lado: 1.7, cima: 0.9, gravidade: 4, tamanho: 0.13 },
  captura: { total: 34, vida: 620, lado: 5.5, cima: 6.5, gravidade: 15, tamanho: 0.3, extras: [0xffffff] },
  chegada: { total: 36, vida: 800, lado: 2.4, cima: 7, gravidade: 11, tamanho: 0.21, extras: [0xffc21a, 0xffffff] },
  confete: { total: 80, vida: 1200, lado: 4.5, cima: 10, gravidade: 12, tamanho: 0.3, extras: [0xffc21a, 0xffffff, 0x2478e8] },
};

interface Peca {
  resta: number;
  vida: number;
  tamanho: number;
  gravidade: number;
  posicao: Vector3;
  velocidade: Vector3;
  giro: number;
  cor: number;
}

const molde = new Object3D();

export class Particulas {
  readonly malha: InstancedMesh;
  /** Reduzir movimento: nada é emitido. */
  desligadas = false;
  private pecas: Peca[] = [];
  private corTemporaria: Color | null = null;

  constructor() {
    this.malha = new InstancedMesh(new BoxGeometry(1, 0.35, 0.7), new MeshBasicMaterial({ toneMapped: false }), MAX_PARTICULAS);
    this.malha.instanceMatrix.setUsage(DynamicDrawUsage);
    this.malha.frustumCulled = false;
    this.malha.count = 0;
    this.malha.visible = false;
  }

  get quantidade(): number {
    return this.pecas.length;
  }

  get ativas(): boolean {
    return this.pecas.length > 0;
  }

  emitir(receita: Receita, posicao: Vector3, cor: Color): void {
    if (this.desligadas) return;
    const m = MOLDES[receita];
    const cores = [cor.getHex(), ...(m.extras ?? [])];
    this.corTemporaria ??= cor.clone();
    for (let i = 0; i < m.total; i++) {
      // o sorteio é só visual: não toca no gerador da partida
      const angulo = ((i + Math.random()) / m.total) * Math.PI * 2;
      const forca = 0.45 + Math.random() * 0.55;
      const vida = m.vida * (0.7 + Math.random() * 0.3);
      // cheio: a peça mais antiga dá lugar à nova
      if (this.pecas.length >= MAX_PARTICULAS) this.pecas.shift();
      this.pecas.push({
        resta: vida,
        vida,
        tamanho: m.tamanho * (0.75 + Math.random() * 0.5),
        gravidade: m.gravidade,
        posicao: posicao.clone(),
        velocidade: new Vector3(Math.cos(angulo) * m.lado * forca, m.cima * (0.4 + Math.random() * 0.6), Math.sin(angulo) * m.lado * forca),
        giro: Math.random() * Math.PI * 2,
        cor: cores[i % cores.length]!,
      });
    }
    this.atualizar();
  }

  avancar(ms: number): void {
    const s = ms / 1000;
    this.pecas = this.pecas.filter((p) => {
      p.resta -= ms;
      p.velocidade.y -= p.gravidade * s;
      p.posicao.addScaledVector(p.velocidade, s);
      // o tabuleiro segura a peça na queda (na subida ela ainda está saindo do chão)
      if (p.posicao.y < 0.25 && p.velocidade.y < 0) {
        p.posicao.y = 0.25;
        p.velocidade.set(p.velocidade.x * 0.8, 0, p.velocidade.z * 0.8);
      }
      p.giro += s * 9;
      return p.resta > 0;
    });
    this.atualizar();
  }

  limpar(): void {
    this.pecas = [];
    this.atualizar();
  }

  private atualizar(): void {
    this.pecas.forEach((p, i) => {
      molde.position.copy(p.posicao);
      molde.rotation.set(p.giro, p.giro * 0.7, p.giro * 0.4);
      // encolhe no fim da vida, no lugar de ficar transparente
      molde.scale.setScalar(p.tamanho * Math.min(1, (p.resta / p.vida) * 2));
      molde.updateMatrix();
      this.malha.setMatrixAt(i, molde.matrix);
      if (this.corTemporaria) this.malha.setColorAt(i, this.corTemporaria.setHex(p.cor));
    });
    this.malha.count = this.pecas.length;
    this.malha.visible = this.pecas.length > 0;
    this.malha.instanceMatrix.needsUpdate = true;
    if (this.malha.instanceColor) this.malha.instanceColor.needsUpdate = true;
  }
}
