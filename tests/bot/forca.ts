import { expect, it } from 'vitest';
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida } from '../../src/engine/motor';
import { CORES, REGRAS_PADRAO, type Modo, type Nivel } from '../../src/shared/config';

/** Fração de vitórias do nível `a` contra o `b`, em duplas quando são 4, alternando os assentos. */
async function aproveitamento(modo: Modo, jogadores: 2 | 4, a: Nivel, b: Nivel, partidas: number): Promise<number> {
  const cores = jogadores === 2 ? (['vermelho', 'amarelo'] as const) : CORES;
  let vitorias = 0;
  for (let s = 0; s < partidas; s++) {
    // sem devolver a vez ao Node, o Vitest perde o contato depois de 60 s
    if (s % 50 === 0) await new Promise<void>((ok) => setImmediate(ok));
    const niveis = cores.map((_, i) => ((i + s) % 2 === 0 ? a : b));
    let e = criarPartida(cores, REGRAS_PADRAO[modo], 5000 + s);
    while (e.fase !== 'fim')
      e = aplicar(e, e.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolherJogada(e, niveis[e.vez]!) }).estado;
    if (niveis[e.jogadores.findIndex((j) => j.cor === e.vencedor)] === a) vitorias++;
  }
  return vitorias / partidas;
}

/** Cada mesa fica num arquivo próprio, para o Vitest rodar todas ao mesmo tempo. */
export function conferirForca(modo: Modo, jogadores: 2 | 4, sobreFacil: number, sobreMedio: number): void {
  const nome = `${modo} com ${jogadores} jogadores`;
  it(`${nome}: médio e difícil vencem o fácil`, { timeout: 120000 }, async () => {
    expect(await aproveitamento(modo, jogadores, 'medio', 'facil', 1000)).toBeGreaterThan(sobreFacil);
    expect(await aproveitamento(modo, jogadores, 'dificil', 'facil', 1000)).toBeGreaterThan(sobreFacil);
  });
  it(`${nome}: difícil vence o médio`, { timeout: 120000 }, async () => {
    expect(await aproveitamento(modo, jogadores, 'dificil', 'medio', 4000)).toBeGreaterThan(sobreMedio);
  });
}
