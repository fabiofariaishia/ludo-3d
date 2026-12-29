import { describe, expect, it } from 'vitest';
import { alternar, comEscolha, comVolume, criarFila, escolhaAtual, escolhaVizinha, nomeDaEscolha, SEM_MUSICA } from '../../src/musica/escolha';
import { FAIXAS, VARIAR } from '../../src/musica/faixas';
import { ganhoDaMusica, ganhoDosEfeitos, normalizarVolume } from '../../src/musica/volume';
import { AJUSTES_PADRAO, CHAVE_AJUSTES, lerAjustes, type Ajustes, type Deposito } from '../../src/ui/armazenamento';

const com = (bruto: unknown): Deposito => ({ getItem: (k) => (k === CHAVE_AJUSTES ? JSON.stringify(bruto) : null), setItem: () => {} });
const base: Ajustes = { ...AJUSTES_PADRAO };

describe('ajustes salvos', () => {
  it('ajuste antigo, sem os campos novos, recebe os padrões', () => {
    const lido = lerAjustes(com({ som: false, vibracao: false, velocidade: 'lenta', reduzirMovimento: true }));
    expect(lido).toEqual({ som: false, vibracao: false, velocidade: 'lenta', reduzirMovimento: true,
      musica: true, faixa: FAIXAS[0]!.id, volumeEfeitos: 80, volumeMusica: 40 });
  });

  it.each([
    [{ volumeEfeitos: 'alto', volumeMusica: null }, 80, 40],
    [{ volumeEfeitos: 250, volumeMusica: -3 }, 100, 0],
    [{ volumeEfeitos: 33.6, volumeMusica: 0 }, 34, 0],
  ])('corrige volumes inválidos: %o', (bruto, efeitos, musica) => {
    const lido = lerAjustes(com(bruto));
    expect([lido.volumeEfeitos, lido.volumeMusica]).toEqual([efeitos, musica]);
  });

  it('faixa que não existe mais volta à primeira; "variar" é mantida', () => {
    expect(lerAjustes(com({ faixa: 'calmaria' })).faixa).toBe(FAIXAS[0]!.id);
    expect(lerAjustes(com({ faixa: VARIAR, musica: false }))).toMatchObject({ faixa: VARIAR, musica: false });
    expect(lerAjustes(com({ musica: 'sim' })).musica).toBe(true);
  });
});

describe('curva de volume', () => {
  it('é quadrática: metade do controle soa bem abaixo de metade do ganho', () => {
    expect([ganhoDaMusica(0), ganhoDaMusica(50), ganhoDaMusica(100)]).toEqual([0, 0.25, 1]);
  });

  it('nos efeitos, o padrão de 80% mantém o volume de antes', () => {
    expect(ganhoDosEfeitos(80)).toBe(1);
    expect(ganhoDosEfeitos(0)).toBe(0);
    expect(ganhoDosEfeitos(100)).toBeCloseTo(1.5625);
  });

  it('normaliza o que não é número', () => {
    expect([normalizarVolume(NaN, 40), normalizarVolume(Infinity, 40), normalizarVolume(101, 40)]).toEqual([40, 40, 100]);
  });
});

describe('controles', () => {
  it('mexer no volume com o som desligado liga o som', () => {
    expect(comVolume({ ...base, som: false }, 'efeitos', 55)).toMatchObject({ som: true, volumeEfeitos: 55 });
    expect(comVolume({ ...base, musica: false }, 'musica', 20)).toMatchObject({ musica: true, volumeMusica: 20, som: true });
  });

  it('cada botão liga e desliga só o seu', () => {
    expect(alternar(base, 'efeitos')).toMatchObject({ som: false, musica: true });
    expect(alternar(base, 'musica')).toMatchObject({ som: true, musica: false });
  });

  it('"Sem música" desliga e guarda a faixa; escolher outra liga', () => {
    const sem = comEscolha({ ...base, faixa: 'paz' }, SEM_MUSICA);
    expect(sem).toMatchObject({ musica: false, faixa: 'paz' });
    expect(escolhaAtual(sem)).toBe(SEM_MUSICA);
    expect(comEscolha(sem, 'neve')).toMatchObject({ musica: true, faixa: 'neve' });
    expect(escolhaAtual(comEscolha(sem, VARIAR))).toBe(VARIAR);
  });

  it('anterior e próxima dão a volta por "Sem música", "Variar" e as faixas', () => {
    const ids = ['a', 'b'];
    expect(escolhaVizinha(SEM_MUSICA, 1, ids)).toBe(VARIAR);
    expect(escolhaVizinha(VARIAR, 1, ids)).toBe('a');
    expect(escolhaVizinha('b', 1, ids)).toBe(SEM_MUSICA);
    expect(escolhaVizinha(SEM_MUSICA, -1, ids)).toBe('b');
    expect([nomeDaEscolha(SEM_MUSICA), nomeDaEscolha(VARIAR), nomeDaEscolha('paz')]).toEqual(['Sem música', 'Variar', 'Dias de paz']);
  });

  it('a fila embaralhada toca todas antes de repetir e não repete a anterior', () => {
    let n = 0;
    const proxima = criarFila(['a', 'b', 'c'], () => ((n += 7) % 10) / 10);
    let anterior: string | undefined;
    const tocadas: string[] = [];
    for (let i = 0; i < 12; i++) {
      const id = proxima(anterior);
      expect(id).not.toBe(anterior);
      tocadas.push((anterior = id));
    }
    expect(new Set(tocadas.slice(0, 3)).size).toBe(3);
    expect(new Set(tocadas.slice(3, 6)).size).toBe(3);
  });
});
