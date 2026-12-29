import { describe, expect, it } from 'vitest';
import {
  AJUSTES_PADRAO, CHAVE_AJUSTES, CHAVE_JOGADORES, lerAjustes, lerJogadores, salvarAjustes, salvarJogadores,
  type Deposito, type Jogador,
} from '../../src/ui/armazenamento';

function deposito(inicial: Record<string, string> = {}): Deposito {
  const mapa = new Map(Object.entries(inicial));
  return { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => void mapa.set(k, v) };
}
const quebrado: Deposito = {
  getItem: () => { throw new Error('bloqueado'); },
  setItem: () => { throw new Error('cheio'); },
};
const j = (id: string): Jogador => ({ id, nome: `J${id}`, avatar: '🦊', corPreferida: 'verde' });

describe('jogadores', () => {
  it('salva e lê', () => {
    const d = deposito();
    expect(salvarJogadores(d, [j('1')])).toBe(true);
    expect(lerJogadores(d)).toEqual([j('1')]);
  });

  it.each(['{', 'null', '{"a":1}', '"oi"'])('ignora dado corrompido: %s', (bruto) => {
    expect(lerJogadores(deposito({ [CHAVE_JOGADORES]: bruto }))).toEqual([]);
  });

  it('descarta entradas inválidas e repetidas, corta nome e limita a 4', () => {
    const lista = [null, 5, { id: '1' }, { ...j('2'), nome: '   ' }, { ...j('3'), corPreferida: 'rosa' },
      { ...j('4'), nome: `  ${'x'.repeat(40)}  ` }, j('5'), j('5'), j('6'), j('7'), j('8'), j('9')];
    const lidos = lerJogadores(deposito({ [CHAVE_JOGADORES]: JSON.stringify(lista) }));
    expect(lidos.map((p) => p.id)).toEqual(['4', '5', '6', '7']);
    expect(lidos[0]?.nome).toBe('x'.repeat(14));
  });

  it('não lança quando o depósito falha', () => {
    expect(lerJogadores(quebrado)).toEqual([]);
    expect(salvarJogadores(quebrado, [j('1')])).toBe(false);
  });
});

describe('ajustes', () => {
  it('salva e lê', () => {
    const d = deposito();
    const a = { ...AJUSTES_PADRAO, som: false, vibracao: false, velocidade: 'rapida' as const, reduzirMovimento: true, faixa: 'paz', volumeMusica: 10 };
    expect(salvarAjustes(d, a)).toBe(true);
    expect(lerAjustes(d)).toEqual(a);
  });

  it('usa a preferência do sistema quando não há escolha salva', () => {
    expect(lerAjustes(deposito(), true).reduzirMovimento).toBe(true);
  });

  it('troca campo inválido pelo padrão', () => {
    const d = deposito({ [CHAVE_AJUSTES]: '{"som":"sim","velocidade":"warp","vibracao":false}' });
    expect(lerAjustes(d)).toEqual({ ...AJUSTES_PADRAO, vibracao: false });
  });

  it('não lança quando o depósito falha', () => {
    expect(lerAjustes(quebrado)).toEqual(AJUSTES_PADRAO);
    expect(salvarAjustes(quebrado, { ...AJUSTES_PADRAO })).toBe(false);
  });
});
