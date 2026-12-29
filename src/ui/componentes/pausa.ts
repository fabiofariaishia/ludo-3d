import '../estilo/base.css';
import './pausa-resultado.css';
import type { Ajustes } from '../armazenamento';
import { desenho, h } from '../dom';
import { ICONES } from '../desenhos';
import { interruptor } from './controles';
import { confirmar } from './dialogo';

export interface OpcoesPausa {
  ajustes: Ajustes;
  aoMudarAjustes: (ajustes: Ajustes) => void;
  aoContinuar: () => void;
  aoReiniciar: () => void;
  aoSair: () => void;
}

/** Camada de pausa. A partida acrescenta o elemento à página e o remove quando quiser. */
export function criarPausa(o: OpcoesPausa): HTMLElement {
  const ajustes = { ...o.ajustes };
  const mudar = (campo: 'som' | 'vibracao') => (ligado: boolean) => {
    ajustes[campo] = ligado;
    o.aoMudarAjustes({ ...ajustes });
  };
  const continuar = h('button', { type: 'button', class: 'botao verde grande', onclick: o.aoContinuar }, desenho(ICONES.jogar), 'Continuar');
  return h(
    'div',
    { class: 'ui camada', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Partida pausada' },
    h(
      'div',
      { class: 'painel cartao-camada' },
      h('h2', {}, 'Pausa'),
      continuar,
      h('div', { class: 'opcoes-pausa' },
        interruptor('Som', '', ajustes.som, mudar('som')),
        interruptor('Vibração', '', ajustes.vibracao, mudar('vibracao')),
      ),
      h('div', { class: 'acoes' },
        h('button', { type: 'button', class: 'botao', onclick: () => confirmar('Reiniciar partida?', 'O andamento atual será perdido.', 'Reiniciar', o.aoReiniciar) }, 'Reiniciar'),
        h('button', { type: 'button', class: 'botao vermelho', onclick: () => confirmar('Sair da partida?', 'O andamento atual será perdido.', 'Sair', o.aoSair) }, 'Sair'),
      ),
    ),
  );
}
