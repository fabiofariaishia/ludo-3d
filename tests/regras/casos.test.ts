import { describe, expect, it } from 'vitest';
import { escolherJogada } from '../../src/bot/bot';
import { sortearDado } from '../../src/engine/aleatorio';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { lerConfig } from '../../src/partida/config';
import { CORES, REGRAS_PADRAO, urlDaPartida, type Cor, type Modo, type Regras } from '../../src/shared/config';
import { montarConfig, regrasDoModo, type Assento } from '../../src/ui/partida-config';
import { MESAS, OPCOES } from './comparador';

const B = [-1, -1, -1, -1];
type Pos = Partial<Record<Cor, number[]>>;
function mesa(pos: Pos, regras: Partial<Regras> = {}, seis = 0): EstadoJogo {
  const cores = Object.keys(pos) as Cor[];
  const e = criarPartida(cores, { ...REGRAS_PADRAO.classico, ...regras }, 1);
  return { ...e, seisSeguidos: seis, jogadores: cores.map((cor) => ({ cor, peoes: [...pos[cor]!] })) };
}
function lancar(e: EstadoJogo, valor: number): EstadoJogo {
  let s = 1;
  while (sortearDado(s).valor !== valor) s++;
  return aplicar({ ...e, semente: s }, { tipo: 'rolar' }).estado;
}
const mover = (e: EstadoJogo, peao: number) => aplicar(e, { tipo: 'mover', peao }).estado;
const podem = (e: EstadoJogo) => jogadasLegais(e).map((j) => j.peao);
const ver = (e: EstadoJogo) => ({ pos: e.jogadores.map((j) => j.peoes), vez: e.vez, seis: e.seisSeguidos });

describe('casos conferidos à mão', () => {
  it('só o 6 tira da base; o 1 apenas com a opção', () => {
    for (let v = 1; v <= 6; v++) {
      expect(podem(lancar(mesa({ vermelho: B, azul: B }), v))).toEqual(v === 6 ? [0, 1, 2, 3] : []);
      expect(podem(lancar(mesa({ vermelho: B, azul: B }, { sairComUm: true }), v))).toEqual(v === 6 || v === 1 ? [0, 1, 2, 3] : []);
    }
    // sair com 1 não dá nova jogada
    expect(mover(lancar(mesa({ vermelho: B, azul: B }, { sairComUm: true }), 1), 0).vez).toBe(1);
  });

  it('três 6 seguidos, com captura no segundo, perdem a vez e o próximo começa do zero', () => {
    let e = mesa({ vermelho: [1, -1, -1, -1], verde: [0, -1, -1, -1] }, { bonus: true });
    e = mover(lancar(e, 6), 0); // casa 7
    expect(ver(e)).toEqual({ pos: [[7, -1, -1, -1], [0, -1, -1, -1]], vez: 0, seis: 1 });
    e = mover(lancar(e, 6), 0); // casa 13: saída do verde, não captura
    expect(ver(e)).toEqual({ pos: [[13, -1, -1, -1], [0, -1, -1, -1]], vez: 0, seis: 2 });
    e = lancar(e, 6);
    expect(ver(e)).toEqual({ pos: [[13, -1, -1, -1], [0, -1, -1, -1]], vez: 1, seis: 0 });
    // captura com o segundo 6 e bônus: uma única nova jogada, e o terceiro 6 ainda derruba a vez
    e = mesa({ vermelho: [10, -1, -1, -1], verde: [3, -1, -1, -1] }, { bonus: true }, 1);
    e = mover(lancar(e, 6), 0);
    expect(ver(e)).toEqual({ pos: [[16, -1, -1, -1], B], vez: 0, seis: 2 });
    expect(ver(lancar(e, 6))).toEqual({ pos: [[16, -1, -1, -1], B], vez: 1, seis: 0 });
    // captura com 3: joga de novo e a sequência recomeça
    e = mover(lancar(mesa({ vermelho: [10, -1, -1, -1], verde: [0, -1, -1, -1] }, { bonus: true }, 2), 4), 0);
    expect(ver(e)).toEqual({ pos: [[14, -1, -1, -1], [0, -1, -1, -1]], vez: 1, seis: 0 });
    e = mover(lancar(mesa({ vermelho: [10, -1, -1, -1], verde: [1, -1, -1, -1] }, { bonus: true }, 2), 4), 0);
    expect(ver(e)).toEqual({ pos: [[14, -1, -1, -1], B], vez: 0, seis: 0 });
  });

  it('6 + captura dá só um lançamento a mais', () => {
    let e = mover(lancar(mesa({ vermelho: [10, -1, -1, -1], verde: [3, -1, -1, -1] }, { bonus: true }), 6), 0);
    expect(e.vez).toBe(0);
    e = mover(lancar(e, 2), 0);
    expect(e.vez).toBe(1);
  });

  it('nas casas seguras ninguém captura; nas outras, sim', () => {
    for (let casa = 1; casa <= 50; casa++) {
      const p = (casa - 26 + 52) % 52;
      if (p > 50) continue; // casa 25: o amarelo entra na reta antes dela
      const e = mover(lancar(mesa({ vermelho: [casa - 1, -1, -1, -1], amarelo: [p, p, -1, -1] }), 1), 0);
      const segura = casa % 13 === 0 || casa % 13 === 8;
      expect([casa, ver(e).pos[1]]).toEqual([casa, segura ? [p, p, -1, -1] : B]);
    }
  });

  it('sair da base sobre adversário na saída convive com ele', () => {
    const e = mover(lancar(mesa({ vermelho: B, amarelo: [26, 26, -1, -1] }), 6), 0);
    expect(ver(e).pos).toEqual([[0, -1, -1, -1], [26, 26, -1, -1]]);
  });

  it('cada cor dá a volta e entra só na própria reta, sem pisar na casa antes da sua saída', () => {
    for (const cor of CORES) {
      const outra = CORES[(CORES.indexOf(cor) + 2) % 4]!;
      const pos = CORES.filter((c) => c === cor || c === outra);
      let e = mesa(Object.fromEntries(pos.map((c) => [c, c === cor ? [0, 56, 56, 56] : B])) as Pos);
      const eu = pos.indexOf(cor);
      const vistos: number[] = [];
      while (e.fase !== 'fim') {
        e = mover(lancar({ ...e, vez: eu, seisSeguidos: 0 }, 1), 0);
        vistos.push(e.jogadores[eu]!.peoes[0]!);
      }
      expect(vistos).toEqual(Array.from({ length: 56 }, (_, i) => i + 1));
    }
  });

  it('chegada exata: de 51 a 55 só serve o número certo', () => {
    for (let p = 50; p <= 55; p++)
      for (let v = 1; v <= 6; v++)
        expect([p, v, podem(lancar(mesa({ vermelho: [p, 56, 56, 56], azul: B }), v)).length]).toEqual([p, v, p + v <= 56 ? 1 : 0]);
  });

  it('bloqueio vale em casa segura e na saída, só contra adversários, e não para peões na reta', () => {
    const r = { bloqueio: true };
    expect(podem(lancar(mesa({ vermelho: [6, -1, -1, -1], amarelo: [34, 34, -1, -1] }, r), 2))).toEqual([]); // estrela 8
    expect(podem(lancar(mesa({ vermelho: [6, -1, -1, -1], amarelo: [34, 34, -1, -1] }, r), 5))).toEqual([]);
    expect(podem(lancar(mesa({ vermelho: B, amarelo: [26, 26, -1, -1] }, r), 6))).toEqual([]);
    // peões de cores diferentes juntos não formam bloqueio
    expect(podem(lancar(mesa({ vermelho: [6, -1, -1, -1], verde: [47, -1, -1, -1], amarelo: [34, -1, -1, -1] }, r), 5))).toEqual([0]);
    // próprio bloqueio: passa, para e forma trio, inclusive na reta
    expect(podem(lancar(mesa({ vermelho: [2, 5, 5, -1], amarelo: B }, r), 3))).toEqual([0, 1, 2]);
    expect(podem(lancar(mesa({ vermelho: [50, 52, 52, -1], amarelo: B }, r), 4))).toEqual([0, 1, 2]);
    // par do amarelo na própria reta não atrapalha ninguém
    expect(podem(lancar(mesa({ vermelho: [24, -1, -1, -1], amarelo: [51, 51, -1, -1] }, r), 5))).toEqual([0]);
  });

  it('no rápido vence quem levar o segundo peão ao centro, com os outros dois onde estiverem', () => {
    const rapido = { modo: 'rapido', bonus: true } as const;
    for (const resto of [[-1, -1], [0, 0], [10, 55]]) {
      const e = mover(lancar(mesa({ vermelho: [55, 56, ...resto], azul: B }, rapido), 1), 0);
      expect([resto, e.fase, e.vencedor, e.dado]).toEqual([resto, 'fim', 'vermelho', null]);
      expect(() => aplicar(e, { tipo: 'rolar' })).toThrow();
    }
    // o primeiro a chegar não vence: com bônus, só joga de novo
    const um = mover(lancar(mesa({ vermelho: [55, 10, -1, -1], azul: B }, rapido), 1), 0);
    expect([um.fase, um.vencedor, um.vez]).toEqual(['rolar', null, 0]);
    // a mesma posição no clássico não encerra
    const classico = mover(lancar(mesa({ vermelho: [55, 56, 10, -1], azul: B }, { bonus: true }), 1), 0);
    expect([classico.fase, classico.vencedor]).toEqual(['rolar', null]);
  });

  it('vitória no clássico só com 4 no centro, e com bônus a partida acaba na hora', () => {
    let e = mover(lancar(mesa({ vermelho: [55, 56, 56, 10], azul: B }, { bonus: true }), 1), 0);
    expect([e.fase, e.vencedor, e.vez]).toEqual(['rolar', null, 0]);
    e = mover(lancar(mesa({ vermelho: [50, 56, 56, 56], azul: B }, { bonus: true }), 6), 0);
    expect([e.fase, e.vencedor]).toEqual(['fim', 'vermelho']);
    expect(() => aplicar(e, { tipo: 'rolar' })).toThrow();
  });

  it('rápido começa com 2 na saída, com qualquer mesa', () => {
    for (const m of MESAS)
      expect(criarPartida(m.map((i) => CORES[i]!), REGRAS_PADRAO.rapido, 1).jogadores.map((j) => j.peoes)).toEqual(m.map(() => [0, 0, -1, -1]));
  });
});

describe('da tela ao motor', () => {
  it('as 16 variantes e as 11 mesas chegam intactas, e a máquina joga com elas', () => {
    const vazio: Assento = { tipo: 'vazio' };
    for (const modo of ['classico', 'rapido'] as Modo[])
      for (const o of OPCOES)
        for (const m of MESAS) {
          const assentos = Object.fromEntries(CORES.map((c, i) => [c, !m.includes(i) ? vazio
            : i === m[0] ? { tipo: 'humano', jogadorId: null } : { tipo: 'maquina', nivel: 'dificil' }])) as Record<Cor, Assento>;
          const montada = montarConfig({ assentos, regras: { ...regrasDoModo(modo), ...o } }, []);
          if (!montada.ok) throw new Error(montada.erros.join());
          const lida = lerConfig(new URL(urlDaPartida(montada.config), 'http://x/').search);
          expect(lida).toEqual({ config: montada.config, recusada: false });
          const e = criarPartida(lida.config.participantes.map((p) => p.cor), lida.config.regras, 1);
          expect(e.regras).toEqual({ modo, ...o });
          expect(e.jogadores.map((j) => j.cor)).toEqual(m.map((i) => CORES[i]));
        }
  });

  it('a máquina respeita o bloqueio nos três níveis', () => {
    // o 5 capturaria o peão 0 do verde se pudesse passar pelo par do amarelo
    const e = lancar(mesa({ vermelho: [27, 40, -1, -1], verde: [19, -1, -1, -1], amarelo: [4, 4, -1, -1] }, { bloqueio: true }), 5);
    expect(podem(e)).toEqual([1]);
    for (const n of ['facil', 'medio', 'dificil'] as const) expect(escolherJogada(e, n)).toBe(1);
  });
});
