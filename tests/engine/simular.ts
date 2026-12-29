import { expect, it } from 'vitest';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import { CENTRO } from '../../src/engine/tabuleiro';
import { CORES, type Modo, type Regras } from '../../src/shared/config';

/**
 * Um teste por combinação de regras e quantidade de jogadores, 10 partidas em cada.
 * Cada modo fica num arquivo, para o Vitest rodar os dois ao mesmo tempo.
 */
export function simularModo(modo: Modo): void {
  const variantes: Regras[] = [];
  for (const sairComUm of [false, true])
    for (const bloqueio of [false, true])
      for (const bonus of [false, true]) variantes.push({ modo, sairComUm, bloqueio, bonus });
  const primeira = modo === 'classico' ? 0 : variantes.length;

  for (const [i, regras] of variantes.entries()) {
    const v = primeira + i;
    const nome = `sairComUm=${regras.sairComUm} bloqueio=${regras.bloqueio} bonus=${regras.bonus}`;
    it.each([2, 3, 4])(`${nome}: termina com %i jogadores`, (quantos) => {
      for (let s = 0; s < 10; s++) {
        let e = criarPartida(CORES.slice(0, quantos), regras, 1000 * v + 100 * quantos + s);
        let passos = 0;
        while (e.fase !== 'fim' && passos < 20000) {
          const jogadas = jogadasLegais(e);
          const escolha = jogadas[passos % Math.max(1, jogadas.length)];
          e = aplicar(e, e.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolha!.peao }).estado;
          passos++;
        }
        expect(e.fase).toBe('fim');
        const vencedor = e.jogadores.find((j) => j.cor === e.vencedor)!;
        const meta = modo === 'rapido' ? 2 : 4;
        const noCentro = (peoes: number[]) => peoes.filter((p) => p === CENTRO).length;
        expect(noCentro(vencedor.peoes)).toBe(meta);
        for (const j of e.jogadores) if (j !== vencedor) expect(noCentro(j.peoes)).toBeLessThan(meta);
      }
    });
  }
}
