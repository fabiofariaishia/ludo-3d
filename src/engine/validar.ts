/** Confere um estado vindo de fora (save, rede) antes de entregá-lo ao motor. */
import { CORES, type ConfigPartida } from '../shared/config';
import { jogadasLegais, PEOES_POR_JOGADOR } from './motor';
import { BASE, CENTRO } from './tabuleiro';
import type { EstadoJogo } from './tipos';

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const inteiro = (v: unknown, minimo: number, maximo: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= minimo && v <= maximo;

/**
 * Peões no centro que encerram a partida. ÚNICO lugar da meta aqui: na junção com as regras novas,
 * trocar por `peoesParaVencer(config.regras)` do motor.
 */
const metaDePeoes = (_config: ConfigPartida): number => PEOES_POR_JOGADOR;

/** Devolve uma cópia limpa de uma partida em andamento, ou `null` se algo não bate com a config. */
export function validarEstado(config: ConfigPartida, v: unknown): EstadoJogo | null {
  if (!ehObjeto(v) || !ehObjeto(v.regras) || !Array.isArray(v.jogadores)) return null;
  const { regras } = config;
  if ((['modo', 'sairComUm', 'bloqueio', 'bonus'] as const).some((c) => (v.regras as Objeto)[c] !== regras[c])) return null;

  const cores = CORES.filter((cor) => config.participantes.some((p) => p.cor === cor));
  if (v.jogadores.length !== cores.length) return null;
  const jogadores: EstadoJogo['jogadores'] = [];
  for (const [i, cor] of cores.entries()) {
    const j: unknown = v.jogadores[i];
    if (!ehObjeto(j) || j.cor !== cor || !Array.isArray(j.peoes) || j.peoes.length !== PEOES_POR_JOGADOR) return null;
    const peoes: unknown[] = j.peoes;
    if (!peoes.every((p): p is number => inteiro(p, BASE, CENTRO))) return null;
    // quem já alcançou a meta venceu: não há partida para continuar
    if (peoes.filter((p) => p === CENTRO).length >= metaDePeoes(config)) return null;
    jogadores.push({ cor, peoes: [...peoes] });
  }

  const { vez, fase, dado, seisSeguidos, semente, lancamentos, vencedor } = v;
  if (!inteiro(vez, 0, jogadores.length - 1) || vencedor !== null) return null;
  if (!inteiro(seisSeguidos, 0, 2) || !inteiro(semente, 0, 0xffffffff)) return null;
  if (!inteiro(lancamentos, 0, Number.MAX_SAFE_INTEGER)) return null;
  if (fase === 'rolar' ? dado !== null : fase !== 'mover' || !inteiro(dado, 1, 6)) return null;

  const estado: EstadoJogo = {
    regras: { ...regras },
    jogadores,
    vez,
    fase: fase as 'rolar' | 'mover',
    dado: dado as number | null,
    seisSeguidos,
    semente,
    vencedor: null,
    lancamentos,
  };
  return fase === 'mover' && jogadasLegais(estado).length === 0 ? null : estado;
}
