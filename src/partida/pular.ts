/** Só em desenvolvimento: adianta a partida com a máquina, para capturas e testes manuais. */
import { escolherJogada } from '../bot/bot';
import { aplicar, jogadasLegais } from '../engine/motor';
import type { EstadoJogo } from '../engine/tipos';
import type { Participante } from '../shared/config';

/**
 * `ate` é o número de ações (para no primeiro momento seguinte em que um humano
 * precise escolher entre peões) ou "fim".
 */
export function pular(estado: EstadoJogo, participantes: Participante[], ate: string): EstadoJogo {
  const minimo = ate === 'fim' ? Infinity : Number(ate);
  for (let i = 0; estado.fase !== 'fim' && i < 20000; i++) {
    const cor = estado.jogadores[estado.vez]!.cor;
    const humano = participantes.find((p) => p.cor === cor)!.tipo === 'humano';
    if (i >= minimo && humano && new Set(jogadasLegais(estado).map((j) => j.de)).size > 1) break;
    estado = aplicar(
      estado,
      estado.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolherJogada(estado, 'medio') },
    ).estado;
  }
  return estado;
}
