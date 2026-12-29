/** Conduz a partida: pede ações ao humano ou à máquina, aplica no motor e manda animar. */
import { escolherJogada } from '../bot/bot';
import { aplicar, jogadasLegais } from '../engine/motor';
import type { EstadoJogo, Evento, Jogada } from '../engine/tipos';
import type { Cena } from '../scene/cena';
import type { Participante } from '../shared/config';
import type { Hud } from './hud';

export class Partida {
  private esperandoDado: (() => void) | null = null;
  private esperandoPeao: { jogadas: Jogada[]; escolher: (peao: number) => void } | null = null;

  constructor(
    private estado: EstadoJogo,
    private participantes: Participante[],
    private cena: Cena,
    private hud: Hud,
    private aoVencer: (vencedor: Participante) => void,
  ) {}

  private participante(cor = this.estado.jogadores[this.estado.vez]!.cor): Participante {
    return this.participantes.find((p) => p.cor === cor)!;
  }

  /** Toque curto no canvas: no dado ou em um peão jogável. */
  tocar(x: number, y: number): void {
    if (this.esperandoDado) {
      if (this.cena.tocouNoDado(x, y)) this.lancar();
    } else if (this.esperandoPeao) {
      const { jogadas, escolher } = this.esperandoPeao;
      const jogada = this.cena.jogadaNoPonto(x, y, this.participante().cor, jogadas);
      if (jogada) escolher(jogada.peao);
    }
  }

  lancar(): void {
    const seguir = this.esperandoDado;
    this.esperandoDado = null;
    this.hud.botaoDado.disabled = true;
    seguir?.();
  }

  async jogar(): Promise<void> {
    while (this.estado.fase !== 'fim') {
      const vez = this.participante();
      this.hud.atualizar(this.estado, vez.cor);
      await this.cena.levarDado(vez.cor);
      if (this.estado.fase === 'rolar') await this.rolar(vez);
      else await this.mover(vez);
    }
    const vencedor = this.participante(this.estado.vencedor!);
    this.hud.atualizar(this.estado, vencedor.cor);
    this.hud.mensagem(`${vencedor.nome} venceu!`);
    await this.cena.esperar(500);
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
    this.hud.mensagem(`${vez.nome} está lançando…`);
    const rolou = eventos.find((e): e is Extract<Evento, { tipo: 'rolou' }> => e.tipo === 'rolou')!;
    await this.cena.rolarDado(rolou.valor);
    this.hud.dado(rolou.valor);

    if (eventos.some((e) => e.tipo === 'terceiroSeis')) {
      this.hud.mensagem('Três 6 seguidos: perdeu a vez');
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
    await this.cena.animarJogada(eventos, estado);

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
