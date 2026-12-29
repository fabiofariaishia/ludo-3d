/** Contrato entre as telas (index.html) e a partida 3D (jogo.html). */
export type Cor = 'vermelho' | 'verde' | 'amarelo' | 'azul';
/** Ordem dos assentos no sentido do jogo. Saída da cor i = casa 13 * i. */
export const CORES: readonly Cor[] = ['vermelho', 'verde', 'amarelo', 'azul'];

export type Nivel = 'facil' | 'medio' | 'dificil';
export type Modo = 'classico' | 'rapido';

export interface Participante {
  cor: Cor;
  nome: string;
  avatar: string;
  tipo: 'humano' | 'maquina';
  /** Só para máquina. */
  nivel?: Nivel;
}

export interface Regras {
  modo: Modo;
  /** O 1 também tira peão da base (padrão: false, só o 6). */
  sairComUm: boolean;
  /** Dois peões da mesma cor na mesma casa bloqueiam a passagem. */
  bloqueio: boolean;
  /** Capturar ou chegar ao centro dá nova jogada. */
  bonus: boolean;
}

export const REGRAS_PADRAO: Readonly<Record<Modo, Regras>> = {
  classico: { modo: 'classico', sairComUm: false, bloqueio: false, bonus: false },
  rapido: { modo: 'rapido', sairComUm: false, bloqueio: false, bonus: true },
};

export interface ConfigPartida {
  /** De 2 a 4 participantes, com pelo menos 1 humano e cores únicas. */
  participantes: Participante[];
  regras: Regras;
  /** Semente opcional, para repetir uma partida em testes. */
  semente?: number;
}

/** As telas abrem a partida em `jogo.html?config=<JSON codificado>`. */
export function urlDaPartida(config: ConfigPartida): string {
  return `jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
}

/** Continua a partida salva. A partida nova troca a própria URL por esta depois do primeiro salvamento. */
export const URL_RETOMAR = 'jogo.html?retomar=1';
export const ROTULO_CONTINUAR = 'Continuar partida';
