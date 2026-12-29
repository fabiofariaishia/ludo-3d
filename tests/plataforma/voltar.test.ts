import { describe, expect, it, vi } from 'vitest';
import { criarVoltar } from '../../src/plataforma/voltar';

const montar = (dialogo: { close(): void } | null = null) => {
  const minimizar = vi.fn();
  return { minimizar, ...criarVoltar({ dialogoAberto: () => dialogo, minimizar }) };
};

describe('botão voltar', () => {
  it('sem ninguém para atender, minimiza o app em vez de fechar', () => {
    const v = montar();
    v.voltar();
    expect(v.minimizar).toHaveBeenCalledTimes(1);
  });

  it('o último registrado atende primeiro, e sai da fila quando é largado', () => {
    const v = montar();
    const [tela, painel] = [vi.fn(), vi.fn()];
    v.aoVoltar(tela);
    const largar = v.aoVoltar(painel);
    v.voltar();
    expect([tela.mock.calls.length, painel.mock.calls.length]).toEqual([0, 1]);
    largar();
    largar();
    v.voltar();
    expect([tela.mock.calls.length, painel.mock.calls.length]).toEqual([1, 1]);
    expect(v.minimizar).not.toHaveBeenCalled();
  });

  it('um diálogo aberto fecha antes de qualquer outra coisa', () => {
    const dialogo = { close: vi.fn() };
    const v = montar(dialogo);
    const tela = vi.fn();
    v.aoVoltar(tela);
    v.voltar();
    expect(dialogo.close).toHaveBeenCalledTimes(1);
    expect(tela).not.toHaveBeenCalled();
  });
});
