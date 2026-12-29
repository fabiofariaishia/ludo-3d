import { expect, it } from 'vitest';
import { compararPartidas, mostrar, RAROS, type Contagem } from './comparador';

it('classico, parte 2 de 2: motor igual ao oráculo em partidas inteiras', { timeout: 300000 }, async () => {
  const c: Contagem = {};
  const partidas = await compararPartidas('classico', Number(process.env.PARTIDAS ?? 12), c, 1);
  mostrar(`classico 2/2: ${partidas} partidas`, c);
  expect(RAROS.filter((r) => !c[r])).toEqual([]);
});
