/** A partida salva no aparelho, para "Continuar partida". */
import type { EstadoJogo } from '../engine/tipos';
import { validarEstado } from '../engine/validar';
import { validarConfig } from '../partida/config';
import type { ConfigPartida } from './config';

export interface PartidaSalva {
  versao: 1;
  salvaEm: number;
  config: ConfigPartida;
  estado: EstadoJogo;
}
export type DepositoPartida = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const CHAVE_PARTIDA = 'ludo3d.partida';

/** Acesso tardio ao localStorage, como em src/ui/contexto.ts. */
export const depositoPadrao: DepositoPartida = {
  getItem: (chave) => window.localStorage.getItem(chave),
  setItem: (chave, valor) => window.localStorage.setItem(chave, valor),
  removeItem: (chave) => window.localStorage.removeItem(chave),
};

/** O save é entrada não confiável: o que não passar na conferência é apagado, sem erro. */
export function lerPartida(d: DepositoPartida = depositoPadrao): PartidaSalva | null {
  try {
    const texto = d.getItem(CHAVE_PARTIDA);
    if (texto === null) return null;
    let v: Partial<PartidaSalva> | null = null;
    try {
      v = JSON.parse(texto) as Partial<PartidaSalva>;
    } catch {
      // JSON quebrado: descartado abaixo
    }
    const config = v?.versao === 1 ? validarConfig(v.config) : null;
    const estado = config && validarEstado(config, v!.estado);
    if (config && estado) return { versao: 1, salvaEm: Number(v!.salvaEm) || 0, config, estado };
    apagarPartida(d);
  } catch {
    // armazenamento bloqueado
  }
  return null;
}

/** `false` quando não deu para gravar; o save anterior sai, para não repetir jogadas na volta. */
export function salvarPartida(config: ConfigPartida, estado: EstadoJogo, d: DepositoPartida = depositoPadrao): boolean {
  const salva: PartidaSalva = { versao: 1, salvaEm: Date.now(), config, estado };
  try {
    d.setItem(CHAVE_PARTIDA, JSON.stringify(salva));
    return true;
  } catch {
    apagarPartida(d);
    return false;
  }
}

export function apagarPartida(d: DepositoPartida = depositoPadrao): void {
  try {
    d.removeItem(CHAVE_PARTIDA);
  } catch {
    // armazenamento bloqueado
  }
}
