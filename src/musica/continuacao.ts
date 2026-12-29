/** "Jogar de novo" recarrega a página: a faixa e o ponto passam para a seguinte. */
import type { Posicao } from './tocador';

type Deposito = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const CHAVE = 'ludo3d.musica';

/** Recebe uma função porque só acessar o sessionStorage já pode lançar. */
export function guardarPosicao(deposito: () => Deposito, posicao: Posicao | null): void {
  try {
    if (posicao) deposito().setItem(CHAVE, JSON.stringify(posicao));
  } catch {
    // a música só recomeça do início
  }
}

/** Vale uma vez só. */
export function retirarPosicao(deposito: () => Deposito): Posicao | null {
  try {
    const texto = deposito().getItem(CHAVE);
    deposito().removeItem(CHAVE);
    const { faixa, segundos } = JSON.parse(texto ?? 'null') ?? {};
    return typeof faixa === 'string' && Number.isFinite(segundos) && segundos >= 0 ? { faixa, segundos } : null;
  } catch {
    return null;
  }
}
