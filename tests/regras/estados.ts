import { describe, expect, it } from 'vitest';
import { criarPartida } from '../../src/engine/motor';
import { CORES, type Modo } from '../../src/shared/config';
import { gerador, MESAS, mostrar, OPCOES, passo, RAROS, respirar, type Contagem } from './comparador';
import { casaDe, novoO, SEGURAS } from './oraculo';

/** Metade dos estados em cada arquivo, com sementes diferentes, para rodarem ao mesmo tempo. */
export const conferirEstados = (parte: 1 | 2, modo: Modo = 'classico') => describe(`estados sorteados (não só os que surgem jogando), ${modo}, parte ${parte} de 2`, () => {
  const rapido = modo === 'rapido';
  it('um passo do motor é igual ao do oráculo', { timeout: 300000 }, async () => {
    const c: Contagem = {};
    const r = gerador((rapido ? 198 : 98) + parte);
    const total = Number(process.env.ESTADOS ?? 700000) / 2;
    let feitos = 0;
    while (feitos < total) {
      const mesa = MESAS[Math.floor(r() * MESAS.length)]!;
      const regras = OPCOES[Math.floor(r() * 8)]!;
      const o = novoO(mesa, rapido, regras, mesa[Math.floor(r() * mesa.length)]!);
      // metade dos peões perto uns dos outros, para haver encontros
      const foco = Math.floor(r() * 52);
      for (const a of mesa)
        o.pos[a] = o.pos[a]!.map(() => {
          const t = r();
          if (t < 0.15) return -1;
          if (t < 0.25) return 56;
          if (t < 0.4) return 48 + Math.floor(r() * 8);
          if (t < 0.6) return Math.floor(r() * 51);
          const p = (((foco + Math.floor(r() * 7) - 13 * a) % 52) + 52) % 52;
          return p > 50 ? 50 : p;
        });
      // quem já bateu a meta encerrou a partida
      if (mesa.some((a) => o.pos[a]!.filter((p) => p === 56).length >= o.meta)) continue;
      // cores diferentes só dividem casa segura
      const misturada = mesa.some((a) => o.pos[a]!.some((p) => {
        const casa = casaDe(a, p);
        return casa !== null && !SEGURAS.includes(casa) && mesa.some((b) => b !== a && o.pos[b]!.some((q) => casaDe(b, q) === casa));
      }));
      if (misturada) continue;
      o.seis = Math.floor(r() * 3);
      const base = criarPartida(mesa.map((i) => CORES[i]!), { modo, ...regras }, Math.floor(r() * 4294967296));
      const m = { ...base, vez: mesa.indexOf(o.vez), seisSeguidos: o.seis, jogadores: mesa.map((a) => ({ cor: CORES[a]!, peoes: [...o.pos[a]!] })) };
      passo(m, o, (_, l) => l[Math.floor(r() * l.length)]!, c, 'estado sorteado');
      if (++feitos % 20000 === 0) await respirar();
    }
    mostrar(`estados sorteados: ${feitos}`, c);
    expect(RAROS.filter((x) => !c[x])).toEqual([]);
  });
});
