/** A cena 3D: desenha o estado do motor e anima os eventos. Não decide nada do jogo. */
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BASE, CENTRO } from '../engine/tabuleiro';
import type { EstadoJogo, Evento, Jogada } from '../engine/tipos';
import type { Cor } from '../shared/config';
import { CameraDoJogo, type Area } from './camera';
import { criarDado, LADO_DO_DADO } from './dado3d';
import { arrumarPeoes, centroDaBase, ESCALA_NO_CENTRO, lugarDoPeao, quaternionDaFace } from './geometria';
import { corDoJogador, token } from './materiais';
import { ALTURA_DO_PEAO, Destaques, Peoes } from './pecas';
import { ALTURA_BASE, ALTURA_CASA, criarTabuleiro } from './tabuleiro3d';

const PIXELS_MAXIMOS = 2_600_000;
const CIMA = new Vector3(0, 1, 0);

interface Animacao {
  duracao: number;
  tempo: number;
  desenha: boolean;
  passo: (t: number) => void;
  fim: () => void;
}

const alturaDe = (progresso: number) =>
  progresso === BASE ? ALTURA_BASE : progresso === CENTRO ? ALTURA_CASA + 0.02 : ALTURA_CASA;
const suave = (t: number) => t * t * (3 - 2 * t);

export class Cena {
  private renderer: WebGLRenderer;
  private cena = new Scene();
  private camera = new CameraDoJogo();
  private dado = criarDado();
  private peoes: Peoes;
  private destaques = new Destaques();
  private cores: Cor[];
  private animacoes: Animacao[] = [];
  private quadro = 0;
  private anterior = 0;
  private ultimoDesenho = 0;
  private sujo = true;
  private corDoDado: Cor | null = null;
  private largura = 1;
  private altura = 1;

  constructor(private canvas: HTMLCanvasElement, estado: EstadoJogo) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    const gerador = new PMREMGenerator(this.renderer);
    this.cena.environment = gerador.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cena.environmentIntensity = 0.55;
    gerador.dispose();

    this.cena.add(new HemisphereLight(0xffffff, 0x54719a, 0.5));
    const sol = new DirectionalLight(0xfff4e2, 1.5);
    sol.position.set(-7, 16, 8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024);
    sol.shadow.radius = 4;
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.02;
    const s = sol.shadow.camera;
    [s.left, s.right, s.top, s.bottom, s.near, s.far] = [-11, 11, 11, -11, 4, 40];
    this.cena.add(sol);

    this.cores = estado.jogadores.map((j) => j.cor);
    const coresDosPeoes: Color[] = this.cores.flatMap((cor) => Array.from({ length: 4 }, () => corDoJogador(cor)));
    this.peoes = new Peoes(coresDosPeoes);
    this.cena.add(criarTabuleiro(), this.peoes.malha, this.destaques.malha, this.dado);

    this.posicionar(estado);
    this.porDadoNaBase(estado.jogadores[estado.vez]!.cor);
    // mesma face mostrada no botão da HUD antes do primeiro lançamento
    this.dado.quaternion
      .copy(quaternionDaFace(estado.dado ?? 6))
      .premultiply(new Quaternion().setFromAxisAngle(CIMA, 0.4));
    canvas.addEventListener('webglcontextrestored', () => this.redesenhar());
  }

  redimensionar(largura: number, altura: number, areaLivre: Area): void {
    this.largura = largura;
    this.altura = altura;
    const limite = Math.sqrt(PIXELS_MAXIMOS / (largura * altura));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limite));
    this.renderer.setSize(largura, altura, false);
    this.camera.ajustar(largura, altura, areaLivre);
    this.redesenhar();
  }

  orbitar(dx: number, dy: number): void {
    this.camera.orbitar(dx, dy);
    this.redesenhar();
  }

  redesenhar(): void {
    this.sujo = true;
    this.agendar();
  }

  /** Espera medida em tempo de tela: para junto com o app em segundo plano. */
  esperar(ms: number): Promise<void> {
    return this.animar(ms, () => {}, false);
  }

  private animar(duracao: number, passo: (t: number) => void, desenha = true): Promise<void> {
    return new Promise((fim) => {
      this.animacoes.push({ duracao, tempo: 0, desenha, passo, fim });
      this.agendar();
    });
  }

  private agendar(): void {
    if (!this.quadro) {
      this.anterior = performance.now();
      this.quadro = requestAnimationFrame(this.rodar);
    }
  }

  private rodar = (agora: number): void => {
    const delta = Math.min(100, Math.max(0, agora - this.anterior));
    this.anterior = agora;
    const terminadas: Animacao[] = [];
    let desenhar = this.sujo;
    for (const a of this.animacoes) {
      a.tempo += delta;
      const t = Math.min(1, a.tempo / a.duracao);
      a.passo(t);
      desenhar ||= a.desenha;
      if (t >= 1) terminadas.push(a);
    }
    this.animacoes = this.animacoes.filter((a) => !terminadas.includes(a));
    // o pulso do destaque basta a 30 quadros por segundo
    if (this.destaques.ativo && agora - this.ultimoDesenho >= 32) desenhar = true;
    if (desenhar) {
      this.destaques.pulsar(agora);
      this.peoes.atualizar();
      this.renderer.render(this.cena, this.camera.camera);
      this.ultimoDesenho = agora;
      this.sujo = false;
    }
    this.quadro = this.animacoes.length || this.destaques.ativo ? requestAnimationFrame(this.rodar) : 0;
    terminadas.forEach((a) => a.fim());
  };

  private indice(cor: Cor, peao: number): number {
    return this.cores.indexOf(cor) * 4 + peao;
  }

  /** Coloca todos os peões no lugar, sem animar. */
  posicionar(estado: EstadoJogo): void {
    arrumarPeoes(estado).forEach((lugares, a) =>
      lugares.forEach((l, i) => {
        const v = this.peoes.visuais[a * 4 + i]!;
        v.posicao.set(l.x, alturaDe(estado.jogadores[a]!.peoes[i]!), l.z);
        v.escala = l.escala;
      }),
    );
    this.redesenhar();
  }

  /** Desliza os peões até a arrumação do estado. */
  private acomodar(estado: EstadoJogo): Promise<void> {
    const alvos = arrumarPeoes(estado).flatMap((lugares, a) =>
      lugares.map((l, i) => ({ posicao: new Vector3(l.x, alturaDe(estado.jogadores[a]!.peoes[i]!), l.z), escala: l.escala })),
    );
    const inicio = this.peoes.visuais.map((v) => ({ posicao: v.posicao.clone(), escala: v.escala }));
    return this.animar(180, (t) => {
      this.peoes.visuais.forEach((v, i) => {
        v.posicao.lerpVectors(inicio[i]!.posicao, alvos[i]!.posicao, suave(t));
        v.escala = inicio[i]!.escala + (alvos[i]!.escala - inicio[i]!.escala) * suave(t);
      });
    });
  }

  private saltar(indice: number, destino: Vector3, escala: number, alturaDoSalto: number, duracao: number) {
    const v = this.peoes.visuais[indice]!;
    const inicio = v.posicao.clone();
    const escalaInicial = v.escala;
    return this.animar(duracao, (t) => {
      v.posicao.lerpVectors(inicio, destino, t);
      v.posicao.y += Math.sin(Math.PI * t) * alturaDoSalto;
      v.escala = escalaInicial + (escala - escalaInicial) * t;
      // estica no ar e achata ao pousar
      v.achatamento = t < 1 ? 1 + 0.14 * Math.sin(Math.PI * t) - (t > 0.82 ? 0.2 * Math.sin(((t - 0.82) / 0.18) * Math.PI) : 0) : 1;
    });
  }

  async animarJogada(eventos: Evento[], estado: EstadoJogo): Promise<void> {
    for (const evento of eventos) {
      if (evento.tipo === 'moveu') {
        for (const progresso of evento.caminho) {
          const l = lugarDoPeao(evento.cor, progresso, evento.peao);
          const destino = new Vector3(l.x, alturaDe(progresso), l.z);
          const saindo = evento.de === BASE;
          await this.saltar(
            this.indice(evento.cor, evento.peao),
            destino,
            progresso === CENTRO ? ESCALA_NO_CENTRO : 0.92,
            saindo ? 2 : 0.7,
            saindo ? 420 : 170,
          );
        }
      } else if (evento.tipo === 'capturou') {
        const l = lugarDoPeao(evento.vitima, BASE, evento.peao);
        await this.saltar(this.indice(evento.vitima, evento.peao), new Vector3(l.x, ALTURA_BASE, l.z), 1, 4, 620);
      }
    }
    await this.acomodar(estado);
  }

  private posicaoDoDado(cor: Cor): Vector3 {
    const c = centroDaBase(cor);
    return new Vector3(c.x, ALTURA_BASE + LADO_DO_DADO / 2, c.z);
  }

  private porDadoNaBase(cor: Cor): void {
    this.corDoDado = cor;
    this.dado.position.copy(this.posicaoDoDado(cor));
  }

  /** Leva o dado até a base de quem vai jogar. */
  async levarDado(cor: Cor): Promise<void> {
    if (cor === this.corDoDado) return;
    this.corDoDado = cor;
    const inicio = this.dado.position.clone();
    const destino = this.posicaoDoDado(cor);
    await this.animar(320, (t) => {
      this.dado.position.lerpVectors(inicio, destino, suave(t));
      this.dado.position.y += Math.sin(Math.PI * t) * 2.5;
    });
  }

  /** Rola o dado e para exatamente na face que o motor sorteou. */
  async rolarDado(valor: number): Promise<void> {
    // o giro final e o eixo são só visuais: o valor já está decidido
    const alvo = quaternionDaFace(valor).premultiply(
      new Quaternion().setFromAxisAngle(CIMA, (Math.random() - 0.5) * 0.9),
    );
    const eixo = new Vector3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize();
    const repouso = this.dado.position.clone();
    const extra = new Quaternion();
    await this.animar(850, (t) => {
      const resta = (1 - t) ** 2.2;
      extra.setFromAxisAngle(eixo, resta * Math.PI * 6);
      this.dado.quaternion.copy(alvo).premultiply(extra);
      const quique = Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * (t < 0.4 ? 2.6 : 1.6);
      this.dado.position.set(repouso.x, repouso.y + quique, repouso.z);
    });
    this.dado.quaternion.copy(alvo);
    this.redesenhar();
  }

  /** Acende anéis sob os peões jogáveis e nos destinos deles. */
  destacar(cor: Cor, jogadas: Jogada[]): void {
    const tinta = corDoJogador(cor);
    const escuro = token('tinta');
    this.destaques.definir(
      jogadas.flatMap((j) => {
        const v = this.peoes.visuais[this.indice(cor, j.peao)]!;
        const destino = lugarDoPeao(cor, j.para, j.peao);
        return [
          { posicao: v.posicao.clone().setY(v.posicao.y + 0.07), escala: v.escala, cor: escuro },
          { posicao: new Vector3(destino.x, alturaDe(j.para) + 0.05, destino.z), escala: 0.62, cor: tinta },
        ];
      }),
    );
    this.redesenhar();
  }

  apagarDestaques(): void {
    this.destaques.definir([]);
    this.redesenhar();
  }

  private naTela(ponto: Vector3): { x: number; y: number } {
    const p = ponto.clone().project(this.camera.camera);
    return { x: ((p.x + 1) / 2) * this.largura, y: ((1 - p.y) / 2) * this.altura };
  }

  /** Tamanho aproximado de uma casa em pixels, para definir a folga do toque. */
  private casaEmPixels(): number {
    return Math.abs(this.naTela(new Vector3(0.5, 0, 0)).x - this.naTela(new Vector3(-0.5, 0, 0)).x);
  }

  /** Jogada cujo peão (ou destino) está mais perto do toque. */
  jogadaNoPonto(x: number, y: number, cor: Cor, jogadas: Jogada[]): Jogada | null {
    const retangulo = this.canvas.getBoundingClientRect();
    const raio = Math.max(32, this.casaEmPixels() * 1.1);
    let melhor: Jogada | null = null;
    let menor = raio;
    for (const jogada of jogadas) {
      const v = this.peoes.visuais[this.indice(cor, jogada.peao)]!;
      const destino = lugarDoPeao(cor, jogada.para, jogada.peao);
      const pontos = [
        v.posicao.clone().setY(v.posicao.y + (ALTURA_DO_PEAO / 2) * v.escala),
        new Vector3(destino.x, alturaDe(jogada.para), destino.z),
      ];
      for (const ponto of pontos) {
        const t = this.naTela(ponto);
        const distancia = Math.hypot(t.x - (x - retangulo.left), t.y - (y - retangulo.top));
        if (distancia < menor) [melhor, menor] = [jogada, distancia];
      }
    }
    return melhor;
  }

  tocouNoDado(x: number, y: number): boolean {
    const retangulo = this.canvas.getBoundingClientRect();
    const t = this.naTela(this.dado.position);
    return Math.hypot(t.x - (x - retangulo.left), t.y - (y - retangulo.top)) <= Math.max(36, this.casaEmPixels() * 1.4);
  }
}
