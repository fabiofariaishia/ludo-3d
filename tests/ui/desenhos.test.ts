import { describe, expect, it } from 'vitest';
import { CORES } from '../../src/shared/config';
import { SIMBOLO_COR } from '../../src/ui/cores';
import { tabuleiroSVG } from '../../src/ui/desenhos';

/** As 52 casas [coluna, linha] no sentido horário; a casa 0 é a saída do vermelho (braço esquerdo, em cima). */
const PISTA: ReadonlyArray<readonly [number, number]> = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8], [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7], [0, 6],
];

const textos = [...tabuleiroSVG().matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="(\d+)"[^>]*>([^<]+)<\/text>/g)]
  .map(([, x, y, tamanho, conteudo]) => ({ casa: [Math.floor(Number(x) / 10), Math.floor(Number(y) / 10)], tamanho, conteudo }));

describe('tabuleiro desenhado', () => {
  it('põe cada saída na casa 13 * i, com o símbolo da cor', () => {
    const saidas = textos.filter((t) => t.tamanho === '6').map((t) => [t.conteudo, t.casa]);
    expect(saidas).toEqual(CORES.map((cor, i) => [SIMBOLO_COR[cor], [...PISTA[13 * i]!]]));
  });

  it('põe cada estrela 8 casas depois de uma saída', () => {
    const estrelas = textos.filter((t) => t.conteudo === '★').map((t) => t.casa);
    expect(estrelas).toEqual(CORES.map((_, i) => [...PISTA[13 * i + 8]!]));
  });
});
