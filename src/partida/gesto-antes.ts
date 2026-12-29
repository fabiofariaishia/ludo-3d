import type { Impacto, OpcoesEfeitos } from '../efeitos/tipos';

/** Os mesmos tempos do padrão de src/efeitos. */
const PADROES: Record<Impacto, number | number[]> = { leve: 20, media: 45, forte: [60, 40, 90] };

/** O navegador recusa (e reclama de) áudio e vibração antes do primeiro toque na página. */
export function efeitosDepoisDoToque(
  nav: { userActivation?: { hasBeenActive: boolean }; vibrate?: (p: number | number[]) => boolean },
  criarContexto: () => AudioContext,
): OpcoesEfeitos {
  const tocada = () => nav.userActivation?.hasBeenActive ?? true;
  return {
    criarContexto: () => {
      // os efeitos engolem o erro e tentam de novo no próximo som
      if (!tocada()) throw new Error('áudio ainda bloqueado');
      return criarContexto();
    },
    vibrar: (impacto) => {
      if (tocada()) nav.vibrate?.(PADROES[impacto]);
    },
  };
}
