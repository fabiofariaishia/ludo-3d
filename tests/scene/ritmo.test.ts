import { describe, expect, it } from 'vitest';
import { FATOR_VELOCIDADE, Relogio } from '../../src/scene/ritmo';

/** Avança e dispara o que terminou, como o laço da cena. */
const andar = (r: Relogio, delta: number) => r.avancar(delta).terminadas.forEach((f) => f());

function medir(fator: number, desenha: boolean): number[] {
  const r = new Relogio();
  r.fator = fator;
  const passos: number[] = [];
  void r.animar(100, (t) => passos.push(t), desenha);
  andar(r, 45);
  return passos;
}

describe('Relogio', () => {
  it('pausa congela a animação e a retomada segue do mesmo ponto', async () => {
    const r = new Relogio();
    const passos: number[] = [];
    let terminou = false;
    void r.animar(100, (t) => passos.push(t)).then(() => (terminou = true));
    andar(r, 40);
    r.parado = true;
    andar(r, 500);
    r.parado = false;
    andar(r, 30);
    andar(r, 30);
    await Promise.resolve();
    expect(passos).toEqual([0.4, 0.4, 0.7, 1]);
    expect(terminou).toBe(true);
    expect(r.ativo).toBe(false);
  });

  it('a velocidade altera a duração dos movimentos', () => {
    expect(medir(FATOR_VELOCIDADE.normal, true)).toEqual([0.45]);
    expect(medir(FATOR_VELOCIDADE.rapida, true)).toEqual([1]);
    expect(medir(FATOR_VELOCIDADE.lenta, true)[0]).toBeCloseTo(0.3);
  });

  it('esperas de leitura aceleram menos que os movimentos', () => {
    expect(medir(FATOR_VELOCIDADE.rapida, false)[0]).toBeCloseTo(0.75);
  });

  it('diz quando é preciso desenhar', () => {
    const r = new Relogio();
    void r.animar(100, () => {}, false);
    expect(r.ativo).toBe(true);
    expect(r.avancar(10).desenhar).toBe(false);
    void r.animar(100, () => {});
    expect(r.avancar(10).desenhar).toBe(true);
  });
});
