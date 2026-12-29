/** Geometria lógica da pista (sem coordenadas de tela). */
import { CORES, type Cor } from '../shared/config';

export const CASAS_PISTA = 52;
export const BASE = -1;
export const ULTIMA_DA_PISTA = 50;
export const CENTRO = 56;

export const SAIDAS: readonly number[] = [0, 13, 26, 39];
export const ESTRELAS: readonly number[] = [8, 21, 34, 47];

export function casaSegura(casa: number): boolean {
  return SAIDAS.includes(casa) || ESTRELAS.includes(casa);
}

/** Casa da pista (0 a 51) ocupada por um peão, ou null se ele está fora dela. */
export function casaDaPista(cor: Cor, progresso: number): number | null {
  if (progresso < 0 || progresso > ULTIMA_DA_PISTA) return null;
  return (13 * CORES.indexOf(cor) + progresso) % CASAS_PISTA;
}
