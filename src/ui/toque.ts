/** O som de toque dos botões das telas de menu. */
import { criarEfeitos } from '../efeitos';
import { efeitosDepoisDoToque } from '../partida/gesto-antes';
import { ajustesSalvos } from './contexto';

export function ligarSomDosBotoes(doc: Document = document): { tocar(): void } {
  const efeitos = criarEfeitos(efeitosDepoisDoToque(navigator, () => new AudioContext()));
  efeitos.definir(ajustesSalvos());
  const tocar = () => {
    // o ajuste pode ter acabado de mudar, neste mesmo clique
    efeitos.definir(ajustesSalvos());
    efeitos.toque();
  };
  // na bolha: o botão já fez o que tinha a fazer
  doc.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button, a.botao')) tocar();
  });
  doc.addEventListener('visibilitychange', () => (doc.hidden ? efeitos.suspender() : efeitos.retomar()));
  return { tocar };
}
