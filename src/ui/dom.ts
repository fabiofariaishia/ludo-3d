type Filho = Node | string | null | undefined | false;
type Atributos = Record<string, string | number | boolean | EventListener | undefined>;

/** Cria um elemento. Textos entram como nós de texto (nunca como HTML). */
export function h<K extends keyof HTMLElementTagNameMap>(
  marca: K,
  atributos: Atributos = {},
  ...filhos: Filho[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(marca);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === false) continue;
    if (typeof valor === 'function') el.addEventListener(nome.replace(/^on/, ''), valor);
    else el.setAttribute(nome, valor === true ? '' : String(valor));
  }
  el.append(...filhos.filter((f): f is Node | string => typeof f === 'string' || f instanceof Node));
  return el;
}

/** Converte um desenho SVG fixo do próprio código. Não passar dados do usuário. */
export function desenho(marcacao: string, classe = 'desenho'): HTMLSpanElement {
  const el = h('span', { class: classe, 'aria-hidden': 'true' });
  el.innerHTML = marcacao;
  return el;
}
