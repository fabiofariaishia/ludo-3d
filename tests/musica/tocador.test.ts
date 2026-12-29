import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guardarPosicao, retirarPosicao } from '../../src/musica/continuacao';
import { criarMusica, type AjustesDaMusica } from '../../src/musica/tocador';
import { ContextoFalso, type NoFalso } from '../efeitos/apoio';

class ContextoMusical extends ContextoFalso {
  encerrado = false;
  decodeAudioData(dados: ArrayBuffer) { return Promise.resolve({ duration: dados.byteLength } as AudioBuffer); }
  close() { this.encerrado = true; return Promise.resolve(); }
  get musicas() { return this.nos.filter((n) => n.especie === 'fonteDeRuido') as (NoFalso & { loop?: boolean })[]; }
  /** O primeiro ganho criado é o volume geral da música. */
  get volume() { return this.nos.find((n) => n.especie === 'ganho')!.gain; }
}

const LIGADA: AjustesDaMusica = { musica: true, faixa: 'a', volumeMusica: 50 };
const assentar = () => new Promise((r) => setTimeout(r, 0));
const ultimo = (p: { value: number; eventos: { metodo: string; valor: number }[] }) =>
  p.eventos.filter((e) => e.metodo !== 'cancelar').at(-1)?.valor ?? p.value;

function montar(opcoes: { falha?: boolean; tocada?: boolean } = {}) {
  const contexto = new ContextoMusical();
  const criarContexto = vi.fn(() => contexto as unknown as AudioContext);
  // a duração, em segundos, é o tamanho do arquivo falso
  const carregar = vi.fn(async (_arquivo: string) => {
    if (opcoes.falha) throw new Error('arquivo sumiu');
    return new ArrayBuffer(100);
  });
  const alvo = new EventTarget();
  const gesto = { tocada: opcoes.tocada ?? true };
  const musica = criarMusica({ criarContexto, carregar, alvoDeDesbloqueio: alvo, tocada: () => gesto.tocada, faixas: ['a', 'b', 'c'], aleatorio: () => 0 });
  const tocar = () => (alvo.dispatchEvent(new Event('pointerup')), assentar());
  return { contexto, criarContexto, carregar, musica, tocar, gesto, alvo };
}

describe('começo da música', () => {
  it('só começa depois do primeiro toque, em repetição e com entrada suave', async () => {
    const { musica, contexto, criarContexto, carregar, tocar, gesto } = montar({ tocada: false });
    musica.definir(LIGADA);
    await tocar();
    expect(criarContexto).not.toHaveBeenCalled();
    gesto.tocada = true;
    await tocar();
    await tocar();
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(carregar).toHaveBeenCalledWith('musicas/a.ogg');
    expect(contexto.musicas).toHaveLength(1);
    expect(contexto.musicas[0]!.loop).toBe(true);
    const entrada = contexto.musicas[0]!.destinos[0] as NoFalso;
    expect(entrada.gain.eventos.map((e) => e.valor)).toEqual([0, 1]);
    expect(ultimo(contexto.volume)).toBe(0.25);
  });

  it('desligada, não cria áudio nem carrega o arquivo', async () => {
    const { musica, criarContexto, carregar, tocar } = montar();
    musica.definir({ ...LIGADA, musica: false });
    await tocar();
    expect(criarContexto).not.toHaveBeenCalled();
    expect(carregar).not.toHaveBeenCalled();
  });

  it('falha ao carregar fica em silêncio, sem erro nem repetição a cada toque', async () => {
    const { musica, contexto, carregar, tocar } = montar({ falha: true });
    musica.definir(LIGADA);
    await tocar();
    await tocar();
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(contexto.musicas).toHaveLength(0);
  });

  it('sem AudioContext no aparelho não lança', async () => {
    const musica = criarMusica({ criarContexto: () => { throw new Error('sem áudio'); }, carregar: async () => new ArrayBuffer(1) });
    expect(() => {
      musica.definir(LIGADA);
      musica.liberar();
      musica.suspender();
      musica.retomar();
      musica.encerrar();
    }).not.toThrow();
  });
});

describe('controles durante a música', () => {
  async function tocando() {
    const t = montar();
    t.musica.definir(LIGADA);
    await t.tocar();
    return t;
  }

  it('desligar sai suave e religar volta do mesmo ponto', async () => {
    const { musica, contexto, carregar } = await tocando();
    contexto.currentTime = 30;
    musica.definir({ ...LIGADA, musica: false });
    expect(contexto.musicas[0]!.fim).toBeGreaterThan(30);
    expect(contexto.musicas[0]!.fim).toBeLessThanOrEqual(31);
    const inicio = vi.fn();
    contexto.createBufferSource = () => {
      const no = ContextoFalso.prototype.createBufferSource.call(contexto);
      no.start = inicio;
      return no;
    };
    musica.definir(LIGADA);
    await assentar();
    expect(inicio).toHaveBeenCalledWith(expect.any(Number), 30);
    expect(carregar).toHaveBeenCalledTimes(1);
  });

  it('trocar de faixa para a anterior e começa a nova; o volume muda sem recomeçar', async () => {
    const { musica, contexto } = await tocando();
    musica.definir({ ...LIGADA, volumeMusica: 100 });
    expect(contexto.musicas).toHaveLength(1);
    expect(ultimo(contexto.volume)).toBe(1);
    musica.definir({ ...LIGADA, faixa: 'b' });
    await assentar();
    expect(contexto.musicas).toHaveLength(2);
    expect(contexto.musicas[0]!.fim).not.toBeNull();
    expect(contexto.musicas[1]!.fim).toBeNull();
  });

  it('abaixa na vitória e volta depois', async () => {
    const { musica, contexto } = await tocando();
    musica.abaixar(true);
    expect(ultimo(contexto.volume)).toBeLessThan(0.25);
    musica.abaixar(false);
    expect(ultimo(contexto.volume)).toBe(0.25);
  });

  it('minimizar suspende o contexto e voltar retoma, sem recomeçar', async () => {
    const { musica, contexto, tocar } = await tocando();
    musica.suspender();
    expect(contexto.state).toBe('suspended');
    await tocar();
    expect(contexto.state).toBe('suspended');
    musica.retomar();
    expect(contexto.state).toBe('running');
    expect(contexto.musicas).toHaveLength(1);
  });

  it('encerrar para tudo e fecha o contexto', async () => {
    const { musica, contexto } = await tocando();
    musica.encerrar();
    expect(contexto.musicas[0]!.fim).not.toBeNull();
    expect(contexto.encerrado).toBe(true);
  });

  it('informa a posição dentro da faixa', async () => {
    const { musica, contexto } = await tocando();
    contexto.currentTime = 230;
    expect(musica.posicao()?.faixa).toBe('a');
    expect(musica.posicao()?.segundos).toBeCloseTo(30, 1);
  });
});

describe('variar', () => {
  // cada faixa falsa dura 100 s: a seguinte carrega aos 82 s (15 s antes da mistura de 3 s)
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  async function variando() {
    const t = montar();
    t.musica.definir({ ...LIGADA, faixa: 'variar' });
    t.alvo.dispatchEvent(new Event('pointerup'));
    await vi.advanceTimersByTimeAsync(0);
    /** Leva o relógio do áudio até o instante dado e o da página o mesmo tanto. */
    const ate = async (segundos: number) => {
      const passo = segundos - t.contexto.currentTime;
      t.contexto.currentTime = segundos;
      await vi.advanceTimersByTimeAsync(passo * 1000);
    };
    return { ...t, ate };
  }

  it('no começo há uma só faixa carregada', async () => {
    const { contexto, carregar, ate } = await variando();
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(contexto.musicas).toHaveLength(1);
    expect(contexto.musicas[0]!.loop).toBeFalsy();
    await ate(81);
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(contexto.musicas).toHaveLength(1);
  });

  it('perto do fim a seguinte entra com mistura e a fila continua', async () => {
    const { contexto, carregar, ate } = await variando();
    await ate(82);
    expect(carregar).toHaveBeenCalledTimes(2);
    const [primeira, segunda] = contexto.musicas;
    expect(segunda!.inicio).toBe(97);
    expect(ultimo((primeira!.destinos[0] as NoFalso).gain)).toBe(0);
    await ate(100);
    primeira!.onended!();
    await vi.advanceTimersByTimeAsync(0);
    expect(contexto.musicas).toHaveLength(2);
    await ate(179);
    expect(contexto.musicas).toHaveLength(3);
    expect(contexto.musicas[2]!.inicio).toBe(194);
  });

  it('minimizada, não carrega a seguinte; ao voltar, carrega no tempo certo', async () => {
    const { musica, contexto, carregar, ate } = await variando();
    await ate(10);
    musica.suspender();
    // o relógio do áudio fica parado, o da página segue
    await vi.advanceTimersByTimeAsync(600_000);
    expect(carregar).toHaveBeenCalledTimes(1);
    musica.retomar();
    await ate(81);
    expect(carregar).toHaveBeenCalledTimes(1);
    await ate(82);
    expect(carregar).toHaveBeenCalledTimes(2);
    expect(contexto.musicas).toHaveLength(2);
  });

  it('desligar cancela a espera', async () => {
    const { musica, contexto, carregar, ate } = await variando();
    musica.definir({ ...LIGADA, musica: false });
    expect(vi.getTimerCount()).toBe(0);
    await ate(90);
    expect(carregar).toHaveBeenCalledTimes(1);
    expect(contexto.musicas).toHaveLength(1);
  });

  it('desligar cancela também a que estava agendada', async () => {
    const { musica, contexto, ate } = await variando();
    await ate(82);
    musica.definir({ ...LIGADA, musica: false });
    expect(contexto.musicas).toHaveLength(2);
    for (const f of contexto.musicas) expect(f.fim).not.toBeNull();
  });

  /** Escolhe uma faixa fixa, ainda não carregada, cuja carga só termina quando o teste mandar. */
  function trocarPorFixa(t: Awaited<ReturnType<typeof variando>>) {
    const tocando = t.musica.posicao()!.faixa;
    const faixa = ['a', 'b', 'c'].find((f) => f !== tocando)!;
    const carga = {} as { concluir: () => void; falhar: () => void };
    t.carregar.mockImplementationOnce(() => new Promise<ArrayBuffer>((ok, erro) => {
      carga.concluir = () => ok(new ArrayBuffer(100));
      carga.falhar = () => erro(new Error('arquivo sumiu'));
    }));
    t.musica.definir({ ...LIGADA, faixa });
    return carga;
  }

  it('trocar por faixa fixa perto do fim não carrega faixa a mais nem retém a espera', async () => {
    const t = await variando();
    await t.ate(81);
    const carga = trocarPorFixa(t);
    expect(vi.getTimerCount()).toBe(0);
    await t.ate(90);
    expect(t.carregar).toHaveBeenCalledTimes(2);
    carga.concluir();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.contexto.musicas).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a faixa que acaba durante a troca não rearma a espera', async () => {
    const t = await variando();
    await t.ate(82);
    trocarPorFixa(t);
    await t.ate(100);
    t.contexto.musicas[0]!.onended!();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('voltar ao "Variar" antes de a fixa carregar retoma a espera', async () => {
    const t = await variando();
    await t.ate(10);
    trocarPorFixa(t);
    t.musica.definir({ ...LIGADA, faixa: 'variar' });
    await t.ate(82);
    expect(t.contexto.musicas).toHaveLength(2);
    expect(t.contexto.musicas[1]!.inicio).toBe(97);
  });

  it('se a fixa falhar, o "Variar" que segue tocando retoma a espera', async () => {
    const t = await variando();
    await t.ate(10);
    const carga = trocarPorFixa(t);
    carga.falhar();
    await t.ate(82);
    expect(t.contexto.musicas).toHaveLength(2);
    expect(t.contexto.musicas[1]!.inicio).toBe(97);
  });
});

describe('jogar de novo', () => {
  function deposito() {
    const m = new Map<string, string>();
    return () => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
  }

  it('a posição passa de uma página para a outra uma única vez', () => {
    const d = deposito();
    guardarPosicao(d, { faixa: 'paz', segundos: 12.5 });
    expect(retirarPosicao(d)).toEqual({ faixa: 'paz', segundos: 12.5 });
    expect(retirarPosicao(d)).toBeNull();
  });

  it('ignora dado corrompido e depósito bloqueado', () => {
    const d = deposito();
    d().setItem('ludo3d.musica', '{"faixa":3}');
    expect(retirarPosicao(d)).toBeNull();
    const bloqueado = () => { throw new Error('bloqueado'); };
    expect(() => guardarPosicao(bloqueado, { faixa: 'a', segundos: 1 })).not.toThrow();
    expect(retirarPosicao(bloqueado)).toBeNull();
  });

  it('a partida nova continua de onde a música estava, sem esperar toque', async () => {
    const { musica, contexto } = montar({ tocada: false });
    const inicio = vi.fn();
    contexto.createBufferSource = () => {
      const no = ContextoFalso.prototype.createBufferSource.call(contexto);
      no.start = inicio;
      return no;
    };
    musica.continuarDe({ faixa: 'b', segundos: 42 });
    musica.definir({ ...LIGADA, faixa: 'b' });
    musica.liberar(true);
    await assentar();
    expect(inicio).toHaveBeenCalledWith(expect.any(Number), 42);
  });
});
