/**
 * Zoom e deslocamento sobre o enquadramento padrão. Puro.
 * A janela visível começa em (x, y) do enquadramento padrão e tem 1/zoom do tamanho da tela.
 */
export interface Vista {
  zoom: number;
  x: number;
  y: number;
}
export interface Tamanho {
  largura: number;
  altura: number;
}
export interface Ponto {
  x: number;
  y: number;
}

export const ZOOM_MAXIMO = 3;
export const VISTA_PADRAO: Readonly<Vista> = { zoom: 1, x: 0, y: 0 };

/** Tamanho na tela que separa dois peões o bastante para o dedo, em px CSS. */
const SEPARACAO = 56;

const entre = (v: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, v));

/** Zoom de 1 a 3x, e a janela nunca sai do enquadramento padrão. */
export function limitar(v: Vista, t: Tamanho): Vista {
  const zoom = entre(v.zoom, 1, ZOOM_MAXIMO);
  const sobra = 1 - 1 / zoom;
  return { zoom, x: entre(v.x, 0, t.largura * sobra), y: entre(v.y, 0, t.altura * sobra) };
}

/** Aproxima ou afasta mantendo parado o que está em `foco` (px da tela). */
export function ampliar(v: Vista, fator: number, foco: Ponto, t: Tamanho): Vista {
  const zoom = entre(v.zoom * fator, 1, ZOOM_MAXIMO);
  const ajuste = 1 / v.zoom - 1 / zoom;
  return limitar({ zoom, x: v.x + foco.x * ajuste, y: v.y + foco.y * ajuste }, t);
}

/** O conteúdo acompanha os dedos, que andaram (dx, dy) px da tela. */
export function deslocar(v: Vista, dx: number, dy: number, t: Tamanho): Vista {
  return limitar({ zoom: v.zoom, x: v.x - dx / v.zoom, y: v.y - dy / v.zoom }, t);
}

/** Outro tamanho de tela (aparelho girado): mesmo zoom e, se couber, o mesmo centro. */
export function redimensionar(v: Vista, antes: Tamanho, depois: Tamanho): Vista {
  // janela e tela crescem juntas: guardar a fração do canto guarda a do centro
  return limitar(
    { zoom: v.zoom, x: (v.x / antes.largura) * depois.largura, y: (v.y / antes.altura) * depois.altura },
    depois,
  );
}

export function interpolar(a: Vista, b: Vista, k: number): Vista {
  const meio = (i: number, f: number) => i + (f - i) * k;
  return { zoom: meio(a.zoom, b.zoom), x: meio(a.x, b.x), y: meio(a.y, b.y) };
}

/** Vista que centraliza `pontos` (px da tela) e os afasta o bastante para escolher um. */
export function aproximar(v: Vista, pontos: Ponto[], t: Tamanho): Vista {
  let menor = Infinity;
  pontos.forEach((a, i) => pontos.slice(i + 1).forEach((b) => (menor = Math.min(menor, Math.hypot(a.x - b.x, a.y - b.y)))));
  const zoom = entre((v.zoom * SEPARACAO) / menor, Math.max(v.zoom, 2), ZOOM_MAXIMO);
  const centro = {
    x: v.x + pontos.reduce((s, p) => s + p.x, 0) / pontos.length / v.zoom,
    y: v.y + pontos.reduce((s, p) => s + p.y, 0) / pontos.length / v.zoom,
  };
  return limitar({ zoom, x: centro.x - t.largura / (2 * zoom), y: centro.y - t.altura / (2 * zoom) }, t);
}

export function visivel(p: Ponto, t: Tamanho, margem = 0): boolean {
  return p.x >= margem && p.y >= margem && p.x <= t.largura - margem && p.y <= t.altura - margem;
}

export interface Movimento {
  foco: Ponto;
  fator: number;
  dx: number;
  dy: number;
}

/**
 * Um passo da pinça. `pedido` é o zoom que os dedos pedem, sem cortar: cada dedo manda o seu evento,
 * e cortar o vaivém entre eles faria o zoom derivar no teto.
 */
export function pincar(v: Vista, pedido: number, m: Movimento, t: Tamanho): { vista: Vista; pedido: number } {
  const novo = pedido * m.fator;
  const movida = deslocar(v, m.dx, m.dy, t);
  return { vista: ampliar(movida, entre(novo, 1, ZOOM_MAXIMO) / movida.zoom, m.foco, t), pedido: novo };
}
