import { sortearDado } from '../../src/engine/aleatorio';
import { aplicar, criarPartida } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { REGRAS_PADRAO, type Cor, type Regras } from '../../src/shared/config';

/** Primeira semente cujo próximo lançamento dá o valor pedido. */
export function sementePara(valor: number): number {
  for (let s = 1; s < 100000; s++) if (sortearDado(s).valor === valor) return s;
  return 1;
}

export interface Cenario {
  peoes: Partial<Record<Cor, number[]>>;
  regras?: Partial<Regras>;
  vez?: number;
  seisSeguidos?: number;
}

export function cenario({ peoes, regras, vez = 0, seisSeguidos = 0 }: Cenario): EstadoJogo {
  const cores = Object.keys(peoes) as Cor[];
  const base = criarPartida(cores, { ...REGRAS_PADRAO.classico, ...regras }, 1);
  return { ...base, vez, seisSeguidos, jogadores: cores.map((cor) => ({ cor, peoes: [...peoes[cor]!] })) };
}

/** Lança o dado forçando o valor (escolhendo a semente). */
export function rolar(estado: EstadoJogo, valor: number) {
  return aplicar({ ...estado, semente: sementePara(valor) }, { tipo: 'rolar' });
}
