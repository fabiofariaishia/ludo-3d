/** Que jogada o dedo quis dizer. Puro: recebe os alvos já em pixels da tela. */
import type { Jogada } from '../engine/tipos';
import type { Ponto } from './vista';

export interface Alvo {
  jogada: Jogada;
  peao: Ponto;
  destino: Ponto;
}
export type Escolha = { jogada: Jogada } | { ambiguo: Jogada[]; pontos: Ponto[] } | null;

/** Diferença de distância, em px, abaixo da qual não dá para saber qual o dedo quis. */
const FOLGA = 14;

/**
 * O peão desenhado tem preferência sobre o destino marcado no chão.
 * Peões da mesma cor na mesma casa fazem a mesma jogada e contam como um só.
 */
export function escolherNoToque(toque: Ponto, alvos: Alvo[], raio: number): Escolha {
  const distancia = (p: Ponto) => Math.hypot(p.x - toque.x, p.y - toque.y);
  const grupos = new Map<number, { jogada: Jogada; ponto: Ponto; d: number }>();
  for (const { jogada, peao, destino } of alvos) {
    const noPeao = distancia(peao);
    const noDestino = distancia(destino) + FOLGA;
    const [ponto, d] = noPeao <= noDestino ? [peao, noPeao] : [destino, noDestino];
    if (d <= raio && d < (grupos.get(jogada.de)?.d ?? Infinity)) grupos.set(jogada.de, { jogada, ponto, d });
  }
  const perto = [...grupos.values()];
  const menor = Math.min(...perto.map((g) => g.d));
  const empatados = perto.filter((g) => g.d - menor < FOLGA);
  if (empatados.length === 0) return null;
  if (empatados.length === 1) return { jogada: empatados[0]!.jogada };
  return { ambiguo: empatados.map((g) => g.jogada), pontos: empatados.map((g) => g.ponto) };
}
