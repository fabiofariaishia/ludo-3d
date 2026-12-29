import { describe, expect, it } from 'vitest';
import { criarPartida } from '../../src/engine/motor';
import type { EstadoJogo, Jogada } from '../../src/engine/tipos';
import { Partida } from '../../src/partida/partida';
import { REGRAS_PADRAO, type Participante } from '../../src/shared/config';
import { encenarJogada } from '../../src/scene/roteiro';

const participantes: Participante[] = [
  { cor: 'vermelho', nome: 'Marina', avatar: '', tipo: 'humano' },
  { cor: 'amarelo', nome: 'Robô', avatar: '', tipo: 'maquina', nivel: 'medio' },
];

/** Joga uma partida inteira com cena, HUD e efeitos falsos, registrando a ordem das chamadas. */
async function partidaInteira(semente: number, quem = participantes, ambiguas = 0, estreia = false) {
  const log: string[] = [];
  const salvos: EstadoJogo[] = [];
  let partida: Partida;
  const cena = {
    duracaoDoDado: 850,
    levarDado: async () => {},
    rolarDado: async (v: number) => void log.push(`cena rola ${v}`),
    animarJogada: async (eventos: Parameters<typeof encenarJogada>[0], _e: EstadoJogo, aviso: Parameters<typeof encenarJogada>[2]) => {
      log.push('cena anima');
      await encenarJogada(eventos, { caminhar: async (m, pousou) => m.caminho.forEach(pousou), capturar: async () => {}, chegar: () => {} }, aviso);
    },
    comemorar: async () => void log.push('cena comemora'),
    esperar: async () => {},
    destacar: (_c: unknown, jogadas: Jogada[]) => {
      escolhida = jogadas[0]!;
      queueMicrotask(() => partida.tocar(0, 0));
    },
    apagarDestaques: () => {},
    vistaPadrao: async () => void log.push('vista padrão'),
    escolherNoPonto: () => {
      if (ambiguas-- <= 0) return { jogada: escolhida };
      queueMicrotask(() => log.push(`toque devolveu ${partida.tocar(0, 0)}`));
      return { ambiguo: [escolhida, escolhida] };
    },
    aproximar: () => void log.push('aproxima'),
    tocouNoDado: () => true,
  };
  let escolhida: Jogada;
  const hud = {
    botaoDado: { disabled: true },
    atualizar: () => {},
    dado: () => {},
    mensagem: (texto: string) => {
      log.push(`msg ${texto}`);
      if (texto.includes('toque no dado')) queueMicrotask(() => partida.lancar());
    },
  };
  const efeitos = {
    evento: (e: { tipo: string; cor: string }, c: { humano: boolean; duracaoMs?: number }) =>
      log.push(`som ${e.tipo} ${c.humano ? 'humano' : 'maquina'}${c.duracaoMs ? ` ${c.duracaoMs}` : ''}`),
    passo: () => log.push('passo'),
    toque: () => log.push('toque'),
    suaVez: () => log.push('sua vez'),
  };
  const estado = criarPartida(['vermelho', 'amarelo'], REGRAS_PADRAO.rapido, semente);
  let vencedor = '';
  partida = new Partida(
    estado,
    quem,
    cena as never,
    hud as never,
    efeitos as never,
    (e) => {
      salvos.push(e);
      log.push('salvar');
    },
    (p) => (vencedor = p.cor),
    estreia,
  );
  await partida.jogar();
  return { log, salvos, vencedor };
}

describe('Partida: sons, salvamento e ordem', () => {
  it('salva cada ação antes de animar, até o fim', async () => {
    const { log, salvos, vencedor } = await partidaInteira(3);
    expect(vencedor).not.toBe('');
    expect(salvos.at(-1)!.fase).toBe('fim');
    const marcos = log.filter((l) => l === 'salvar' || l === 'cena anima' || l.startsWith('cena rola'));
    expect(marcos.length).toBeGreaterThan(20);
    marcos.forEach((m, i) => {
      if (m !== 'salvar') expect(marcos[i - 1]).toBe('salvar');
    });
  });

  it('o som do dado sai antes da rolagem, com a duração da animação', async () => {
    const { log } = await partidaInteira(3);
    const rolagens = log.flatMap((l, i) => (l.startsWith('cena rola') ? [i] : []));
    expect(rolagens.length).toBeGreaterThan(0);
    for (const i of rolagens) expect(log[i - 1]).toMatch(/^som rolou (humano|maquina) 850$/);
  });

  it('avisa "sua vez" só quando a vez passa para uma pessoa', async () => {
    const { log, salvos } = await partidaInteira(3);
    let passagens = 1; // a primeira vez já é de uma pessoa
    for (let i = 1; i < salvos.length; i++) {
      if (salvos[i]!.fase !== 'fim' && salvos[i]!.vez === 0 && salvos[i - 1]!.vez !== 0) passagens++;
    }
    expect(log.filter((l) => l === 'sua vez')).toHaveLength(passagens);
  });

  it('um toque por lançamento da pessoa e nenhum pela máquina', async () => {
    const { log } = await partidaInteira(3);
    const humanos = log.filter((l) => l.startsWith('som rolou humano')).length;
    expect(humanos).toBeGreaterThan(0);
    expect(log.filter((l) => l === 'toque')).toHaveLength(humanos);
  });

  it('a vitória soa uma vez, depois da última animação e junto da comemoração', async () => {
    const { log } = await partidaInteira(3);
    const i = log.findIndex((l) => l.startsWith('som venceu'));
    expect(log.filter((l) => l.startsWith('som venceu'))).toHaveLength(1);
    expect(i).toBeGreaterThan(log.lastIndexOf('cena anima'));
    expect(log[i + 1]).toBe('cena comemora');
  });

  it('o som dos três 6 sai junto da mensagem', async () => {
    let achou = 0;
    for (let semente = 1; semente < 30 && !achou; semente++) {
      const { log } = await partidaInteira(semente);
      log.forEach((l, i) => {
        if (!l.startsWith('som terceiroSeis')) return;
        achou++;
        expect(log[i - 1]).toBe('msg Três 6 seguidos: perdeu a vez');
      });
    }
    expect(achou).toBeGreaterThan(0);
  });
});

describe('Partida: zoom', () => {
  it('toque ambíguo aproxima, não move e pede outro toque', async () => {
    const { log, vencedor } = await partidaInteira(3, participantes, 1);
    const i = log.indexOf('aproxima');
    expect(i).toBeGreaterThan(-1);
    expect(log[i + 1]).toBe('msg Peões muito juntos: toque de novo no que quer mover');
    expect(log[i + 2]).toBe('toque devolveu true');
    expect(log[i + 3]).toBe('salvar');
    expect(vencedor).not.toBe('');
  });

  it('com uma só pessoa o zoom é preservado entre as jogadas', async () => {
    const { log } = await partidaInteira(3);
    expect(log).not.toContain('vista padrão');
  });

  it('quando a vez passa a outra pessoa, a vista volta ao padrão', async () => {
    const duas = participantes.map((p) => ({ ...p, tipo: 'humano' as const }));
    const { log } = await partidaInteira(3, duas);
    expect(log.filter((l) => l === 'vista padrão').length).toBeGreaterThan(5);
    expect(log.indexOf('vista padrão')).toBeGreaterThan(log.indexOf('salvar'));
  });
});

describe('Partida: quem começa', () => {
  it('na partida nova anuncia uma vez, antes da primeira jogada', async () => {
    const { log } = await partidaInteira(3, participantes, 0, true);
    const anuncios = log.filter((l) => l === 'msg Marina começa!');
    expect(anuncios).toHaveLength(1);
    expect(log.indexOf('msg Marina começa!')).toBeLessThan(log.indexOf('salvar'));
  });

  it('ao retomar não anuncia', async () => {
    const { log } = await partidaInteira(3);
    expect(log.some((l) => l.endsWith('começa!'))).toBe(false);
  });
});
