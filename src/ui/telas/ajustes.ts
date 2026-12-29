import type { Ajustes } from '../armazenamento';
import { interruptor, segmentos } from '../componentes/controles';
import { ajustesSalvos, guardarAjustes, type Tela } from '../contexto';
import { h } from '../dom';
import { moldura } from './moldura';

export function telaAjustes(): Tela {
  const ajustes = ajustesSalvos();
  const aviso = h('p', { class: 'aviso', role: 'status' });
  const mudar = <K extends keyof Ajustes>(campo: K, valor: Ajustes[K]) => {
    ajustes[campo] = valor;
    aviso.textContent = guardarAjustes(ajustes) ? 'Ajustes salvos neste aparelho.' : 'Não foi possível salvar neste aparelho.';
  };

  return {
    el: moldura('ajustes', 'Ajustes',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel' },
          h('h2', {}, 'Som e toque'),
          interruptor('Som', 'Dado, peões e comemoração.', ajustes.som, (v) => mudar('som', v)),
          interruptor('Vibração', 'Vibra em capturas e na sua vez.', ajustes.vibracao, (v) => {
            mudar('vibracao', v);
            if (v) navigator.vibrate?.(40);
          }),
        ),
        h('section', { class: 'painel' },
          h('h2', {}, 'Animação'),
          h('p', {}, 'Velocidade dos peões e do dado'),
          segmentos<Ajustes['velocidade']>('Velocidade da animação', [['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']], ajustes.velocidade,
            (v) => mudar('velocidade', v)),
          interruptor('Reduzir movimento', 'Menos giros, saltos e confetes.', ajustes.reduzirMovimento, (v) => mudar('reduzirMovimento', v)),
        ),
        aviso,
      ),
    ),
  };
}
