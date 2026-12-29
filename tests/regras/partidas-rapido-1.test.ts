import { expect, it } from 'vitest';
import { compararPartidas, mostrar, RAROS, type Contagem } from './comparador';

it('rapido, parte 1 de 2: motor igual ao oráculo em partidas inteiras', { timeout: 300000 }, async () => {
  const c: Contagem = {};
  const partidas = await compararPartidas('rapido', Number(process.env.PARTIDAS ?? 12), c, 0);
  mostrar(`rapido 1/2: ${partidas} partidas`, c);
  expect(RAROS.filter((r) => !c[r])).toEqual([]);
});
