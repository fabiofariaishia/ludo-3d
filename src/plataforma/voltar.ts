/** Botão voltar do Android (Esc no navegador). */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

interface Opcoes {
  dialogoAberto: () => { close(): void } | null;
  /** Quando ninguém atende: o app vai para segundo plano, sem encerrar. */
  minimizar: () => void;
}

/** Fila do voltar: o diálogo aberto fecha primeiro; depois atende o último registrado. */
export function criarVoltar({ dialogoAberto, minimizar }: Opcoes) {
  const fila: { tratar: () => void }[] = [];
  return {
    voltar(): void {
      const dialogo = dialogoAberto();
      if (dialogo) return dialogo.close();
      const ultimo = fila.at(-1);
      if (ultimo) ultimo.tratar();
      else minimizar();
    },
    /** Devolve a função que tira `tratar` da fila. */
    aoVoltar(tratar: () => void): () => void {
      const item = { tratar };
      fila.push(item);
      return () => {
        const i = fila.indexOf(item);
        if (i >= 0) fila.splice(i, 1);
      };
    },
  };
}

/** Liga a fila ao aparelho. Chamar uma vez por página: o Capacitor remove os ouvintes na troca de página. */
export function ligarVoltar(): (tratar: () => void) => () => void {
  const nativo = Capacitor.isNativePlatform();
  const dialogoAberto = () => document.querySelector<HTMLDialogElement>('dialog[open]');
  const { voltar, aoVoltar } = criarVoltar({
    dialogoAberto,
    minimizar: () => {
      if (nativo) void App.minimizeApp();
    },
  });
  if (nativo) void App.addListener('backButton', voltar);
  else
    window.addEventListener('keydown', (e) => {
      // com diálogo aberto, o próprio navegador já o fecha no Esc
      if (e.key === 'Escape' && !dialogoAberto()) voltar();
    });
  return aoVoltar;
}
