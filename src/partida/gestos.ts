/** Separa toque, giro e pinça a partir dos eventos de ponteiro. Puro. */
export type Gesto =
  | { tipo: 'toque'; x: number; y: number }
  | { tipo: 'girar'; dx: number; dy: number }
  | { tipo: 'pinca'; comecou: boolean; foco: { x: number; y: number }; fator: number; dx: number; dy: number };

/** Movimento, em px, a partir do qual o toque vira giro. */
const LIMIAR = 10;
/** Depois da pinça, os dedos que sobram ou voltam não tocam em nada. */
const DESCANSO = 250;

interface Dedo {
  x: number;
  y: number;
}

export class Gestos {
  private dedos = new Map<number, Dedo>();
  private pinca = false;
  private inerte = false;
  private arrastando = false;
  private livreEm = 0;
  private pincaNova = false;

  /** Pinça em andamento ou recém-terminada: nada deve escolher peão nem lançar o dado. */
  bloqueado(agora: number): boolean {
    return this.pinca || agora < this.livreEm;
  }

  pressionar(id: number, x: number, y: number, agora: number): void {
    if (this.dedos.size >= 2) return;
    if (this.dedos.size === 0) {
      this.inerte = agora < this.livreEm;
      this.arrastando = false;
    }
    this.dedos.set(id, { x, y });
    if (this.dedos.size === 2) this.pinca = this.pincaNova = true;
  }

  private medir() {
    const [a, b] = [...this.dedos.values()] as [Dedo, Dedo];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, afastamento: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  mover(id: number, x: number, y: number): Gesto | null {
    const dedo = this.dedos.get(id);
    if (!dedo) return null;
    if (this.dedos.size === 2) {
      const antes = this.medir();
      this.dedos.set(id, { x, y });
      const depois = this.medir();
      const comecou = this.pincaNova;
      this.pincaNova = false;
      return {
        tipo: 'pinca',
        comecou,
        foco: { x: depois.x, y: depois.y },
        fator: antes.afastamento > 0 ? depois.afastamento / antes.afastamento : 1,
        dx: depois.x - antes.x,
        dy: depois.y - antes.y,
      };
    }
    const dx = x - dedo.x;
    const dy = y - dedo.y;
    if (!this.arrastando && Math.hypot(dx, dy) < LIMIAR) return null;
    this.arrastando = true;
    this.dedos.set(id, { x, y });
    return this.pinca || this.inerte ? null : { tipo: 'girar', dx, dy };
  }

  soltar(id: number, agora: number): Gesto | null {
    const dedo = this.dedos.get(id);
    if (!dedo) return null;
    const toque = !this.pinca && !this.inerte && !this.arrastando;
    this.cancelar(id, agora);
    return toque ? { tipo: 'toque', x: dedo.x, y: dedo.y } : null;
  }

  cancelar(id: number, agora: number): void {
    if (!this.dedos.delete(id) || this.dedos.size > 0 || !this.pinca) return;
    this.pinca = false;
    this.livreEm = agora + DESCANSO;
  }
}

const INTERVALO_DUPLO = 350;
const RAIO_DUPLO = 40;

export class ToqueDuplo {
  private anterior: { x: number; y: number; agora: number } | null = null;

  /** `agiu`: o toque já fez algo na partida. Devolve true no segundo toque à toa. */
  registrar(x: number, y: number, agora: number, agiu: boolean): boolean {
    const a = this.anterior;
    const duplo = !agiu && !!a && agora - a.agora <= INTERVALO_DUPLO && Math.hypot(x - a.x, y - a.y) <= RAIO_DUPLO;
    this.anterior = agiu || duplo ? null : { x, y, agora };
    return duplo;
  }
}
