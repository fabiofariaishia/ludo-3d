import type { Ajustes } from '../ui/armazenamento';
import { aplicarMovimento } from '../ui/contexto';

/** Leva os ajustes salvos a tudo o que a partida usa, inclusive o `data-reduzir` da página. */
export function aplicarAjustes(
  ajustes: Ajustes,
  { cena, efeitos }: { cena: { definirRitmo(a: Ajustes): void }; efeitos: { definir(a: Ajustes): void } },
): void {
  aplicarMovimento(ajustes);
  efeitos.definir(ajustes);
  cena.definirRitmo(ajustes);
}
