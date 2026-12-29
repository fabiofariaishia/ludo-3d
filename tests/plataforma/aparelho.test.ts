import { beforeEach, describe, expect, it, vi } from 'vitest';
import { manterTelaAcesa, ouvirAtividade } from '../../src/plataforma/aparelho';

const mocks = vi.hoisted(() => ({
  nativo: vi.fn(() => false),
  keepAwake: vi.fn(() => Promise.resolve()),
  allowSleep: vi.fn(() => Promise.resolve()),
}));
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: mocks.nativo },
}));
vi.mock('@capacitor-community/keep-awake', () => ({
  KeepAwake: { keepAwake: mocks.keepAwake, allowSleep: mocks.allowSleep },
}));

const montar = (ativo: boolean) => {
  let doPlugin: (estado: { isActive: boolean }) => void = () => {};
  let daPagina: () => void = () => {};
  const app = {
    addListener: vi.fn((_evento: string, ouvinte: typeof doPlugin) => {
      doPlugin = ouvinte;
      return Promise.resolve({ remove: () => Promise.resolve() });
    }),
    getState: vi.fn(() => Promise.resolve({ isActive: ativo })),
  };
  const doc = {
    hidden: !ativo,
    addEventListener: vi.fn((_evento: string, ouvinte: () => void) => {
      daPagina = ouvinte;
    }),
  };
  const tratar = vi.fn();
  const ligar = (nativo: boolean) =>
    ouvirAtividade(tratar, nativo, app as never, doc as never);
  return { app, doc, tratar, ligar, plugin: (isActive: boolean) => doPlugin({ isActive }), pagina: () => daPagina() };
};

describe('atividade do aparelho', () => {
  it('no app, só o plugin é ouvido e o estado inicial chega', async () => {
    const m = montar(false);
    m.ligar(true);
    await Promise.resolve();
    expect(m.tratar.mock.calls).toEqual([[false]]);
    expect(m.app.addListener).toHaveBeenCalledWith('appStateChange', expect.any(Function));
    expect(m.doc.addEventListener).not.toHaveBeenCalled();
    m.plugin(true);
    expect(m.tratar).toHaveBeenLastCalledWith(true);
  });

  it('no navegador, só a página é ouvida e o estado inicial chega', () => {
    const m = montar(true);
    m.ligar(false);
    expect(m.tratar.mock.calls).toEqual([[true]]);
    expect(m.doc.addEventListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(m.app.addListener).not.toHaveBeenCalled();
    expect(m.app.getState).not.toHaveBeenCalled();
    m.doc.hidden = true;
    m.pagina();
    expect(m.tratar).toHaveBeenLastCalledWith(false);
  });
});

describe('tela acesa', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no app, liga e desliga pelo plugin', () => {
    mocks.nativo.mockReturnValue(true);
    manterTelaAcesa(true);
    expect([mocks.keepAwake.mock.calls.length, mocks.allowSleep.mock.calls.length]).toEqual([1, 0]);
    manterTelaAcesa(false);
    expect([mocks.keepAwake.mock.calls.length, mocks.allowSleep.mock.calls.length]).toEqual([1, 1]);
  });

  it('no navegador, não chama o plugin', () => {
    mocks.nativo.mockReturnValue(false);
    manterTelaAcesa(true);
    manterTelaAcesa(false);
    expect(mocks.keepAwake).not.toHaveBeenCalled();
    expect(mocks.allowSleep).not.toHaveBeenCalled();
  });
});
