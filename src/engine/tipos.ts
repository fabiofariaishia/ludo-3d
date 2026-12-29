/** Tipos do motor. Tudo aqui é JSON puro, para o estado poder ir a um servidor. */
import type { Cor, Regras } from '../shared/config';

export interface JogadorEstado {
  cor: Cor;
  /** Progresso de cada peão: -1 base, 0 a 50 pista, 51 a 55 reta final, 56 centro. */
  peoes: number[];
}

export interface EstadoJogo {
  regras: Regras;
  /** Em ordem de assento (sentido do jogo). */
  jogadores: JogadorEstado[];
  /** Índice em `jogadores`. */
  vez: number;
  fase: 'rolar' | 'mover' | 'fim';
  /** Valor sorteado que aguarda o movimento. */
  dado: number | null;
  seisSeguidos: number;
  /** Estado interno do gerador de números aleatórios. */
  semente: number;
  vencedor: Cor | null;
  /** Quantidade de lançamentos do dado desde o início. */
  lancamentos: number;
}

export type Acao = { tipo: 'rolar' } | { tipo: 'mover'; peao: number };

export interface Jogada {
  peao: number;
  de: number;
  para: number;
  capturas: { cor: Cor; peao: number }[];
}

export type Evento =
  | { tipo: 'rolou'; cor: Cor; valor: number }
  | { tipo: 'terceiroSeis'; cor: Cor }
  | { tipo: 'semJogada'; cor: Cor }
  /** `caminho` lista cada progresso visitado, na ordem, para animar casa a casa. */
  | { tipo: 'moveu'; cor: Cor; peao: number; de: number; para: number; caminho: number[] }
  | { tipo: 'capturou'; cor: Cor; vitima: Cor; peao: number; de: number }
  | { tipo: 'chegou'; cor: Cor; peao: number }
  | { tipo: 'jogaDeNovo'; cor: Cor; motivo: 'seis' | 'captura' | 'chegada' }
  | { tipo: 'passouVez'; cor: Cor }
  | { tipo: 'venceu'; cor: Cor };

export interface Resultado {
  estado: EstadoJogo;
  eventos: Evento[];
}
