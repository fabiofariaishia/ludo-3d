/** AudioContext falso: registra os nós criados, ligados, agendados e soltos. */
export class ParamFalso {
  value = 0;
  eventos: { metodo: string; valor: number; tempo: number }[] = [];
  private anotar(metodo: string, valor: number, tempo: number) {
    this.eventos.push({ metodo, valor, tempo });
    return this;
  }
  setValueAtTime(v: number, t: number) { return this.anotar('set', v, t); }
  linearRampToValueAtTime(v: number, t: number) { return this.anotar('linear', v, t); }
  exponentialRampToValueAtTime(v: number, t: number) { return this.anotar('exponencial', v, t); }
  setTargetAtTime(v: number, t: number) { return this.anotar('alvo', v, t); }
  cancelScheduledValues(t: number) { return this.anotar('cancelar', 0, t); }
}

export class NoFalso {
  gain = new ParamFalso();
  frequency = new ParamFalso();
  Q = new ParamFalso();
  threshold = new ParamFalso();
  knee = new ParamFalso();
  ratio = new ParamFalso();
  attack = new ParamFalso();
  release = new ParamFalso();
  type = '';
  buffer: unknown = null;
  onended: (() => void) | null = null;
  destinos: unknown[] = [];
  inicio: number | null = null;
  fim: number | null = null;
  solto = false;
  constructor(readonly especie: string) {}
  connect(destino: unknown) { this.destinos.push(destino); return destino; }
  disconnect() { this.solto = true; }
  start(t = 0) { this.inicio = t; }
  stop(t = 0) { this.fim = t; }
}

export class ContextoFalso {
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = new NoFalso('destino');
  nos: NoFalso[] = [];
  retomadas = 0;
  suspensoes = 0;
  private criar(especie: string) {
    const no = new NoFalso(especie);
    this.nos.push(no);
    return no;
  }
  createGain() { return this.criar('ganho'); }
  createOscillator() { return this.criar('oscilador'); }
  createBufferSource() { return this.criar('fonteDeRuido'); }
  createBiquadFilter() { return this.criar('filtro'); }
  createDynamicsCompressor() { return this.criar('limitador'); }
  createBuffer(_canais: number, tamanho: number) {
    const dados = new Float32Array(tamanho);
    return { getChannelData: () => dados };
  }
  resume() { this.retomadas++; this.state = 'running'; return Promise.resolve(); }
  suspend() { this.suspensoes++; this.state = 'suspended'; return Promise.resolve(); }

  get fontes() { return this.nos.filter((n) => n.inicio !== null); }
  /** Dispara o `onended` de todas as fontes, como o navegador faz no fim do som. */
  terminar() { for (const f of this.fontes) f.onended?.(); }
}
