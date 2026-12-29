/** Conduz a partida: pede ações ao humano ou à máquina, aplica no motor e manda animar. */
import { escolherJogada } from '../bot/bot';
import { aplicar, jogadasLegais } from '../engine/motor';
import type { Efeitos } from '../efeitos/tipos';
import type { EstadoJogo, Evento, Jogada } from '../engine/tipos';
import type { Cena } from '../scene/cena';
import type { Participante } from '../shared/config';
import type { Hud } from './hud';

export class Partida {
  private esperandoDado: (() => void) | null = null;
  private esperandoPeao: { jogadas: Jogada[]; escolher: (peao: number) => void } | null = null;
  private corDaVez: Participante['cor'] | null = null;
  private ultimaPessoa: Participante['cor'] | null = null;

  constructor(
    private estado: EstadoJogo,
    private participantes: Participante[],
    private cena: Cena,
    private hud: Hud,
    private efeitos: Efeitos,
    /** Chamado a cada ação aplicada, antes de animar: é onde a partida é salva. */
    private aoMudar: (estado: EstadoJogo) => void,
    private aoVencer: (vencedor: Participante) => void,
    /** Partida nova: diz quem foi sorteado para começar. */
    private anunciar = false,
  ) {}

  private participante(cor = this.estado.jogadores[this.estado.vez]!.cor): Participante {
    return this.participantes.find((p) => p.cor === cor)!;
  }

  /** Toque curto no canvas: no dado ou em um peão jogável. Devolve se o toque fez algo. */
  tocar(x: number, y: number): boolean {
    if (this.esperandoDado) {
      if (!this.cena.tocouNoDado(x, y)) return false;
      this.lancar();
      return true;
    }
    if (!this.esperandoPeao) return false;
    const { jogadas, escolher } = this.esperandoPeao;
    const escolha = this.cena.escolherNoPonto(x, y, this.participante().cor, jogadas);
    if (!escolha) return false;
    if ('jogada' in escolha) escolher(escolha.jogada.peao);
    else {
      // não adivinha: aproxima e pede outro toque
      this.cena.aproximar(escolha.pontos);
      this.hud.mensagem('Peões muito juntos: toque de novo no que quer mover');
    }
    return true;
  }

  lancar(): void {
    const seguir = this.esperandoDado;
    this.esperandoDado = null;
    this.hud.botaoDado.disabled = true;
    if (seguir) this.efeitos.toque();
    seguir?.();
  }

  async jogar(): Promise<void> {
    while (this.estado.fase !== 'fim') {
      const vez = this.participante();
      this.hud.atualizar(this.estado, vez.cor);
      await this.cena.levarDado(vez.cor);
      if (vez.cor !== this.corDaVez && vez.tipo === 'humano') this.efeitos.suaVez();
      this.corDaVez = vez.cor;
      if (vez.tipo === 'humano' && vez.cor !== this.ultimaPessoa) {
        // o zoom é de quem estava jogando: outra pessoa começa com a vista inteira
        if (this.ultimaPessoa) await this.cena.vistaPadrao();
        this.ultimaPessoa = vez.cor;
      }
      if (this.anunciar) {
        this.anunciar = false;
        this.hud.mensagem(`${vez.nome} começa!`);
        await this.cena.esperar(1200);
      }
      if (this.estado.fase === 'rolar') await this.rolar(vez);
      else await this.mover(vez);
    }
    const vencedor = this.participante(this.estado.vencedor!);
    this.hud.atualizar(this.estado, vencedor.cor);
    this.hud.mensagem(`${vencedor.nome} venceu!`);
    this.efeitos.evento({ tipo: 'venceu', cor: vencedor.cor }, { humano: vencedor.tipo === 'humano' });
    await this.cena.comemorar(vencedor.cor);
    this.aoVencer(vencedor);
  }

  private async rolar(vez: Participante): Promise<void> {
    if (vez.tipo === 'humano') {
      this.hud.mensagem(`${vez.nome}, toque no dado`);
      this.hud.botaoDado.disabled = false;
      await new Promise<void>((seguir) => (this.esperandoDado = seguir));
    } else {
      this.hud.mensagem(`Vez de ${vez.nome}`);
      await this.cena.esperar(500);
    }
    const { estado, eventos } = aplicar(this.estado, { tipo: 'rolar' });
    this.estado = estado;
    this.aoMudar(estado);
    this.hud.mensagem(`${vez.nome} está lançando…`);
    const rolou = eventos.find((e): e is Extract<Evento, { tipo: 'rolou' }> => e.tipo === 'rolou')!;
    const contexto = { humano: vez.tipo === 'humano' };
    this.efeitos.evento(rolou, { ...contexto, duracaoMs: this.cena.duracaoDoDado });
    await this.cena.rolarDado(rolou.valor);
    this.hud.dado(rolou.valor);

    const terceiro = eventos.find((e) => e.tipo === 'terceiroSeis');
    if (terceiro) {
      this.hud.mensagem('Três 6 seguidos: perdeu a vez');
      this.efeitos.evento(terceiro, contexto);
      await this.cena.esperar(1300);
    } else if (eventos.some((e) => e.tipo === 'semJogada')) {
      const denovo = eventos.some((e) => e.tipo === 'jogaDeNovo');
      this.hud.mensagem(`Tirou ${rolou.valor}: sem jogada${denovo ? ', mas lança de novo' : ''}`);
      await this.cena.esperar(1000);
    }
  }

  private async mover(vez: Participante): Promise<void> {
    const jogadas = jogadasLegais(this.estado);
    const valor = this.estado.dado!;
    let peao: number;
    this.hud.mensagem(`${vez.nome} tirou ${valor}`);
    // peões na mesma casa dão a mesma jogada: não há o que escolher
    if (new Set(jogadas.map((j) => j.de)).size === 1) {
      await this.cena.esperar(350);
      peao = jogadas[0]!.peao;
    } else if (vez.tipo === 'humano') {
      this.hud.mensagem(`Tirou ${valor}: escolha um peão`);
      this.cena.destacar(vez.cor, jogadas);
      peao = await new Promise<number>((escolher) => (this.esperandoPeao = { jogadas, escolher }));
      this.esperandoPeao = null;
      this.cena.apagarDestaques();
    } else {
      await this.cena.esperar(350);
      peao = escolherJogada(this.estado, vez.nivel ?? 'medio');
    }

    const { estado, eventos } = aplicar(this.estado, { tipo: 'mover', peao });
    this.estado = estado;
    this.aoMudar(estado);
    await this.cena.animarJogada(eventos, estado, {
      evento: (e) => this.efeitos.evento(e, { humano: vez.tipo === 'humano' }),
      passo: () => this.efeitos.passo(),
    });

    const capturou = eventos.find((e): e is Extract<Evento, { tipo: 'capturou' }> => e.tipo === 'capturou');
    const chegou = eventos.some((e) => e.tipo === 'chegou');
    const denovo = eventos.some((e) => e.tipo === 'jogaDeNovo');
    const sufixo = denovo ? ' Joga de novo!' : '';
    if (capturou) this.hud.mensagem(`${vez.nome} capturou ${this.participante(capturou.vitima).nome}!${sufixo}`);
    else if (chegou) this.hud.mensagem(`Um peão de ${vez.nome} chegou!${sufixo}`);
    else if (denovo) this.hud.mensagem(`${vez.nome} joga de novo!`);
    if (capturou || chegou) {
      this.hud.atualizar(this.estado, vez.cor);
      await this.cena.esperar(800);
    } else if (denovo) await this.cena.esperar(350);
  }
}
