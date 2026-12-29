import { describe, expect, it } from 'vitest';
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida, sortearPrimeiro } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { abrirPartida } from '../../src/partida/abertura';
import { REGRAS_PADRAO, urlDaPartida, type ConfigPartida } from '../../src/shared/config';
import { apagarPartida, CHAVE_PARTIDA, lerPartida, salvarPartida, type DepositoPartida } from '../../src/shared/retomada';

function deposito(inicial?: string) {
  const dados = new Map<string, string>(inicial === undefined ? [] : [[CHAVE_PARTIDA, inicial]]);
  const d: DepositoPartida = {
    getItem: (c) => dados.get(c) ?? null,
    setItem: (c, v) => void dados.set(c, v),
    removeItem: (c) => void dados.delete(c),
  };
  return { d, dados };
}

const config: ConfigPartida = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano' },
    { cor: 'amarelo', nome: 'Robô Amarelo', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
  ],
  regras: { ...REGRAS_PADRAO.rapido },
  semente: 7,
};

const nova = () => criarPartida(['vermelho', 'amarelo'], config.regras, 7);
const jogar = (e: EstadoJogo) =>
  aplicar(e, e.fase === 'rolar' ? { tipo: 'rolar' } : { tipo: 'mover', peao: escolherJogada(e, 'medio') }).estado;

/** Primeiro estado da partida que satisfaz a condição. */
function ate(condicao: (e: EstadoJogo) => boolean): EstadoJogo {
  let e = nova();
  while (!condicao(e)) e = jogar(e);
  return e;
}

const gravado = (estado: unknown, extra: object = {}) =>
  JSON.stringify({ versao: 1, salvaEm: 1, config, estado, ...extra });

describe('salvar e ler', () => {
  it('ida e volta no meio da partida dá a mesma sequência até o fim', () => {
    for (const fase of ['rolar', 'mover'] as const) {
      const meio = ate((e) => e.lancamentos > 20 && e.fase === fase);
      const { d } = deposito();
      expect(salvarPartida(config, meio, d)).toBe(true);
      const lida = lerPartida(d)!;
      expect(lida.config).toEqual(config);
      expect(lida.estado).toEqual(meio);
      let a = meio;
      let b = lida.estado;
      for (let i = 0; i < 200 && a.fase !== 'fim'; i++) [a, b] = [jogar(a), jogar(b)];
      expect(b).toEqual(a);
    }
  });

  it('apagar remove a partida', () => {
    const { d, dados } = deposito();
    salvarPartida(config, nova(), d);
    expect(dados.size).toBe(1);
    apagarPartida(d);
    expect(dados.size).toBe(0);
  });

  it('se a gravação falhar, o save velho sai para não repetir jogadas', () => {
    const { d, dados } = deposito();
    salvarPartida(config, nova(), d);
    d.setItem = () => {
      throw new Error('cheio');
    };
    expect(salvarPartida(config, jogar(nova()), d)).toBe(false);
    expect(dados.size).toBe(0);
  });

  it('armazenamento bloqueado não lança erro', () => {
    const bloqueado = () => {
      throw new Error('bloqueado');
    };
    const d: DepositoPartida = { getItem: bloqueado, setItem: bloqueado, removeItem: bloqueado };
    expect(lerPartida(d)).toBeNull();
    expect(salvarPartida(config, nova(), d)).toBe(false);
    expect(() => apagarPartida(d)).not.toThrow();
  });
});

describe('save inválido é descartado sem erro', () => {
  const base = nova();
  const comPeoes = (peoes: unknown[]) => ({ ...base, jogadores: [{ cor: 'vermelho', peoes }, base.jogadores[1]] });
  const casos: [string, string][] = [
    ['não é JSON', '{'],
    ['nulo', 'null'],
    ['outra versão', gravado(base, { versao: 2 })],
    ['config inválida', gravado(base, { config: { participantes: [] } })],
    ['sem estado', gravado(null)],
    ['cores trocadas', gravado({ ...base, jogadores: [...base.jogadores].reverse() })],
    ['regras diferentes', gravado({ ...base, regras: REGRAS_PADRAO.classico })],
    ['três peões', gravado(comPeoes([0, 0, -1]))],
    ['peão fora da pista', gravado(comPeoes([0, 0, -1, 57]))],
    ['peão fracionado', gravado(comPeoes([0, 0, -1, 1.5]))],
    ['vez inexistente', gravado({ ...base, vez: 2 })],
    ['três seis seguidos', gravado({ ...base, seisSeguidos: 3 })],
    ['semente negativa', gravado({ ...base, semente: -1 })],
    ['lançamentos negativos', gravado({ ...base, lancamentos: -1 })],
    ['rolar com dado', gravado({ ...base, dado: 3 })],
    ['mover sem dado', gravado({ ...base, fase: 'mover' })],
    ['mover sem jogada legal', gravado({ ...comPeoes([-1, -1, -1, -1]), fase: 'mover', dado: 3 })],
    ['partida terminada', gravado({ ...base, fase: 'fim', vencedor: 'vermelho' })],
    ['vencedor no meio', gravado({ ...base, vencedor: 'vermelho' })],
    ['todos no centro', gravado(comPeoes([56, 56, 56, 56]))],
  ];

  it('o save de referência é válido', () => {
    expect(lerPartida(deposito(gravado(base)).d)).not.toBeNull();
  });

  it.each(casos)('%s', (_nome, texto) => {
    const { d, dados } = deposito(texto);
    expect(lerPartida(d)).toBeNull();
    expect(dados.size).toBe(0);
  });
});

describe('abrirPartida', () => {
  it('pela config, começa uma partida nova com a semente pedida', () => {
    const a = abrirPartida(urlDaPartida(config).replace('jogo.html', ''), () => 99, deposito().d)!;
    expect(a).toMatchObject({ config, recusada: false, retomada: false });
    expect(a.estado).toEqual(sortearPrimeiro(nova()));
  });

  it('a partida nova sorteia quem começa', () => {
    const vezes = new Set(
      Array.from({ length: 20 }, (_, i) => abrirPartida('', () => i + 1, deposito().d)!.estado.vez),
    );
    expect(vezes.size).toBe(4);
  });

  it('a retomada mantém a vez salva, sem sortear de novo', () => {
    for (const vez of [0, 1]) {
      const { d } = deposito();
      const salvo = { ...nova(), vez };
      salvarPartida(config, salvo, d);
      expect(abrirPartida('?retomar=1', () => 99, d)!.estado).toEqual(salvo);
    }
  });

  it('sem semente na config, sorteia uma', () => {
    const a = abrirPartida('', () => 99, deposito().d)!;
    const cores = a.config.participantes.map((p) => p.cor);
    expect(a.estado).toEqual(sortearPrimeiro(criarPartida(cores, a.config.regras, 99)));
  });

  it('continuar devolve o estado salvo, sem criar outra partida', () => {
    const meio = ate((e) => e.lancamentos > 10);
    const { d } = deposito();
    salvarPartida(config, meio, d);
    const a = abrirPartida('?retomar=1', () => 99, d)!;
    expect(a).toEqual({ config, estado: meio, recusada: false, retomada: true });
  });

  it('continuar sem partida válida devolve nulo', () => {
    expect(abrirPartida('?retomar=1', () => 99, deposito('lixo').d)).toBeNull();
  });
});
