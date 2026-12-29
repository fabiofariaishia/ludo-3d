import { describe, expect, it } from 'vitest';
import { pausarAoOcultar } from '../../src/partida/atividade';

function montar(oculta = false) {
  const log: string[] = [];
  let ouvir = () => {};
  const doc = {
    hidden: oculta,
    addEventListener: (tipo: string, f: unknown) => {
      if (tipo === 'visibilitychange') ouvir = f as () => void;
    },
  };
  pausarAoOcultar(
    doc,
    { pausar: () => log.push('cena pausa'), continuar: () => log.push('cena continua') },
    { suspender: () => log.push('som suspende'), retomar: () => log.push('som retoma') },
  );
  const mudar = (h: boolean) => {
    doc.hidden = h;
    ouvir();
  };
  return { log, mudar };
}

describe('pausarAoOcultar', () => {
  it('oculta: congela cena e som; visível: retoma os dois', () => {
    const { log, mudar } = montar();
    expect(log).toEqual([]);
    mudar(true);
    mudar(false);
    expect(log).toEqual(['cena pausa', 'som suspende', 'som retoma', 'cena continua']);
  });

  it('página que já abre oculta começa pausada', () => {
    expect(montar(true).log).toEqual(['cena pausa', 'som suspende']);
  });
});
