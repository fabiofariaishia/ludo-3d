import { describe, expect, it } from 'vitest';
import type { Evento } from '../../src/engine/tipos';
import { encenarJogada, type Palco } from '../../src/scene/roteiro';

function encenar(eventos: Evento[]) {
  const log: string[] = [];
  const palco: Palco = {
    async caminhar(e, pousou) {
      for (const p of e.caminho) {
        await Promise.resolve();
        log.push(`pousa ${p}`);
        pousou(p);
      }
    },
    async capturar(e) {
      log.push(`queda ${e.peao}`);
      await Promise.resolve();
      log.push(`na base ${e.peao}`);
    },
    chegar: () => log.push('brilho'),
  };
  return encenarJogada(eventos, palco, {
    evento: (e) => log.push(`som ${e.tipo}`),
    passo: () => log.push('passo'),
  }).then(() => log);
}

describe('encenarJogada', () => {
  it('um passo por casa, "moveu" no fim do caminho e cada captura no início da queda', async () => {
    const log = await encenar([
      { tipo: 'moveu', cor: 'vermelho', peao: 0, de: 3, para: 5, caminho: [4, 5] },
      { tipo: 'capturou', cor: 'vermelho', vitima: 'verde', peao: 1, de: 44 },
      { tipo: 'capturou', cor: 'vermelho', vitima: 'azul', peao: 2, de: 18 },
      { tipo: 'jogaDeNovo', cor: 'vermelho', motivo: 'captura' },
    ]);
    expect(log).toEqual([
      'pousa 4', 'passo', 'pousa 5', 'passo', 'som moveu',
      'som capturou', 'queda 1', 'na base 1',
      'som capturou', 'queda 2', 'na base 2',
    ]);
  });

  it('saindo da base não há som de passo', async () => {
    const log = await encenar([{ tipo: 'moveu', cor: 'vermelho', peao: 0, de: -1, para: 0, caminho: [0] }]);
    expect(log).toEqual(['pousa 0', 'som moveu']);
  });

  it('"chegou" soa depois do caminho e "venceu" fica para quem comemora', async () => {
    const log = await encenar([
      { tipo: 'moveu', cor: 'vermelho', peao: 0, de: 55, para: 56, caminho: [56] },
      { tipo: 'chegou', cor: 'vermelho', peao: 0 },
      { tipo: 'venceu', cor: 'vermelho' },
    ]);
    expect(log).toEqual(['pousa 56', 'passo', 'som moveu', 'som chegou', 'brilho']);
  });
});
