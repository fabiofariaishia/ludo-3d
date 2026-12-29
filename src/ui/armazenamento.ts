import { FAIXAS, VARIAR } from '../musica/faixas';
import { normalizarVolume } from '../musica/volume';
import { CORES, type Cor } from '../shared/config';

/** Jogador cadastrado no aparelho. */
export interface Jogador {
  id: string;
  nome: string;
  avatar: string;
  corPreferida: Cor;
}

export interface Ajustes {
  som: boolean;
  vibracao: boolean;
  velocidade: 'lenta' | 'normal' | 'rapida';
  reduzirMovimento: boolean;
  /** `som` liga os efeitos; este, a música de fundo. */
  musica: boolean;
  /** Id de uma faixa ou `variar`. */
  faixa: string;
  /** De 0 a 100. */
  volumeEfeitos: number;
  volumeMusica: number;
}

export type Deposito = Pick<Storage, 'getItem' | 'setItem'>;

export const MAX_JOGADORES = 4;
export const MAX_NOME = 14;
export const CHAVE_JOGADORES = 'ludo3d.jogadores';
export const CHAVE_AJUSTES = 'ludo3d.ajustes';
export const AJUSTES_PADRAO: Readonly<Ajustes> = {
  som: true, vibracao: true, velocidade: 'normal', reduzirMovimento: false,
  musica: true, faixa: FAIXAS[0]!.id, volumeEfeitos: 80, volumeMusica: 40,
};

function lerJson(deposito: Deposito, chave: string): unknown {
  try {
    return JSON.parse(deposito.getItem(chave) ?? 'null');
  } catch {
    return null;
  }
}

function gravarJson(deposito: Deposito, chave: string, valor: unknown): boolean {
  try {
    deposito.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

function comoObjeto(valor: unknown): Record<string, unknown> {
  return typeof valor === 'object' && valor !== null ? (valor as Record<string, unknown>) : {};
}

/** Leitura tolerante: o que estiver corrompido é descartado, sem lançar erro. */
export function lerJogadores(deposito: Deposito): Jogador[] {
  const bruto = lerJson(deposito, CHAVE_JOGADORES);
  if (!Array.isArray(bruto)) return [];
  const lidos = new Map<string, Jogador>();
  for (const item of bruto) {
    const { id, nome, avatar, corPreferida } = comoObjeto(item);
    if (typeof id !== 'string' || typeof nome !== 'string' || typeof avatar !== 'string') continue;
    const cor = CORES.find((c) => c === corPreferida);
    const limpo = nome.trim().slice(0, MAX_NOME).trim();
    if (!cor || !limpo || !id || lidos.has(id)) continue;
    lidos.set(id, { id, nome: limpo, avatar, corPreferida: cor });
  }
  return [...lidos.values()].slice(0, MAX_JOGADORES);
}

export function salvarJogadores(deposito: Deposito, jogadores: readonly Jogador[]): boolean {
  return gravarJson(deposito, CHAVE_JOGADORES, jogadores.slice(0, MAX_JOGADORES));
}

export function lerAjustes(deposito: Deposito, prefereReduzir = false): Ajustes {
  const bruto = comoObjeto(lerJson(deposito, CHAVE_AJUSTES));
  const logico = (valor: unknown, padrao: boolean) => (typeof valor === 'boolean' ? valor : padrao);
  return {
    som: logico(bruto.som, AJUSTES_PADRAO.som),
    vibracao: logico(bruto.vibracao, AJUSTES_PADRAO.vibracao),
    velocidade: (['lenta', 'normal', 'rapida'] as const).find((v) => v === bruto.velocidade) ?? AJUSTES_PADRAO.velocidade,
    reduzirMovimento: logico(bruto.reduzirMovimento, prefereReduzir),
    musica: logico(bruto.musica, AJUSTES_PADRAO.musica),
    faixa: [VARIAR, ...FAIXAS.map((f) => f.id)].find((id) => id === bruto.faixa) ?? AJUSTES_PADRAO.faixa,
    volumeEfeitos: normalizarVolume(bruto.volumeEfeitos, AJUSTES_PADRAO.volumeEfeitos),
    volumeMusica: normalizarVolume(bruto.volumeMusica, AJUSTES_PADRAO.volumeMusica),
  };
}

export function salvarAjustes(deposito: Deposito, ajustes: Ajustes): boolean {
  return gravarJson(deposito, CHAVE_AJUSTES, ajustes);
}
