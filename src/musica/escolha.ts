/** O que os controles de som fazem com os ajustes. Sem tela nem áudio. */
import type { Ajustes } from '../ui/armazenamento';
import { FAIXAS, VARIAR } from './faixas';

export const SEM_MUSICA = 'sem';
export type Canal = 'efeitos' | 'musica';

const IDS = FAIXAS.map((f) => f.id);

/** Mexer no volume de um som desligado liga o som. */
export const comVolume = (a: Ajustes, canal: Canal, volume: number): Ajustes =>
  canal === 'efeitos' ? { ...a, som: true, volumeEfeitos: volume } : { ...a, musica: true, volumeMusica: volume };

export const alternar = (a: Ajustes, canal: Canal): Ajustes =>
  canal === 'efeitos' ? { ...a, som: !a.som } : { ...a, musica: !a.musica };

/** `sem`, `variar` ou o id da faixa. */
export const escolhaAtual = (a: Ajustes): string => (a.musica ? a.faixa : SEM_MUSICA);

/** "Sem música" só desliga: a faixa fica guardada para o botão do tabuleiro. */
export const comEscolha = (a: Ajustes, escolha: string): Ajustes =>
  escolha === SEM_MUSICA ? { ...a, musica: false } : { ...a, musica: true, faixa: escolha };

export function escolhaVizinha(escolha: string, passo: 1 | -1, faixas: readonly string[] = IDS): string {
  const todas = [SEM_MUSICA, VARIAR, ...faixas];
  return todas[(todas.indexOf(escolha) + passo + todas.length) % todas.length]!;
}

export function nomeDaEscolha(escolha: string): string {
  if (escolha === SEM_MUSICA) return 'Sem música';
  if (escolha === VARIAR) return 'Variar';
  return FAIXAS.find((f) => f.id === escolha)?.nome ?? '';
}

/** Devolve a próxima faixa de uma ordem embaralhada; todas tocam antes de qualquer repetição. */
export function criarFila(ids: readonly string[], aleatorio: () => number = Math.random): (anterior?: string) => string {
  let fila: string[] = [];
  return (anterior) => {
    if (!fila.length) {
      fila = [...ids];
      for (let i = fila.length - 1; i > 0; i--) {
        const j = Math.floor(aleatorio() * (i + 1));
        [fila[i], fila[j]] = [fila[j]!, fila[i]!];
      }
    }
    // a que acabou de tocar fica para depois
    if (fila[0] === anterior && fila.length > 1) fila.push(fila.shift()!);
    else if (fila[0] === anterior && ids.length > 1) {
      fila = [];
      return ids.filter((id) => id !== anterior)[0]!;
    }
    return fila.shift()!;
  };
}
