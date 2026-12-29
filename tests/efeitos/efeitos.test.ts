import { describe, expect, it, vi } from 'vitest';
import { criarEfeitos, MAX_VOZES } from '../../src/efeitos';
import { receita } from '../../src/efeitos/receitas';
import type { Evento } from '../../src/engine/tipos';
import { ContextoFalso } from './apoio';

function montar(estado = 'running') {
  const contexto = new ContextoFalso();
  contexto.state = estado;
  const criarContexto = vi.fn(() => contexto as unknown as AudioContext);
  const vibrar = vi.fn();
  const alvo = new EventTarget();
  const efeitos = criarEfeitos({ criarContexto, vibrar, alvoDeDesbloqueio: alvo });
  return { contexto, criarContexto, vibrar, alvo, efeitos };
}

const HUMANO = { humano: true };
const MAQUINA = { humano: false };
const rolou: Evento = { tipo: 'rolou', cor: 'vermelho', valor: 3 };
const capturou: Evento = { tipo: 'capturou', cor: 'vermelho', vitima: 'verde', peao: 0, de: 3 };
const venceu: Evento = { tipo: 'venceu', cor: 'vermelho' };
const moveu = (de: number, para: number): Evento => ({ tipo: 'moveu', cor: 'vermelho', peao: 0, de, para, caminho: [para] });

/** Primeira frequência de cada oscilador tocado. */
const frequencias = (c: ContextoFalso) =>
  c.nos.filter((n) => n.especie === 'oscilador').map((n) => n.frequency.eventos[0]!.valor);
const tons = (nome: Parameters<typeof receita>[0], p?: number) =>
  receita(nome, p).filter((c) => c.tipo === 'tom').map((c) => c.freq);

describe('contexto de áudio', () => {
  it('só é criado quando um som é pedido, e uma única vez', () => {
    const { criarContexto, efeitos, contexto } = montar();
    expect(criarContexto).not.toHaveBeenCalled();
    efeitos.toque();
    efeitos.passo();
    expect(criarContexto).toHaveBeenCalledTimes(1);
    expect(contexto.nos.filter((n) => n.especie === 'limitador')).toHaveLength(1);
    expect(contexto.fontes.length).toBeGreaterThan(0);
  });

  it('o primeiro toque na tela libera o áudio', () => {
    const { criarContexto, alvo, contexto } = montar('suspended');
    alvo.dispatchEvent(new Event('pointerdown'));
    expect(criarContexto).toHaveBeenCalledTimes(1);
    expect(contexto.retomadas).toBe(1);
  });

  it('antes da liberação não acumula sons para tocar todos juntos', () => {
    const { efeitos, contexto } = montar('suspended');
    contexto.resume = () => Promise.resolve();
    efeitos.evento(venceu, MAQUINA);
    expect(contexto.fontes).toHaveLength(0);
  });

  it('com o som desligado não cria contexto nem nó, mas ainda vibra', () => {
    const { efeitos, contexto, criarContexto, vibrar, alvo } = montar();
    efeitos.definir({ som: false, vibracao: true });
    alvo.dispatchEvent(new Event('pointerdown'));
    efeitos.toque();
    efeitos.passo();
    efeitos.suaVez();
    for (const e of [rolou, moveu(-1, 0), capturou, venceu]) efeitos.evento(e, HUMANO);
    efeitos.retomar();
    expect(criarContexto).not.toHaveBeenCalled();
    expect(contexto.nos).toHaveLength(0);
    expect(vibrar).toHaveBeenCalled();
  });

  it('desligar o som para o que está tocando', () => {
    const { efeitos, contexto } = montar();
    efeitos.evento(venceu, MAQUINA);
    contexto.currentTime = 0.1;
    efeitos.definir({ som: false, vibracao: true });
    for (const f of contexto.fontes) expect(f.fim).toBeLessThanOrEqual(0.15);
  });
});

describe('vozes e nós', () => {
  it('solta todos os nós do som quando ele termina', () => {
    const { efeitos, contexto } = montar();
    efeitos.evento(rolou, MAQUINA);
    contexto.terminar();
    const soltaveis = contexto.nos.filter((n) => n.especie !== 'limitador');
    const presos = soltaveis.filter((n) => !n.solto);
    // sobram só o ganho mestre e o teto depois do limitador
    expect(presos.map((n) => n.especie)).toEqual(['ganho', 'ganho']);
  });

  it('limita as vozes simultâneas parando a mais antiga', () => {
    const { efeitos, contexto } = montar();
    for (let i = 0; i < MAX_VOZES; i++) efeitos.evento(venceu, MAQUINA);
    const primeira = contexto.fontes[0]!;
    const fimOriginal = primeira.fim!;
    contexto.currentTime = 0.05;
    efeitos.evento(venceu, MAQUINA);
    expect(primeira.fim).toBeLessThan(fimOriginal);
    expect(primeira.fim).toBeLessThanOrEqual(0.1);
  });

  it('envelope começa e termina em zero, sem estalo', () => {
    const { efeitos, contexto } = montar();
    efeitos.toque();
    const envelopes = contexto.nos.filter((n) => n.especie === 'ganho' && n.gain.eventos.length > 0);
    expect(envelopes.length).toBeGreaterThan(0);
    for (const n of envelopes) {
      expect(n.gain.eventos[0]!.valor).toBe(0);
      expect(n.gain.eventos.at(-1)!.valor).toBe(0);
    }
  });
});

describe('o que cada evento toca', () => {
  it.each([
    ['saída da base', moveu(-1, 0), 'saida'],
    ['chegada em casa segura', moveu(5, 8), 'casaSegura'],
    ['captura', capturou, 'captura'],
    ['chegada ao centro', { tipo: 'chegou', cor: 'vermelho', peao: 0 }, 'chegada'],
    ['terceiro 6', { tipo: 'terceiroSeis', cor: 'vermelho' }, 'terceiroSeis'],
    ['vitória', venceu, 'vitoria'],
  ] as const)('%s', (_rotulo, evento, som) => {
    const { efeitos, contexto } = montar();
    efeitos.evento(evento as Evento, MAQUINA);
    expect(frequencias(contexto)).toEqual(tons(som));
  });

  it('o dado usa a duração recebida', () => {
    const { efeitos, contexto } = montar();
    efeitos.evento(rolou, { humano: true, duracaoMs: 1275 });
    const inicios = contexto.nos.filter((n) => n.especie === 'oscilador').map((n) => n.inicio!);
    expect(inicios[0]).toBeCloseTo(0.51, 2);
  });

  it.each([
    moveu(3, 6),
    { tipo: 'semJogada', cor: 'vermelho' },
    { tipo: 'passouVez', cor: 'vermelho' },
    { tipo: 'jogaDeNovo', cor: 'vermelho', motivo: 'seis' },
  ] as Evento[])('evento sem som próprio: %o', (evento) => {
    const { efeitos, criarContexto, vibrar } = montar();
    efeitos.evento(evento, HUMANO);
    expect(criarContexto).not.toHaveBeenCalled();
    expect(vibrar).not.toHaveBeenCalled();
  });

  it('o passo sobe a cada casa e recomeça no lançamento seguinte', () => {
    const { efeitos, contexto } = montar();
    efeitos.passo();
    efeitos.passo();
    efeitos.evento(rolou, MAQUINA);
    const antes = frequencias(contexto).length;
    efeitos.passo();
    const f = frequencias(contexto);
    expect(f[1]).toBeGreaterThan(f[0]!);
    expect(f[antes]).toBe(f[0]);
  });

  it('sua vez toca e vibra leve', () => {
    const { efeitos, contexto, vibrar } = montar();
    efeitos.suaVez();
    expect(frequencias(contexto)).toEqual(tons('suaVez'));
    expect(vibrar).toHaveBeenCalledWith('leve');
  });
});

describe('vibração', () => {
  it('captura vibra média e vitória vibra forte', () => {
    const { efeitos, vibrar } = montar();
    efeitos.evento(capturou, HUMANO);
    efeitos.evento(venceu, HUMANO);
    expect(vibrar.mock.calls).toEqual([['media'], ['forte']]);
  });

  it('a máquina não vibra o aparelho', () => {
    const { efeitos, vibrar } = montar();
    efeitos.evento(capturou, MAQUINA);
    efeitos.evento(venceu, MAQUINA);
    expect(vibrar).not.toHaveBeenCalled();
  });

  it('respeita o ajuste desligado', () => {
    const { efeitos, vibrar } = montar();
    efeitos.definir({ som: true, vibracao: false });
    efeitos.evento(venceu, HUMANO);
    efeitos.suaVez();
    expect(vibrar).not.toHaveBeenCalled();
  });

  it('o padrão usa navigator.vibrate e tolera falha', () => {
    const vibrate = vi.fn(() => { throw new Error('bloqueado'); });
    vi.stubGlobal('navigator', { vibrate });
    const efeitos = criarEfeitos({ criarContexto: () => new ContextoFalso() as unknown as AudioContext });
    expect(() => efeitos.evento(capturou, HUMANO)).not.toThrow();
    expect(vibrate).toHaveBeenCalledTimes(1);
    vi.stubGlobal('navigator', {});
    expect(() => efeitos.evento(capturou, HUMANO)).not.toThrow();
    vi.unstubAllGlobals();
  });
});

describe('segundo plano', () => {
  it('suspender para os sons, suspende o contexto e ignora pedidos', () => {
    const { efeitos, contexto, vibrar, alvo } = montar();
    efeitos.evento(venceu, MAQUINA);
    const antes = contexto.nos.length;
    efeitos.suspender();
    expect(contexto.suspensoes).toBe(1);
    for (const f of contexto.fontes) expect(f.fim).toBeLessThanOrEqual(0.05);
    efeitos.evento(venceu, HUMANO);
    efeitos.toque();
    alvo.dispatchEvent(new Event('pointerdown'));
    expect(contexto.nos).toHaveLength(antes);
    expect(contexto.retomadas).toBe(0);
    expect(vibrar).not.toHaveBeenCalled();
    efeitos.retomar();
    expect(contexto.retomadas).toBe(1);
    efeitos.toque();
    expect(contexto.nos.length).toBeGreaterThan(antes);
  });
});

describe('falhas nunca interrompem a partida', () => {
  it('sem AudioContext no aparelho', () => {
    const vibrar = vi.fn(() => Promise.reject(new Error('sem motor')));
    const efeitos = criarEfeitos({ criarContexto: () => { throw new Error('sem áudio'); }, vibrar });
    expect(() => {
      efeitos.toque();
      efeitos.passo();
      efeitos.evento(venceu, HUMANO);
      efeitos.suspender();
      efeitos.retomar();
    }).not.toThrow();
  });

  it('nó que falha no meio do som não deixa nós presos', () => {
    const { efeitos, contexto } = montar();
    efeitos.toque();
    contexto.terminar();
    const antes = contexto.nos.length;
    contexto.createBiquadFilter = () => { throw new Error('falhou'); };
    // captura e dado começam a montar os nós e só então precisam do filtro
    expect(() => efeitos.evento(capturou, MAQUINA)).not.toThrow();
    expect(() => efeitos.evento(rolou, MAQUINA)).not.toThrow();
    expect(contexto.nos.slice(antes).filter((n) => !n.solto)).toEqual([]);
  });
});

describe('volume dos efeitos', () => {
  const mestre = (c: ContextoFalso) => c.nos.find((n) => n.especie === 'ganho')!.gain;

  it('usa o volume escolhido ao criar a saída e ajusta sem recriar', () => {
    const { efeitos, contexto, criarContexto } = montar();
    efeitos.definir({ som: true, vibracao: true, volumeEfeitos: 40 });
    efeitos.toque();
    expect(mestre(contexto).value).toBeCloseTo(0.2);
    efeitos.definir({ som: true, vibracao: true, volumeEfeitos: 100 });
    expect(mestre(contexto).eventos.at(-1)!.valor).toBeCloseTo(1.25);
    expect(criarContexto).toHaveBeenCalledTimes(1);
  });

  it('sem volume informado, o som fica como antes', () => {
    const { efeitos, contexto } = montar();
    efeitos.toque();
    expect(mestre(contexto).value).toBeCloseTo(0.8);
  });
});
