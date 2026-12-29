/** Peões (todos numa malha instanciada) e anéis de destaque. */
import {
  DynamicDrawUsage,
  InstancedMesh,
  LatheGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  Vector2,
  Vector3,
  type Color,
} from 'three';
import { RAIO_DO_PEAO } from './geometria';

export const ALTURA_DO_PEAO = 1.25;

function geometriaDoPeao(): LatheGeometry {
  const perfil = [
    [0, 0], [0.34, 0], [0.38, 0.04], [0.38, 0.12], [0.33, 0.17], [0.27, 0.2],
    [0.22, 0.32], [0.16, 0.5], [0.12, 0.64], [0.21, 0.67], [0.22, 0.71], [0.12, 0.75],
  ].map(([x, y]) => new Vector2(x, y));
  const raio = 0.22;
  const centro = 0.9;
  for (let i = 0; i <= 10; i++) {
    const a = -0.85 + (i / 10) * (Math.PI / 2 + 0.85);
    perfil.push(new Vector2(Math.max(0, raio * Math.cos(a)), centro + raio * Math.sin(a)));
  }
  const geometria = new LatheGeometry(perfil, 24);
  // o perfil foi desenhado com raio 0,38
  const fator = RAIO_DO_PEAO / 0.38;
  return geometria.scale(fator, fator, fator);
}

export interface PeaoVisual {
  posicao: Vector3;
  escala: number;
  /** Achatamento vertical usado no salto. */
  achatamento: number;
}

const molde = new Object3D();

export class Peoes {
  readonly malha: InstancedMesh;
  readonly visuais: PeaoVisual[];

  constructor(cores: Color[]) {
    const material = new MeshStandardMaterial({ roughness: 0.16, metalness: 0.05 });
    this.malha = new InstancedMesh(geometriaDoPeao(), material, cores.length);
    this.malha.instanceMatrix.setUsage(DynamicDrawUsage);
    this.malha.castShadow = true;
    this.malha.receiveShadow = true;
    this.malha.frustumCulled = false;
    cores.forEach((cor, i) => this.malha.setColorAt(i, cor));
    this.visuais = cores.map(() => ({ posicao: new Vector3(), escala: 1, achatamento: 1 }));
  }

  atualizar(): void {
    this.visuais.forEach((v, i) => {
      molde.position.copy(v.posicao);
      const largura = v.escala * (2 - v.achatamento);
      molde.scale.set(largura, v.escala * v.achatamento, largura);
      molde.updateMatrix();
      this.malha.setMatrixAt(i, molde.matrix);
    });
    this.malha.instanceMatrix.needsUpdate = true;
  }
}

export interface Destaque {
  posicao: Vector3;
  escala: number;
  cor: Color;
}

/** Anéis que pulsam sob os peões jogáveis e marcam os destinos. */
export class Destaques {
  readonly malha: InstancedMesh;
  private itens: Destaque[] = [];

  constructor() {
    const anel = new TorusGeometry(0.5, 0.09, 8, 32);
    anel.rotateX(Math.PI / 2);
    this.malha = new InstancedMesh(anel, new MeshBasicMaterial({ toneMapped: false }), 16);
    this.malha.instanceMatrix.setUsage(DynamicDrawUsage);
    this.malha.frustumCulled = false;
    this.malha.count = 0;
  }

  get ativo(): boolean {
    return this.itens.length > 0;
  }

  definir(itens: Destaque[]): void {
    this.itens = itens;
    this.malha.count = itens.length;
    itens.forEach((item, i) => this.malha.setColorAt(i, item.cor));
    if (this.malha.instanceColor) this.malha.instanceColor.needsUpdate = true;
    this.pulsar(0);
  }

  pulsar(tempo: number): void {
    const pulso = 1 + 0.12 * Math.sin(tempo / 160);
    this.itens.forEach((item, i) => {
      molde.position.copy(item.posicao);
      molde.scale.setScalar(item.escala * pulso);
      molde.updateMatrix();
      this.malha.setMatrixAt(i, molde.matrix);
    });
    this.malha.instanceMatrix.needsUpdate = true;
  }
}
