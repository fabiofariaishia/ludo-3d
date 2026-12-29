/** Contratos dos efeitos (Item 4 do plano 001). */
import type { Evento } from '../engine/tipos';

export type Impacto = 'leve' | 'media' | 'forte';

export type Vibrar = (impacto: Impacto) => void | Promise<void>;

export interface ContextoDoEvento {
  /** Vibra só quando for verdadeiro. */
  humano: boolean;
  /** Duração da animação do dado, para o som de `rolou` acompanhar os quiques. */
  duracaoMs?: number;
}

export interface Efeitos {
  definir(ajustes: { som: boolean; vibracao: boolean; volumeEfeitos?: number }): void;
  evento(evento: Evento, contexto: ContextoDoEvento): void;
  /** Uma chamada por casa percorrida na animação. */
  passo(): void;
  toque(): void;
  /** A vez é de uma pessoa: o motor não emite evento para isso. Não chamar para a máquina. */
  suaVez(): void;
  suspender(): void;
  retomar(): void;
}

export interface OpcoesEfeitos {
  /** Padrão: `navigator.vibrate`, ignorando falhas. */
  vibrar?: Vibrar;
  /** Padrão: `new AudioContext()`. */
  criarContexto?: () => AudioContext;
  /** Onde ouvir o primeiro toque que libera o áudio. Padrão: `window`, se existir. */
  alvoDeDesbloqueio?: EventTarget;
}
