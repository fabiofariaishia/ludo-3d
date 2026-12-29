/** Transforma receitas em nós WebAudio. Serve ao AudioContext e ao OfflineAudioContext. */
import type { Camada } from './receitas';

export interface Voz {
  /** Abaixa em 30 ms e encerra, sem estalo. */
  parar(): void;
}

export const VOLUME_MESTRE = 0.8;
// o compressor do navegador soma um ganho de compensação; o teto devolve a folga
const TETO = 0.85;
const ATAQUE = 0.003;
const SAIDA_FORCADA = 0.03;

/** Ganho mestre, limitador e teto, ligados ao alto-falante. Devolve a entrada. */
export function criarSaida(contexto: BaseAudioContext): GainNode {
  const mestre = contexto.createGain();
  mestre.gain.value = VOLUME_MESTRE;
  const limitador = contexto.createDynamicsCompressor();
  limitador.threshold.value = -8;
  limitador.knee.value = 4;
  limitador.ratio.value = 20;
  limitador.attack.value = 0.001;
  limitador.release.value = 0.12;
  const teto = contexto.createGain();
  teto.gain.value = TETO;
  mestre.connect(limitador);
  limitador.connect(teto);
  teto.connect(contexto.destination);
  return mestre;
}

const ruidos = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Um segundo de ruído branco, sempre igual, reaproveitado por todos os sons. */
function ruidoBranco(contexto: BaseAudioContext): AudioBuffer {
  let buffer = ruidos.get(contexto);
  if (!buffer) {
    buffer = contexto.createBuffer(1, contexto.sampleRate, contexto.sampleRate);
    const dados = buffer.getChannelData(0);
    let estado = 0x2545f491;
    for (let i = 0; i < dados.length; i++) {
      estado ^= estado << 13;
      estado ^= estado >>> 17;
      estado ^= estado << 5;
      dados[i] = (estado >>> 0) / 0x80000000 - 1;
    }
    ruidos.set(contexto, buffer);
  }
  return buffer;
}

export function tocarCamadas(
  contexto: BaseAudioContext,
  saida: AudioNode,
  camadas: readonly Camada[],
  aoTerminar: () => void,
): Voz {
  const nos: AudioNode[] = [];
  const fontes: AudioScheduledSourceNode[] = [];
  const criado = <T extends AudioNode>(no: T): T => (nos.push(no), no);
  const soltar = () => nos.forEach((no) => no.disconnect());
  let tocando = 0;
  try {
    const voz = criado(contexto.createGain());
    voz.connect(saida);
    const t0 = contexto.currentTime + 0.002;
    for (const c of camadas) {
      const inicio = t0 + c.inicio;
      const fim = inicio + c.duracao;

      const envelope = criado(contexto.createGain());
      envelope.gain.setValueAtTime(0, inicio);
      envelope.gain.linearRampToValueAtTime(c.volume, inicio + ATAQUE);
      envelope.gain.exponentialRampToValueAtTime(c.volume * 0.02, fim - ATAQUE);
      envelope.gain.linearRampToValueAtTime(0, fim);
      envelope.connect(voz);

      let fonte: AudioScheduledSourceNode;
      if (c.tipo === 'tom') {
        const oscilador = criado(contexto.createOscillator());
        oscilador.type = c.onda ?? 'sine';
        oscilador.frequency.setValueAtTime(c.freq, inicio);
        if (c.freqFinal) oscilador.frequency.exponentialRampToValueAtTime(c.freqFinal, fim);
        oscilador.connect(envelope);
        fonte = oscilador;
      } else {
        const origem = criado(contexto.createBufferSource());
        origem.buffer = ruidoBranco(contexto);
        const filtro = criado(contexto.createBiquadFilter());
        filtro.type = 'bandpass';
        filtro.frequency.value = c.freq;
        filtro.Q.value = 1.2;
        origem.connect(filtro);
        filtro.connect(envelope);
        fonte = origem;
      }
      fonte.onended = () => {
        if (--tocando > 0) return;
        soltar();
        aoTerminar();
      };
      fonte.start(inicio);
      fonte.stop(fim + 0.01);
      fontes.push(fonte);
      tocando++;
    }
    return {
      parar() {
        const agora = contexto.currentTime;
        voz.gain.setValueAtTime(1, agora);
        voz.gain.linearRampToValueAtTime(0, agora + SAIDA_FORCADA);
        fontes.forEach((f) => f.stop(agora + SAIDA_FORCADA));
      },
    };
  } catch (erro) {
    fontes.forEach((f) => ((f.onended = null), f.stop()));
    soltar();
    throw erro;
  }
}
