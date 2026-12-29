import { describe, expect, it } from 'vitest';
import { CORES, REGRAS_PADRAO, urlDaPartida, type Cor } from '../../src/shared/config';
import type { Jogador } from '../../src/ui/armazenamento';
import { contar, distribuirAssentos, limparNome, montarConfig, regrasDoModo, type Assento, type Rascunho } from '../../src/ui/partida-config';

const ana: Jogador = { id: 'a', nome: 'Ana', avatar: '🦊', corPreferida: 'azul' };
const beto: Jogador = { id: 'b', nome: 'Beto', avatar: '🐼', corPreferida: 'azul' };
const vazio: Assento = { tipo: 'vazio' };
const humano = (jogadorId: string | null = null): Assento => ({ tipo: 'humano', jogadorId });
const maquina: Assento = { tipo: 'maquina', nivel: 'medio' };

function rascunho(assentos: Partial<Record<Cor, Assento>>): Rascunho {
  return { assentos: { vermelho: vazio, verde: vazio, amarelo: vazio, azul: vazio, ...assentos }, regras: regrasDoModo('classico') };
}

function erros(r: Rascunho, jogadores: Jogador[] = []): string[] {
  const m = montarConfig(r, jogadores);
  return m.ok ? [] : m.erros;
}

describe('montarConfig', () => {
  it('monta eu contra 3 máquinas na ordem das cores', () => {
    const m = montarConfig(rascunho({ vermelho: maquina, verde: maquina, amarelo: maquina, azul: humano('a') }), [ana]);
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    expect(m.config.participantes.map((p) => p.cor)).toEqual(CORES);
    expect(m.config.participantes[3]).toEqual({ cor: 'azul', nome: 'Ana', avatar: '🦊', tipo: 'humano' });
    expect(m.config.participantes[0]).toEqual({ cor: 'vermelho', nome: 'Robô Vermelho', avatar: '🤖', tipo: 'maquina', nivel: 'medio' });
    expect(m.config.regras).toEqual(REGRAS_PADRAO.classico);
    expect(urlDaPartida(m.config).startsWith('jogo.html?config=')).toBe(true);
  });

  it('numera os convidados quando há mais de um', () => {
    const m = montarConfig(rascunho({ vermelho: humano(), amarelo: humano() }), []);
    expect(m.ok && m.config.participantes.map((p) => p.nome)).toEqual(['Convidado 1', 'Convidado 2']);
    const um = montarConfig(rascunho({ vermelho: humano(), amarelo: maquina }), []);
    expect(um.ok && um.config.participantes[0]?.nome).toBe('Convidado');
  });

  it('recusa menos de 2 participantes', () => {
    expect(erros(rascunho({ vermelho: humano() }))).toContain('Escolha pelo menos 2 participantes.');
  });

  it('recusa partida sem humano', () => {
    expect(erros(rascunho({ vermelho: maquina, verde: maquina }))).toEqual(['É preciso pelo menos 1 jogador humano.']);
  });

  it('recusa o mesmo jogador em duas cores', () => {
    expect(erros(rascunho({ vermelho: humano('a'), verde: humano('a') }), [ana])).toEqual(['Ana está em duas cores.']);
  });

  it('recusa jogador que não existe mais', () => {
    expect(erros(rascunho({ vermelho: humano('x'), verde: maquina }), [ana])).toEqual(['Um jogador escolhido não existe mais.']);
  });

  it('não compartilha o objeto de regras com o rascunho', () => {
    const r = rascunho({ vermelho: humano(), verde: maquina });
    const m = montarConfig(r, []);
    expect(m.ok && m.config.regras !== r.regras).toBe(true);
  });
});

describe('distribuirAssentos', () => {
  it('senta o primeiro jogador na cor preferida e preenche com máquinas', () => {
    const a = distribuirAssentos(1, 3, [ana]);
    expect(a.azul).toEqual(humano('a'));
    expect(contar(a)).toEqual({ humanos: 1, maquinas: 3 });
  });

  it('coloca dois participantes em cantos opostos', () => {
    const a = distribuirAssentos(1, 1, [ana]);
    expect(a.azul).toEqual(humano('a'));
    expect(a.verde.tipo).toBe('maquina');
  });

  it('não repete jogador e usa convidado quando acabam os cadastrados', () => {
    const a = distribuirAssentos(3, 0, [ana, beto]);
    const ids = CORES.flatMap((c) => { const s = a[c]; return s.tipo === 'humano' ? [s.jogadorId] : []; });
    expect(ids.filter((i) => i !== null).sort()).toEqual(['a', 'b']);
    expect(ids).toContain(null);
  });

  it('limita a 4 lugares e exige 1 humano e 2 participantes', () => {
    expect(contar(distribuirAssentos(4, 3, []))).toEqual({ humanos: 4, maquinas: 0 });
    expect(contar(distribuirAssentos(0, 0, []))).toEqual({ humanos: 1, maquinas: 1 });
  });

  it('mantém quem já estava sentado e o nível das máquinas', () => {
    const antes = rascunho({ verde: humano('b'), azul: { tipo: 'maquina', nivel: 'dificil' } }).assentos;
    const a = distribuirAssentos(1, 2, [ana, beto], antes);
    expect(a.verde).toEqual(humano('b'));
    expect(a.azul).toEqual({ tipo: 'maquina', nivel: 'dificil' });
    expect(contar(a)).toEqual({ humanos: 1, maquinas: 2 });
  });
});

describe('nome do convidado', () => {
  it('apara, junta espaços e descarta controles', () => {
    expect(limparNome('  Zé \t\n  Maria\u0000 ')).toBe('Zé Maria');
    expect(limparNome('   ')).toBe('');
  });

  it('corta em 14 caracteres sem partir emoji nem deixar espaço no fim', () => {
    expect(limparNome('x'.repeat(40))).toBe('x'.repeat(14));
    expect(limparNome(`${'a'.repeat(13)}🦊🦊`)).toBe(`${'a'.repeat(13)}🦊`);
    expect(limparNome('abcdefghijklm nop')).toBe('abcdefghijklm');
  });

  function nomes(assentos: Partial<Record<Cor, Assento>>, digitados: Partial<Record<Cor, string>>, jogadores: Jogador[] = []) {
    const m = montarConfig({ ...rascunho(assentos), nomes: digitados }, jogadores);
    return m.ok ? m.config.participantes.map((p) => p.nome) : m.erros;
  }

  it('usa o nome digitado de cada assento', () => {
    expect(nomes({ vermelho: humano(), amarelo: humano() }, { vermelho: ' Lia ', amarelo: 'Caio' })).toEqual(['Lia', 'Caio']);
  });

  it('volta a Convidado quando vazio, numerando só os sem nome', () => {
    expect(nomes({ vermelho: humano(), amarelo: humano() }, { vermelho: 'Lia', amarelo: '  ' })).toEqual(['Lia', 'Convidado']);
    expect(nomes({ vermelho: humano(), verde: humano(), amarelo: humano() }, { verde: 'Lia' })).toEqual(['Convidado 1', 'Lia', 'Convidado 2']);
  });

  it('distingue nomes iguais pelo símbolo da cor, sem passar de 14 caracteres', () => {
    expect(nomes({ vermelho: humano(), amarelo: humano() }, { vermelho: 'Lia', amarelo: 'lia' })).toEqual(['Lia ●', 'lia ■']);
    const longo = 'Maria Fernanda';
    expect(nomes({ verde: humano(), azul: humano() }, { verde: longo, azul: longo })).toEqual(['Maria Fernan ▲', 'Maria Fernan ◆']);
  });

  it('não liga o nome digitado ao jogador cadastrado de mesmo nome', () => {
    const m = montarConfig({ ...rascunho({ vermelho: humano(), verde: maquina }), nomes: { vermelho: 'Ana' } }, [ana]);
    expect(m.ok && m.config.participantes[0]).toEqual({ cor: 'vermelho', nome: 'Ana', avatar: '🙂', tipo: 'humano' });
  });

  it('ignora o nome digitado em assento de robô ou de cadastrado', () => {
    expect(nomes({ vermelho: humano('a'), verde: maquina }, { vermelho: 'Outro', verde: 'Outro' }, [ana])).toEqual(['Ana', 'Robô Verde']);
  });
});
