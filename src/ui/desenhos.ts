import { CORES, type Cor } from '../shared/config';
import { HEX_COR, SIMBOLO_COR } from './cores';

/*
 * Desenhos SVG das peças. No tabuleiro: vermelho em cima à esquerda, verde em cima
 * à direita, amarelo embaixo à direita e azul embaixo à esquerda (sentido horário).
 */
type Casa = readonly [coluna: number, linha: number];

/** Gira a casa 90 graus no sentido horário, `vezes` vezes. */
function girar([c, l]: Casa, vezes: number): Casa {
  return vezes === 0 ? [c, l] : girar([14 - l, c], vezes - 1);
}

const retangulo = (x: number, y: number, l: number, a: number, cor: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="${cor}" ${extra}/>`;
const texto = (x: number, y: number, conteudo: string, tamanho: number, cor: string) =>
  `<text x="${x}" y="${y}" font-size="${tamanho}" fill="${cor}" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${conteudo}</text>`;

export function tabuleiroSVG(): string {
  const partes: string[] = [retangulo(0, 0, 150, 150, '#fff8ec')];
  const casa = ([c, l]: Casa, cor: string) =>
    retangulo(c * 10 + 0.35, l * 10 + 0.35, 9.3, 9.3, cor, 'rx="1.6" stroke="#1d2433" stroke-opacity=".18" stroke-width=".5"');

  for (let c = 0; c < 15; c += 1) {
    for (let l = 0; l < 15; l += 1) {
      const naCruz = (c >= 6 && c <= 8) !== (l >= 6 && l <= 8);
      if (naCruz) partes.push(casa([c, l], '#ffffff'));
    }
  }
  const cantos: Casa[] = [[0, 0], [9, 0], [9, 9], [0, 9]];
  CORES.forEach((cor, i) => {
    const hex = HEX_COR[cor];
    const [c, l] = cantos[i]!;
    partes.push(
      retangulo(c * 10 + 1, l * 10 + 1, 58, 58, hex, 'rx="9"'),
      retangulo(c * 10 + 10, l * 10 + 10, 40, 40, '#fff8ec', 'rx="10"'),
    );
    for (const [dx, dy] of [[21, 21], [39, 21], [21, 39], [39, 39]] as const) {
      partes.push(`<circle cx="${c * 10 + dx}" cy="${l * 10 + dy}" r="6.5" fill="${hex}" opacity=".85"/>`);
    }
    partes.push(texto(c * 10 + 30, l * 10 + 30, SIMBOLO_COR[cor], 9, hex));
    for (let passo = 1; passo <= 5; passo += 1) partes.push(casa(girar([passo, 7], i), hex));
    const saida = girar([1, 6], i);
    partes.push(casa(saida, hex), texto(saida[0] * 10 + 5, saida[1] * 10 + 5, SIMBOLO_COR[cor], 6, '#fff'));
    const estrela = girar([6, 2], i);
    partes.push(texto(estrela[0] * 10 + 5, estrela[1] * 10 + 5.3, '★', 9, '#8a93a6'));
  });
  const triangulos = ['60,60 75,75 60,90', '60,60 90,60 75,75', '90,60 90,90 75,75', '60,90 75,75 90,90'];
  const ordem: Cor[] = ['vermelho', 'verde', 'amarelo', 'azul'];
  triangulos.forEach((pontos, i) => partes.push(`<polygon points="${pontos}" fill="${HEX_COR[ordem[i]!]}" stroke="#fff8ec" stroke-width="1"/>`));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="1024" height="1024">${partes.join('')}</svg>`;
}

/** Peão de plástico, com o símbolo da cor no peito. */
export function peaoSVG(cor: Cor): string {
  return `<svg viewBox="0 0 48 60"><ellipse cx="24" cy="54" rx="18" ry="5" fill="#000" opacity=".22"/>
  <path d="M8 52c0-12 9-17 11-27h10c2 10 11 15 11 27-8 5-24 5-32 0z" fill="${HEX_COR[cor]}" stroke="#1d2433" stroke-opacity=".35" stroke-width="1.5"/>
  <circle cx="24" cy="16" r="12" fill="${HEX_COR[cor]}" stroke="#1d2433" stroke-opacity=".35" stroke-width="1.5"/>
  <ellipse cx="19.5" cy="11" rx="4.5" ry="3" fill="#fff" opacity=".65" transform="rotate(-35 19.5 11)"/>
  <path d="M14 47c1-6 4-10 6-14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45" fill="none"/>
  ${texto(24, 43, SIMBOLO_COR[cor], 11, '#fff')}</svg>`;
}

const PONTOS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[24, 24]],
  3: [[14, 14], [24, 24], [34, 34]],
  5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]],
  6: [[15, 13], [33, 13], [15, 24], [33, 24], [15, 35], [33, 35]],
};

export function dadoSVG(valor: 1 | 3 | 5 | 6): string {
  const pontos = PONTOS[valor]!.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#1d2433"/>`).join('');
  return `<svg viewBox="0 0 48 52"><rect x="3" y="7" width="42" height="42" rx="11" fill="#c9c0ae"/>
  <rect x="3" y="3" width="42" height="42" rx="11" fill="#fff" stroke="#1d2433" stroke-opacity=".25" stroke-width="1.5"/>${pontos}</svg>`;
}

const traco = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export const ICONES = {
  voltar: traco('M15 5l-7 7 7 7'),
  jogar: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1.5 1.5 0 0 0 2.3 1.3l11.5-7.500a1.500 1.5 0 0 0 0-2.600L9.300 3.200A1.500 1.5 0 0 0 7 4.5z"/></svg>',
  jogadores: traco('M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 7M18 15c2.500.700 4 2.700 4 6'),
  ajuda: traco('M9 9a3 3 0 1 1 4.500 2.600c-1 .600-1.500 1.200-1.500 2.400M12 18v.100'),
  ajustes: traco('M4 7h10M19 7h1M4 17h1M10 17h10M16.500 4.500a2.500 2.5 0 1 0 0 5 2.500 2.5 0 0 0 0-5zM7.500 14.500a2.500 2.5 0 1 0 0 5 2.500 2.5 0 0 0 0-5z'),
  editar: traco('M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3'),
  excluir: traco('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5'),
  mais: traco('M12 5v14M5 12h14'),
  menos: traco('M5 12h14'),
  avancar: traco('M9 5l7 7-7 7'),
  parar: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  som: traco('M4 9h3l5-4v14l-5-4H4zM15.5 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12'),
  somDesligado: traco('M4 9h3l5-4v14l-5-4H4zM16 9l6 6M22 9l-6 6'),
  musica: traco('M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'),
  musicaDesligada: traco('M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 3l18 18'),
};
