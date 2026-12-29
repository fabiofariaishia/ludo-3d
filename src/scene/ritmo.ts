/** O tempo da cena: animações e esperas, com pausa e velocidade. Puro, sem tela nem relógio. */
export const FATOR_VELOCIDADE = { lenta: 1.5, normal: 1, rapida: 0.45 } as const;

/** Esperas de leitura aceleram menos que os movimentos. */
const MENOR_FATOR_DE_ESPERA = 0.6;

interface Animacao {
  duracao: number;
  tempo: number;
  desenha: boolean;
  passo: (t: number) => void;
  fim: () => void;
}

export class Relogio {
  parado = false;
  /** Multiplica as durações: maior que 1 é mais lento. */
  fator: number = 1;
  private animacoes: Animacao[] = [];

  get ativo(): boolean {
    return this.animacoes.length > 0;
  }

  animar(duracao: number, passo: (t: number) => void, desenha = true): Promise<void> {
    return new Promise((fim) => this.animacoes.push({ duracao, tempo: 0, desenha, passo, fim }));
  }

  /** Quem chama dispara `terminadas` depois de desenhar o quadro. */
  avancar(delta: number): { desenhar: boolean; terminadas: (() => void)[] } {
    const vivas: Animacao[] = [];
    const terminadas: (() => void)[] = [];
    let desenhar = false;
    for (const a of this.animacoes) {
      if (!this.parado) a.tempo += delta / (a.desenha ? this.fator : Math.max(this.fator, MENOR_FATOR_DE_ESPERA));
      const t = Math.min(1, a.tempo / a.duracao);
      a.passo(t);
      desenhar ||= a.desenha;
      if (t >= 1) terminadas.push(a.fim);
      else vivas.push(a);
    }
    this.animacoes = vivas;
    return { desenhar, terminadas };
  }
}
