import { h } from '../dom';

/** Opções exclusivas, lado a lado. */
export function segmentos<T extends string>(
  rotulo: string,
  opcoes: ReadonlyArray<readonly [T, string]>,
  atual: T,
  aoEscolher: (valor: T) => void,
): HTMLElement {
  const grupo = h('div', { class: 'segmentos', role: 'radiogroup', 'aria-label': rotulo });
  for (const [valor, texto] of opcoes) {
    grupo.append(
      h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(valor === atual), 'data-valor': valor,
        onclick: () => {
          for (const b of grupo.children) b.setAttribute('aria-checked', String(b.getAttribute('data-valor') === valor));
          aoEscolher(valor);
        },
      }, texto),
    );
  }
  return grupo;
}

/** Liga/desliga com título e explicação. */
export function interruptor(titulo: string, explicacao: string, ligado: boolean, aoMudar: (ligado: boolean) => void): HTMLElement {
  const botao = h(
    'button',
    {
      type: 'button', class: 'interruptor', role: 'switch', 'aria-checked': String(ligado),
      onclick: () => {
        const novo = botao.getAttribute('aria-checked') !== 'true';
        botao.setAttribute('aria-checked', String(novo));
        aoMudar(novo);
      },
    },
    h('span', { class: 'rotulo' }, h('b', {}, titulo), explicacao ? h('small', {}, explicacao) : null),
    h('span', { class: 'chave', 'aria-hidden': 'true' }, h('i'), h('span')),
  );
  return botao;
}
