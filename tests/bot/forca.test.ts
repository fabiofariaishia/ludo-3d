import { describe, expect, it } from 'vitest';
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida } from '../../src/engine/motor';
import { CORES, REGRAS_PADRAO, type Modo, type Nivel } from '../../src/shared/config';

/** Fração de vitórias do nível `a` contra o `b`, em duplas quando são 4, alternando os assentos. */
function aproveitamento(modo: Modo, jogadores: 2 | 4, a: Nivel, b: Nivel, partidas: number): number {
  const cores = jogadores === 2 ? (['vermelho', 'amarelo'] as const) : CORES;
  let vitorias = 0;
  for (let s = 0; s < partidas; s++) {
    const niveis = cores.map((_, i) => ((i + s) % 2 === 0 ? a : b));
    let e = criarPartida(cores, REGRAS_PADRAO[modo], 5000 + s);
    while (e.fase !== 'fim')
      e = aplicar(e, e.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolherJogada(e, niveis[e.vez]!) }).estado;
    if (niveis[e.jogadores.findIndex((j) => j.cor === e.vencedor)] === a) vitorias++;
  }
  return vitorias / partidas;
}

describe('força dos níveis por modo e mesa', () => {
  it.each([
    ['classico', 2, 0.8, 0.53],
    ['classico', 4, 0.8, 0.5],
    ['rapido', 2, 0.9, 0.53],
    ['rapido', 4, 0.9, 0.56],
  ] as const)('%s com %i jogadores: difícil > médio > fácil', { timeout: 120000 }, (modo, jogadores, sobreFacil, sobreMedio) => {
    expect(aproveitamento(modo, jogadores, 'medio', 'facil', 1000)).toBeGreaterThan(sobreFacil);
    expect(aproveitamento(modo, jogadores, 'dificil', 'facil', 1000)).toBeGreaterThan(sobreFacil);
    expect(aproveitamento(modo, jogadores, 'dificil', 'medio', 4000)).toBeGreaterThan(sobreMedio);
  });
});
