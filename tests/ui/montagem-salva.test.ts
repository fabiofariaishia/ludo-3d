import { describe, expect, it } from 'vitest';
import { REGRAS_PADRAO } from '../../src/shared/config';
import type { Deposito, Jogador } from '../../src/ui/armazenamento';
import { CHAVE_MONTAGEM, lerMontagem, salvarMontagem } from '../../src/ui/montagem-salva';
import type { Rascunho } from '../../src/ui/partida-config';

function deposito(inicial?: unknown): Deposito {
  const mapa = new Map<string, string>();
  if (inicial !== undefined) mapa.set(CHAVE_MONTAGEM, typeof inicial === 'string' ? inicial : JSON.stringify(inicial));
  return { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => void mapa.set(k, v) };
}
const ana: Jogador = { id: 'a', nome: 'Ana', avatar: '🦊', corPreferida: 'azul' };
const rascunho: Rascunho = {
  assentos: {
    vermelho: { tipo: 'humano', jogadorId: null },
    verde: { tipo: 'maquina', nivel: 'dificil' },
    amarelo: { tipo: 'humano', jogadorId: 'a' },
    azul: { tipo: 'vazio' },
  },
  regras: { modo: 'rapido', sairComUm: true, bloqueio: true, bonus: false },
  nomes: { vermelho: 'Lia' },
};

describe('última montagem', () => {
  it('salva e lê assentos, nomes, níveis, modo e regras', () => {
    const d = deposito();
    expect(salvarMontagem(d, rascunho)).toBe(true);
    expect(lerMontagem(d, [ana])).toEqual(rascunho);
  });

  it('troca cadastrado que não existe mais por pessoa com campo vazio', () => {
    const lido = lerMontagem(deposito({ ...rascunho, nomes: { vermelho: 'Lia', amarelo: 'antigo' } }), []);
    expect(lido?.assentos.amarelo).toEqual({ tipo: 'humano', jogadorId: null });
    expect(lido?.nomes).toEqual({ vermelho: 'Lia' });
  });

  it('completa dado antigo ou parcial com os padrões', () => {
    const lido = lerMontagem(deposito({
      assentos: { vermelho: { tipo: 'humano' }, verde: { tipo: 'maquina', nivel: 'impossivel' }, amarelo: 7 },
    }), []);
    expect(lido).toEqual({
      assentos: {
        vermelho: { tipo: 'humano', jogadorId: null },
        verde: { tipo: 'maquina', nivel: 'medio' },
        amarelo: { tipo: 'vazio' },
        azul: { tipo: 'vazio' },
      },
      regras: REGRAS_PADRAO.classico,
      nomes: {},
    });
  });

  it('limpa nome salvo e não repete jogador em duas cores', () => {
    const humanoAna = { tipo: 'humano', jogadorId: 'a' };
    const lido = lerMontagem(deposito({
      assentos: { vermelho: humanoAna, verde: humanoAna, azul: { tipo: 'humano' } },
      nomes: { azul: `  ${'x'.repeat(40)}`, amarelo: 5 },
    }), [ana]);
    expect(lido?.assentos.verde).toEqual({ tipo: 'humano', jogadorId: null });
    expect(lido?.nomes).toEqual({ azul: 'x'.repeat(14) });
  });

  it.each([undefined, '{', 'null', '[]', '{"assentos":3}', '{"assentos":{"verde":{"tipo":"maquina"},"azul":{"tipo":"maquina"}}}',
    '{"assentos":{"verde":{"tipo":"humano"}}}'])('ignora dado ausente, corrompido ou que não dá partida: %s', (bruto) => {
    expect(lerMontagem(deposito(bruto), [])).toBeUndefined();
  });

  it('não lança quando o depósito falha', () => {
    const quebrado: Deposito = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('cheio'); } };
    expect(lerMontagem(quebrado, [])).toBeUndefined();
    expect(salvarMontagem(quebrado, rascunho)).toBe(false);
  });
});
