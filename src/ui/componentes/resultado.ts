import '../estilo/base.css';
import './pausa-resultado.css';
import type { Cor } from '../../shared/config';
import { NOME_COR, SIMBOLO_COR } from '../cores';
import { desenho, h } from '../dom';
import { peaoSVG } from '../desenhos';

export interface Colocado {
  cor: Cor;
  nome: string;
  avatar: string;
  /** Texto curto opcional, como "4 peões no centro · 2 capturas". */
  detalhe?: string;
}

export interface OpcoesResultado {
  /** Do primeiro ao último lugar. */
  classificacao: readonly Colocado[];
  aoJogarDeNovo: () => void;
  aoMenu: () => void;
}

export function criarResultado(o: OpcoesResultado): HTMLElement {
  const vencedor = o.classificacao[0];
  const confetes = h('div', { class: 'confetes', 'aria-hidden': 'true' });
  for (let i = 0; i < 36; i += 1) {
    confetes.append(h('i', { style: `--x:${(i * 37) % 100}%;--atraso:${(i % 9) * -0.45}s;--giro:${(i * 47) % 360}deg` }));
  }
  const lista = h('ol', { class: 'classificacao' });
  o.classificacao.forEach((c, i) => {
    lista.append(
      h('li', { class: `lugar cor-${c.cor}` },
        h('span', { class: 'posicao' }, `${i + 1}º`),
        h('span', { class: 'retrato', 'aria-hidden': 'true' }, c.avatar),
        h('span', { class: 'quem' },
          h('b', {}, c.nome),
          h('small', {}, `${SIMBOLO_COR[c.cor]} ${NOME_COR[c.cor]}${c.detalhe ? ` · ${c.detalhe}` : ''}`),
        ),
        desenho(peaoSVG(c.cor), 'desenho peao-lugar'),
      ),
    );
  });
  return h(
    'div',
    { class: 'ui camada resultado', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Resultado da partida' },
    confetes,
    h('div', { class: 'painel cartao-camada' },
      h('div', { class: 'trofeu', 'aria-hidden': 'true' }, '🏆'),
      h('h2', {}, vencedor ? `${vencedor.nome} venceu!` : 'Fim de partida'),
      lista,
      h('div', { class: 'acoes' },
        h('button', { type: 'button', class: 'botao', onclick: o.aoMenu }, 'Menu'),
        h('button', { type: 'button', class: 'botao verde', onclick: o.aoJogarDeNovo }, 'Jogar de novo'),
      ),
    ),
  );
}
