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
import type { Ajustes } from '../ui/armazenamento';
import { CameraDoJogo, type Area } from './camera';
import { criarContorno } from './contorno';
import { criarDado, LADO_DO_DADO } from './dado3d';
import { arrumarPeoes, centroDaBase, ESCALA_NO_CENTRO, lugarDoPeao, quaternionDaFace } from './geometria';
import { corDoJogador, token } from './materiais';
import { Particulas } from './particulas';
import { ALTURA_DO_PEAO, Destaques, Peoes } from './pecas';
import { FATOR_VELOCIDADE, Relogio } from './ritmo';
import { encenarJogada, type Aviso } from './roteiro';
import { ALTURA_BASE, ALTURA_CASA, criarTabuleiro } from './tabuleiro3d';
import { escolherNoToque, type Escolha } from './toque';
import type { Movimento, Ponto } from './vista';

const PIXELS_MAXIMOS = 2_600_000;
const CIMA = new Vector3(0, 1, 0);
const DURACAO_DO_DADO = 850;
/** Deslocamento máximo da câmera no primeiro quique do dado, em casas. */
const TREMOR = 0.06;
/** Mais escura que o papel do tabuleiro, para a poeira aparecer sobre ele. */
const POEIRA = new Color('#ab9771');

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
  private relogio = new Relogio();
  private particulas = new Particulas();
  private contorno = criarContorno();
  private reduzido = false;
  private tremor = 0;
  /** Muda a cada gesto, para uma transição de vista em andamento desistir. */
  private vezDaVista = 0;
  /** A vista mudou (zoom, deslocamento ou giro): a HUD mostra ou esconde o botão. */
  aoMudarVista: () => void = () => {};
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
    this.cena.add(criarTabuleiro(), this.contorno.malha, this.peoes.malha, this.destaques.malha, this.dado, this.particulas.malha);
    this.contorno.apontar(estado.jogadores[estado.vez]!.cor);
    this.contorno.avancar(1);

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
    this.vezDaVista++;
    this.camera.ajustar(largura, altura, areaLivre);
    this.redesenhar();
    this.aoMudarVista();
  }

  orbitar(dx: number, dy: number): void {
    this.vezDaVista++;
    this.camera.orbitar(dx, dy);
    this.redesenhar();
    this.aoMudarVista();
  }

  /** Pinça ou roda do mouse, com o foco em px da página. `comecou`: primeiro passo do gesto. */
  pincar({ foco, fator, dx, dy }: Movimento, comecou = true): void {
    this.vezDaVista++;
    this.camera.pincar({ foco: this.local(foco.x, foco.y), fator, dx, dy }, comecou);
    this.redesenhar();
    this.aoMudarVista();
  }

  get vistaAlterada(): boolean {
    return this.camera.alterada;
  }

  /** Volta ao enquadramento padrão, com animação curta (direto ao reduzir movimento). */
  vistaPadrao(): Promise<void> {
    if (!this.camera.alterada) return Promise.resolve();
    return this.transitar(this.camera.transicaoAoPadrao());
  }

  /** Aproxima a vista de pontos da tela (os de `escolherNoPonto`) que ficaram juntos demais. */
  aproximar(pontos: Ponto[]): void {
    void this.transitar(this.camera.transicaoAte(pontos));
  }

  private transitar(quadro: (k: number) => void): Promise<void> {
    const minha = ++this.vezDaVista;
    const passo = (k: number) => {
      if (minha !== this.vezDaVista) return;
      quadro(k);
      this.aoMudarVista();
    };
    if (this.reduzido) {
      passo(1);
      this.redesenhar();
      return Promise.resolve();
    }
    return this.animar(220, (t) => passo(suave(t)));
  }

  /** Com zoom, a ação não pode acontecer fora da vista. */
  private garantirNaVista(pontos: Vector3[]): Promise<void> {
    if (this.camera.zoom <= 1.001 || pontos.every((p) => this.camera.naAreaLivre(this.naTela(p)))) {
      return Promise.resolve();
    }
    return this.vistaPadrao();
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
    const fim = this.relogio.animar(duracao, passo, desenha);
    this.agendar();
    return fim;
  }

  private agendar(): void {
    // pausada, só o redesenho (tela redimensionada) gasta um quadro
    if (!this.quadro && (!this.relogio.parado || this.sujo)) {
      this.anterior = performance.now();
      this.quadro = requestAnimationFrame(this.rodar);
    }
  }

  /** Congela animações e esperas, até `continuar()`. */
  pausar(): void {
    this.relogio.parado = true;
  }

  continuar(): void {
    this.relogio.parado = false;
    // o tempo parado não conta
    this.anterior = performance.now();
    this.agendar();
  }

  definirRitmo({ velocidade, reduzirMovimento }: Pick<Ajustes, 'velocidade' | 'reduzirMovimento'>): void {
    this.relogio.fator = FATOR_VELOCIDADE[velocidade];
    this.reduzido = reduzirMovimento;
    this.particulas.desligadas = reduzirMovimento;
    if (reduzirMovimento) this.particulas.limpar();
  }

  private get amplitude(): number {
    return this.reduzido ? 0.3 : 1;
  }

  /** Tempo real da rolagem, para o som acompanhar os quiques. */
  get duracaoDoDado(): number {
    return DURACAO_DO_DADO * this.relogio.fator;
  }

  private rodar = (agora: number): void => {
    const delta = this.relogio.parado ? 0 : Math.min(100, Math.max(0, agora - this.anterior));
    this.anterior = agora;
    const passo = this.relogio.avancar(delta);
    let desenhar = this.sujo || passo.desenhar;
    // o pulso do destaque basta a 30 quadros por segundo
    if (this.destaques.ativo && agora - this.ultimoDesenho >= 32) desenhar = true;
    if (this.particulas.ativas) {
      this.particulas.avancar(delta);
      desenhar = true;
    }
    if (desenhar) {
      this.destaques.pulsar(agora);
      this.peoes.atualizar();
      const camera = this.camera.camera;
      camera.position.x += this.tremor;
      camera.updateMatrixWorld();
      this.renderer.render(this.cena, camera);
      camera.position.x -= this.tremor;
      camera.updateMatrixWorld();
      this.ultimoDesenho = agora;
      this.sujo = false;
    }
    const ativa = this.relogio.ativo || this.destaques.ativo || this.particulas.ativas;
    this.quadro = ativa && !this.relogio.parado ? requestAnimationFrame(this.rodar) : 0;
    passo.terminadas.forEach((fim) => fim());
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
    const altura = alturaDoSalto * this.amplitude;
    return this.animar(duracao, (t) => {
      v.posicao.lerpVectors(inicio, destino, t);
      v.posicao.y += Math.sin(Math.PI * t) * altura;
      v.escala = escalaInicial + (escala - escalaInicial) * t;
      // estica no ar e achata ao pousar
      v.achatamento = t < 1 ? 1 + 0.14 * Math.sin(Math.PI * t) - (t > 0.82 ? 0.2 * Math.sin(((t - 0.82) / 0.18) * Math.PI) : 0) : 1;
    });
  }

  private visual(cor: Cor, peao: number) {
    return this.peoes.visuais[this.indice(cor, peao)]!;
  }

  /** Anima um movimento, avisando o som de cada momento. */
  async animarJogada(eventos: Evento[], estado: EstadoJogo, aviso: Aviso): Promise<void> {
    await this.garantirNaVista(
      eventos.flatMap((e) => {
        const chao = (cor: Cor, progresso: number, peao: number) => {
          const l = lugarDoPeao(cor, progresso, peao);
          return new Vector3(l.x, alturaDe(progresso), l.z);
        };
        if (e.tipo === 'moveu') return [this.visual(e.cor, e.peao).posicao, ...e.caminho.map((p) => chao(e.cor, p, e.peao))];
        return e.tipo === 'capturou' ? [chao(e.vitima, BASE, e.peao)] : [];
      }),
    );
    await encenarJogada(
      eventos,
      {
        caminhar: async (e, pousou) => {
          const saindo = e.de === BASE;
          for (const progresso of e.caminho) {
            const l = lugarDoPeao(e.cor, progresso, e.peao);
            const destino = new Vector3(l.x, alturaDe(progresso), l.z);
            await this.saltar(
              this.indice(e.cor, e.peao),
              destino,
              progresso === CENTRO ? ESCALA_NO_CENTRO : 0.92,
              saindo ? 2 : 0.7,
              saindo ? 420 : 170,
            );
            pousou(progresso);
            this.particulas.emitir('poeira', destino, POEIRA);
          }
        },
        capturar: async (e) => {
          const l = lugarDoPeao(e.vitima, BASE, e.peao);
          this.particulas.emitir('captura', this.visual(e.vitima, e.peao).posicao, corDoJogador(e.vitima));
          await this.saltar(this.indice(e.vitima, e.peao), new Vector3(l.x, ALTURA_BASE, l.z), 1, 4, 620);
        },
        chegar: (e) => {
          this.particulas.emitir('chegada', this.visual(e.cor, e.peao).posicao, corDoJogador(e.cor));
          this.agendar();
        },
      },
      aviso,
    );
    await this.acomodar(estado);
  }

  /** Confete e pulos dos quatro peões do vencedor, cerca de 1,2 s. */
  async comemorar(cor: Cor): Promise<void> {
    if (this.reduzido) return this.esperar(500);
    const tinta = corDoJogador(cor);
    const base = centroDaBase(cor);
    this.particulas.emitir('confete', new Vector3(0, 1, 0), tinta);
    this.particulas.emitir('confete', new Vector3(base.x, 1, base.z), tinta);
    const peoes = Array.from({ length: 4 }, (_, i) => this.visual(cor, i));
    const chao = peoes.map((v) => v.posicao.y);
    await this.animar(1200, (t) => {
      peoes.forEach((v, i) => {
        v.posicao.y = chao[i]! + Math.abs(Math.sin(t * Math.PI * 3 + (t < 1 ? i * 0.5 * (1 - t) : 0))) * 1.3 * (1 - t * 0.5);
        if (t >= 1) v.posicao.y = chao[i]!;
      });
    });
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
    this.contorno.apontar(cor);
    await this.garantirNaVista([destino]);
    await this.animar(320, (t) => {
      this.contorno.avancar(suave(t), !this.reduzido);
      this.dado.position.lerpVectors(inicio, destino, suave(t));
      this.dado.position.y += Math.sin(Math.PI * t) * 2.5 * this.amplitude;
    });
  }

  /** Rola o dado e para exatamente na face que o motor sorteou. */
  async rolarDado(valor: number): Promise<void> {
    await this.garantirNaVista([this.dado.position]);
    // o giro final e o eixo são só visuais: o valor já está decidido
    const alvo = quaternionDaFace(valor).premultiply(
      new Quaternion().setFromAxisAngle(CIMA, (Math.random() - 0.5) * 0.9),
    );
    const eixo = new Vector3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize();
    const repouso = this.dado.position.clone();
    const extra = new Quaternion();
    const giros = this.reduzido ? 2 : 6;
    // o quique toca o chão em 0,4 e em 0,8
    const toques = [0.4, 0.8];
    await this.animar(DURACAO_DO_DADO, (t) => {
      const resta = (1 - t) ** 2.2;
      extra.setFromAxisAngle(eixo, resta * Math.PI * giros);
      this.dado.quaternion.copy(alvo).premultiply(extra);
      const quique = Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * (t < 0.4 ? 2.6 : 1.6);
      this.dado.position.set(repouso.x, repouso.y + quique * this.amplitude, repouso.z);
      while (toques.length && t >= toques[0]!) {
        if (toques.shift() === 0.4) this.tremer();
        const chao = new Vector3(repouso.x, ALTURA_BASE + 0.1, repouso.z);
        this.particulas.emitir('impacto', chao, POEIRA);
      }
    });
    this.dado.quaternion.copy(alvo);
    this.redesenhar();
  }

  private tremer(): void {
    if (this.reduzido) return;
    void this.animar(120, (t) => {
      this.tremor = Math.sin(t * Math.PI * 6) * (1 - t) * TREMOR;
    });
  }

  /** Alto do peão em px CSS da página, para rótulos em HTML. */
  pontoDoPeao(cor: Cor, peao: number): { x: number; y: number } {
    const v = this.visual(cor, peao);
    const t = this.naTela(v.posicao.clone().setY(v.posicao.y + ALTURA_DO_PEAO * v.escala));
    const retangulo = this.canvas.getBoundingClientRect();
    return { x: t.x + retangulo.left, y: t.y + retangulo.top };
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

  private local(x: number, y: number): Ponto {
    const retangulo = this.canvas.getBoundingClientRect();
    return { x: x - retangulo.left, y: y - retangulo.top };
  }

  /** A jogada que o toque quis dizer, medida no peão como está desenhado agora. */
  escolherNoPonto(x: number, y: number, cor: Cor, jogadas: Jogada[]): Escolha {
    const alvos = jogadas.map((jogada) => {
      const v = this.visual(cor, jogada.peao);
      const destino = lugarDoPeao(cor, jogada.para, jogada.peao);
      return {
        jogada,
        peao: this.naTela(v.posicao.clone().setY(v.posicao.y + ALTURA_DO_PEAO * 0.55 * v.escala)),
        destino: this.naTela(new Vector3(destino.x, alturaDe(jogada.para), destino.z)),
      };
    });
    return escolherNoToque(this.local(x, y), alvos, Math.max(32, this.casaEmPixels() * 1.1));
  }

  tocouNoDado(x: number, y: number): boolean {
    const retangulo = this.canvas.getBoundingClientRect();
    const t = this.naTela(this.dado.position);
    return Math.hypot(t.x - (x - retangulo.left), t.y - (y - retangulo.top)) <= Math.max(36, this.casaEmPixels() * 1.4);
  }
}
