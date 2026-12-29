import '../estilo/base.css';
import { h } from '../dom';

/** Abre um diálogo modal próprio; ele se remove ao fechar (inclusive com Esc ou voltar). */
export function abrirDialogo(titulo: string, ...conteudo: (Node | string)[]): HTMLDialogElement {
  const dialogo = h('dialog', { class: 'ui dialogo', 'aria-label': titulo }, h('h2', {}, titulo), ...conteudo);
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
  return dialogo;
}

export function confirmar(titulo: string, mensagem: string, textoConfirmar: string, aoConfirmar: () => void): void {
  const cancelar = h('button', { type: 'button', class: 'botao' }, 'Cancelar');
  const ok = h('button', { type: 'button', class: 'botao vermelho' }, textoConfirmar);
  const dialogo = abrirDialogo(titulo, h('p', {}, mensagem), h('div', { class: 'acoes' }, cancelar, ok));
  cancelar.addEventListener('click', () => dialogo.close());
  ok.addEventListener('click', () => {
    dialogo.close();
    aoConfirmar();
  });
}
