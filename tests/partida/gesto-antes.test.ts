import { describe, expect, it, vi } from 'vitest';
import { efeitosDepoisDoToque } from '../../src/partida/gesto-antes';

describe('efeitosDepoisDoToque', () => {
  it('sem toque na página, não cria áudio nem vibra; depois, sim', () => {
    const ativacao = { hasBeenActive: false };
    const vibrate = vi.fn(() => true);
    const contexto = {} as AudioContext;
    const o = efeitosDepoisDoToque({ userActivation: ativacao, vibrate }, () => contexto);
    expect(() => o.criarContexto!()).toThrow();
    void o.vibrar!('leve');
    expect(vibrate).not.toHaveBeenCalled();
    ativacao.hasBeenActive = true;
    expect(o.criarContexto!()).toBe(contexto);
    void o.vibrar!('forte');
    expect(vibrate).toHaveBeenCalledWith([60, 40, 90]);
  });

  it('navegador sem userActivation segue como antes', () => {
    const contexto = {} as AudioContext;
    expect(efeitosDepoisDoToque({}, () => contexto).criarContexto!()).toBe(contexto);
  });
});
