import { lerAjustes, lerJogadores, salvarAjustes, salvarJogadores, type Ajustes, type Deposito, type Jogador } from './armazenamento';
import { lerMontagem, salvarMontagem } from './montagem-salva';
import type { Rascunho } from './partida-config';

/** localStorage pode estar bloqueado; nesse caso o app segue sem salvar. */
const deposito: Deposito = {
  getItem: (chave) => window.localStorage.getItem(chave),
  setItem: (chave, valor) => window.localStorage.setItem(chave, valor),
};

const sistemaReduz = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const montagemSalva = (jogadores: readonly Jogador[]) => lerMontagem(deposito, jogadores);
export const guardarMontagem = (rascunho: Rascunho): boolean => salvarMontagem(deposito, rascunho);
export const jogadoresSalvos = (): Jogador[] => lerJogadores(deposito);
export const guardarJogadores = (lista: readonly Jogador[]): boolean => salvarJogadores(deposito, lista);
export const ajustesSalvos = (): Ajustes => lerAjustes(deposito, sistemaReduz());

export function guardarAjustes(ajustes: Ajustes): boolean {
  const ok = salvarAjustes(deposito, ajustes);
  aplicarMovimento(ajustes);
  return ok;
}

export function aplicarMovimento(ajustes: Ajustes = ajustesSalvos()): void {
  document.documentElement.dataset.reduzir = ajustes.reduzirMovimento ? 'sim' : 'nao';
}

/** O que cada tela devolve para o roteador. */
export interface Tela {
  el: HTMLElement;
  destruir?: () => void;
}
