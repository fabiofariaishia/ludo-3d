/**
 * Jogador da máquina. Só escolhe entre as jogadas legais do motor e não usa
 * Math.random: o sorteio do nível fácil sai do próprio estado, sem mexer no dado.
 */
import { sortear } from '../engine/aleatorio';
import { jogadasLegais } from '../engine/motor';
import { BASE, casaDaPista, casaSegura, CENTRO, ULTIMA_DA_PISTA } from '../engine/tabuleiro';
import type { EstadoJogo, Jogada } from '../engine/tipos';
import type { Cor, Nivel } from '../shared/config';

export function escolherJogada(estado: EstadoJogo, nivel: Nivel): number {
  const jogadas = jogadasLegais(estado);
  if (jogadas.length === 0) throw new Error('Não há jogada legal.');
  if (nivel === 'facil') {
    const r = sortear((estado.semente ^ 0x5bd1e995) >>> 0).valor;
    return jogadas[Math.floor(r * jogadas.length)]!.peao;
  }
  const avaliar = nivel === 'medio' ? notaMedia : notaDificil;
  let melhor = jogadas[0]!;
  let melhorNota = -Infinity;
  for (const jogada of jogadas) {
    const nota = avaliar(estado, jogada);
    if (nota > melhorNota) [melhor, melhorNota] = [jogada, nota];
  }
  return melhor.peao;
}

/** Prioridades simples: capturar, chegar, sair, abrigar-se e, senão, o peão da frente. */
function notaMedia(estado: EstadoJogo, { de, para, capturas }: Jogada): number {
  const { cor } = estado.jogadores[estado.vez]!;
  const casa = casaDaPista(cor, para);
  if (capturas.length) return 1000;
  if (para === CENTRO) return 900;
  if (de === BASE) return 800;
  if (para > ULTIMA_DA_PISTA && de <= ULTIMA_DA_PISTA) return 700;
  if (casa !== null && casaSegura(casa)) return 600;
  return para;
}

/** Chance aproximada de um peão de `cor` parado em `casa` ser capturado na rodada. */
function risco(estado: EstadoJogo, cor: Cor, casa: number | null, ignorar: Jogada['capturas']): number {
  if (casa === null || casaSegura(casa)) return 0;
  let livre = 1;
  for (const outro of estado.jogadores) {
    if (outro.cor === cor) continue;
    const alcance = new Set<number>();
    outro.peoes.forEach((p, i) => {
      if (ignorar.some((c) => c.cor === outro.cor && c.peao === i)) return;
      const posicao = casaDaPista(outro.cor, p);
      if (posicao === null) return;
      const distancia = (casa - posicao + 52) % 52;
      // o adversário não dá a volta: depois da casa 50 dele, vai para a reta final
      if (distancia >= 1 && distancia <= 6 && p + distancia <= ULTIMA_DA_PISTA) alcance.add(distancia);
    });
    livre *= 1 - alcance.size / 6;
  }
  return 1 - livre;
}

/** Pondera ganho, captura e perigo (antes e depois do movimento). */
function notaDificil(estado: EstadoJogo, jogada: Jogada): number {
  const jogador = estado.jogadores[estado.vez]!;
  const { cor } = jogador;
  const { peao, de, para, capturas } = jogada;
  const origem = casaDaPista(cor, de);
  const destino = casaDaPista(cor, para);
  /** Quanto se perde se o peão voltar à base. */
  const valor = (progresso: number) => progresso + 14;

  let nota = para - Math.max(de, 0);
  if (de === BASE) nota += 24;
  if (para === CENTRO) nota += 34;
  else if (para > ULTIMA_DA_PISTA && de <= ULTIMA_DA_PISTA) nota += 22;
  for (const c of capturas) {
    const vitima = estado.jogadores.find((j) => j.cor === c.cor)!;
    nota += 26 + valor(vitima.peoes[c.peao]!);
  }
  if (destino !== null && casaSegura(destino)) nota += 7;

  const acompanhantes = (casa: number | null) =>
    casa === null ? 0 : jogador.peoes.filter((p, i) => i !== peao && casaDaPista(cor, p) === casa).length;
  // em dupla o peão continua capturável sem bloqueio; com bloqueio, a dupla segura os rivais
  if (estado.regras.bloqueio && acompanhantes(destino) === 1) nota += 12;

  nota += risco(estado, cor, origem, []) * valor(de) * 0.8;
  nota -= risco(estado, cor, destino, capturas) * valor(para);
  // empate: avança o peão mais adiantado
  return nota + para / 1000;
}
