import { describe, expect, it } from 'vitest';
import { sortearDado } from '../../src/engine/aleatorio';
import { aplicar, criarPartida, jogadasLegais, peoesParaVencer } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { CORES, REGRAS_PADRAO } from '../../src/shared/config';
import { cenario, rolar } from './apoio';

const BASE4 = [-1, -1, -1, -1];
const mover = (e: EstadoJogo, peao: number) => aplicar(e, { tipo: 'mover', peao });
const peoes = (e: EstadoJogo, i: number) => e.jogadores[i]!.peoes;

describe('dado', () => {
  it('sorteia de 1 a 6, sempre igual para a mesma semente', () => {
    let s = 7;
    const vistos = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const r = sortearDado(s);
      expect(sortearDado(s)).toEqual(r);
      vistos.add(r.valor);
      s = r.semente;
    }
    expect([...vistos].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('início', () => {
  it('clássico começa com todos na base; rápido com 2 na saída', () => {
    const c = criarPartida(['vermelho', 'amarelo'], REGRAS_PADRAO.classico, 1);
    expect(c.jogadores.map((j) => j.peoes)).toEqual([BASE4, BASE4]);
    const r = criarPartida(['vermelho', 'amarelo'], REGRAS_PADRAO.rapido, 1);
    expect(r.jogadores.map((j) => j.peoes)).toEqual([[0, 0, -1, -1], [0, 0, -1, -1]]);
  });

  it('ordena os jogadores pelo assento', () => {
    const e = criarPartida(['azul', 'vermelho', 'amarelo'], REGRAS_PADRAO.classico, 1);
    expect(e.jogadores.map((j) => j.cor)).toEqual(['vermelho', 'amarelo', 'azul']);
  });

  it('o estado sobrevive a JSON e não é alterado pelas ações', () => {
    const e = criarPartida(CORES, REGRAS_PADRAO.classico, 123);
    const copia = JSON.parse(JSON.stringify(e)) as EstadoJogo;
    const a = aplicar(e, { tipo: 'rolar' });
    expect(e).toEqual(copia);
    expect(aplicar(copia, { tipo: 'rolar' })).toEqual(a);
    expect(a.eventos[0]).toMatchObject({ tipo: 'rolou', cor: 'vermelho' });
  });
});

describe('saída da base', () => {
  const inicio = cenario({ peoes: { vermelho: BASE4, amarelo: BASE4 } });

  it('sem 6 não há jogada e a vez passa', () => {
    const r = rolar(inicio, 3);
    expect(r.estado.vez).toBe(1);
    expect(r.estado.fase).toBe('rolar');
    expect(r.eventos.map((e) => e.tipo)).toEqual(['rolou', 'semJogada', 'passouVez']);
  });

  it('com 6 um peão sai para a casa de saída e joga de novo', () => {
    const r = rolar(inicio, 6);
    expect(r.estado.fase).toBe('mover');
    expect(jogadasLegais(r.estado).map((j) => j.para)).toEqual([0, 0, 0, 0]);
    const m = mover(r.estado, 0);
    expect(peoes(m.estado, 0)).toEqual([0, -1, -1, -1]);
    expect(m.estado.vez).toBe(0);
    expect(m.eventos).toContainEqual({ tipo: 'jogaDeNovo', cor: 'vermelho', motivo: 'seis' });
  });

  it('o 1 só tira da base com sairComUm', () => {
    expect(jogadasLegais(rolar(inicio, 1).estado)).toEqual([]);
    const e = cenario({ peoes: { vermelho: BASE4, amarelo: BASE4 }, regras: { sairComUm: true } });
    const m = mover(rolar(e, 1).estado, 2);
    expect(peoes(m.estado, 0)).toEqual([-1, -1, 0, -1]);
    expect(m.estado.vez).toBe(1);
  });
});

describe('seis repetido', () => {
  const e = cenario({ peoes: { vermelho: [3, -1, -1, -1], amarelo: BASE4 } });

  it('conta os seis seguidos e zera quando sai outro número', () => {
    const um = mover(rolar(e, 6).estado, 0).estado;
    expect(um.seisSeguidos).toBe(1);
    const dois = mover(rolar(um, 6).estado, 0).estado;
    expect(dois.seisSeguidos).toBe(2);
    const fim = mover(rolar(dois, 2).estado, 0).estado;
    expect(fim.seisSeguidos).toBe(0);
    expect(fim.vez).toBe(1);
  });

  it('o terceiro 6 perde a vez sem mover', () => {
    const r = rolar({ ...e, seisSeguidos: 2 }, 6);
    expect(r.eventos.map((x) => x.tipo)).toEqual(['rolou', 'terceiroSeis', 'passouVez']);
    expect(r.estado.vez).toBe(1);
    expect(r.estado.seisSeguidos).toBe(0);
    expect(peoes(r.estado, 0)).toEqual([3, -1, -1, -1]);
  });

  it('6 sem jogada legal ainda permite lançar de novo', () => {
    const preso = cenario({ peoes: { vermelho: [54, 56, 56, 56], amarelo: BASE4 } });
    const r = rolar(preso, 6);
    expect(r.estado.vez).toBe(0);
    expect(r.estado.fase).toBe('rolar');
    expect(r.estado.seisSeguidos).toBe(1);
  });
});

describe('captura e casas seguras', () => {
  // amarelo (assento 2) sai na casa 26: progresso p = casa (26 + p) % 52
  it('cair em cima do adversário devolve à base', () => {
    const e = cenario({ peoes: { vermelho: [27, -1, -1, -1], amarelo: [4, -1, -1, -1] } });
    const r = rolar(e, 3);
    expect(jogadasLegais(r.estado)[0]!.capturas).toEqual([{ cor: 'amarelo', peao: 0 }]);
    const m = mover(r.estado, 0);
    expect(peoes(m.estado, 1)).toEqual(BASE4);
    expect(m.eventos).toContainEqual({ tipo: 'capturou', cor: 'vermelho', vitima: 'amarelo', peao: 0, de: 4 });
    expect(m.estado.vez).toBe(1);
  });

  it('passar por cima não captura', () => {
    const e = cenario({ peoes: { vermelho: [27, -1, -1, -1], amarelo: [3, -1, -1, -1] } });
    const m = mover(rolar(e, 5).estado, 0);
    expect(peoes(m.estado, 1)).toEqual([3, -1, -1, -1]);
  });

  it('estrela e casa de saída são seguras', () => {
    // casa 34 (estrela) = progresso 8 do amarelo; casa 26 = saída do amarelo
    for (const [alvoVermelho, alvoAmarelo] of [[34, 8], [26, 0]] as const) {
      const e = cenario({ peoes: { vermelho: [alvoVermelho - 2, -1, -1, -1], amarelo: [alvoAmarelo, -1, -1, -1] } });
      const m = mover(rolar(e, 2).estado, 0);
      expect(peoes(m.estado, 0)[0]).toBe(alvoVermelho);
      expect(peoes(m.estado, 1)[0]).toBe(alvoAmarelo);
    }
  });

  it('sem bloqueio, captura todos os adversários da casa', () => {
    const e = cenario({ peoes: { vermelho: [27, -1, -1, -1], amarelo: [4, 4, -1, -1] } });
    expect(peoes(mover(rolar(e, 3).estado, 0).estado, 1)).toEqual(BASE4);
  });

  it('a reta final de uma cor não encontra a pista', () => {
    const e = cenario({ peoes: { vermelho: [50, -1, -1, -1], amarelo: [25, -1, -1, -1] } });
    const m = mover(rolar(e, 2).estado, 0);
    expect(peoes(m.estado, 0)[0]).toBe(52);
    expect(peoes(m.estado, 1)[0]).toBe(25);
  });
});

describe('chegada e vitória', () => {
  it('o centro exige o número exato', () => {
    const e = cenario({ peoes: { vermelho: [53, -1, -1, -1], amarelo: BASE4 } });
    expect(jogadasLegais(rolar(e, 4).estado)).toEqual([]);
    const m = mover(rolar(e, 3).estado, 0);
    expect(peoes(m.estado, 0)[0]).toBe(56);
    expect(m.eventos).toContainEqual({ tipo: 'chegou', cor: 'vermelho', peao: 0 });
    expect(m.eventos.find((x) => x.tipo === 'moveu')).toMatchObject({ caminho: [54, 55, 56] });
  });

  it('a meta é de 4 peões no clássico e 2 no rápido', () => {
    expect(peoesParaVencer(REGRAS_PADRAO.classico)).toBe(4);
    expect(peoesParaVencer(REGRAS_PADRAO.rapido)).toBe(2);
  });

  it('no rápido, o segundo peão no centro vence e encerra', () => {
    const e = cenario({ peoes: { vermelho: [55, 56, 3, -1], amarelo: BASE4 }, regras: REGRAS_PADRAO.rapido });
    const m = mover(rolar(e, 1).estado, 0);
    expect(m.estado.fase).toBe('fim');
    expect(m.estado.vencedor).toBe('vermelho');
    expect(m.eventos.at(-1)).toEqual({ tipo: 'venceu', cor: 'vermelho' });
  });

  it('levar os 4 peões vence e encerra', () => {
    const e = cenario({ peoes: { vermelho: [55, 56, 56, 56], amarelo: BASE4 } });
    const m = mover(rolar(e, 1).estado, 0);
    expect(m.estado.fase).toBe('fim');
    expect(m.estado.vencedor).toBe('vermelho');
    expect(m.eventos.at(-1)).toEqual({ tipo: 'venceu', cor: 'vermelho' });
    expect(() => aplicar(m.estado, { tipo: 'rolar' })).toThrow();
  });

  it('recusa ação fora de hora ou peão ilegal', () => {
    const e = cenario({ peoes: { vermelho: [3, -1, -1, -1], amarelo: BASE4 } });
    expect(() => mover(e, 0)).toThrow();
    const r = rolar(e, 2).estado;
    expect(() => mover(r, 1)).toThrow();
    expect(() => aplicar(r, { tipo: 'rolar' })).toThrow();
  });
});

describe('bloqueio', () => {
  // amarelo com dois peões na casa 30 (progresso 4)
  const peoesBloqueio = { vermelho: [27, -1, -1, -1], amarelo: [4, 4, -1, -1] };

  it('impede passar e parar na casa bloqueada', () => {
    const e = cenario({ peoes: peoesBloqueio, regras: { bloqueio: true } });
    expect(jogadasLegais(rolar(e, 3).estado)).toEqual([]);
    expect(jogadasLegais(rolar(e, 5).estado)).toEqual([]);
    expect(jogadasLegais(rolar(e, 2).estado)).toHaveLength(1);
  });

  it('não vale para a própria cor', () => {
    const e = cenario({ peoes: { vermelho: [10, 12, 12, -1], amarelo: BASE4 }, regras: { bloqueio: true } });
    expect(jogadasLegais(rolar(e, 4).estado).map((j) => j.peao)).toContain(0);
  });

  it('impede sair da base quando a saída está bloqueada', () => {
    // casa 0 = progresso 26 do amarelo
    const e = cenario({ peoes: { vermelho: BASE4, amarelo: [26, 26, -1, -1] }, regras: { bloqueio: true } });
    expect(jogadasLegais(rolar(e, 6).estado)).toEqual([]);
  });

  it('desligado, dois peões juntos não seguram ninguém', () => {
    const e = cenario({ peoes: peoesBloqueio });
    expect(jogadasLegais(rolar(e, 5).estado)).toHaveLength(1);
  });
});

describe('bônus e modo rápido', () => {
  it('capturar ou chegar dá nova jogada só com bônus', () => {
    const cap = { vermelho: [27, -1, -1, -1], amarelo: [4, -1, -1, -1] };
    const com = mover(rolar(cenario({ peoes: cap, regras: { bonus: true } }), 3).estado, 0);
    expect(com.estado.vez).toBe(0);
    expect(com.eventos).toContainEqual({ tipo: 'jogaDeNovo', cor: 'vermelho', motivo: 'captura' });
    const chega = mover(rolar(cenario({ peoes: { vermelho: [53, 3, -1, -1], amarelo: BASE4 }, regras: { bonus: true } }), 3).estado, 0);
    expect(chega.estado.vez).toBe(0);
    expect(chega.eventos).toContainEqual({ tipo: 'jogaDeNovo', cor: 'vermelho', motivo: 'chegada' });
    expect(mover(rolar(cenario({ peoes: cap }), 3).estado, 0).estado.vez).toBe(1);
  });

  it('no rápido dá para mover logo na primeira jogada', () => {
    const e = criarPartida(['vermelho', 'amarelo'], REGRAS_PADRAO.rapido, 1);
    expect(jogadasLegais(rolar(e, 4).estado).map((j) => j.para)).toEqual([4, 4]);
  });
});
