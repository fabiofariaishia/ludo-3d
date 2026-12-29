import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { arquivoDaFaixa, FAIXAS } from '../../src/musica/faixas';

const publico = new URL('../../public/', import.meta.url);

describe('arquivos das faixas', () => {
  it('cada faixa da lista tem arquivo de até 1,6 MB, e não sobra arquivo', () => {
    for (const f of FAIXAS) expect(statSync(new URL(arquivoDaFaixa(f.id), publico)).size).toBeLessThan(1.6e6);
    const ogg = readdirSync(new URL('musicas/', publico)).filter((n) => n.endsWith('.ogg'));
    expect(ogg.sort()).toEqual(FAIXAS.map((f) => `${f.id}.ogg`).sort());
  });

  it('os créditos citam título, autor e origem de cada uma', () => {
    const creditos = readFileSync(new URL('musicas/CREDITOS.md', publico), 'utf8');
    for (const f of FAIXAS) {
      const linha = creditos.split('\n').find((l) => l.includes(`| ${f.id}.ogg |`));
      for (const parte of [f.titulo, f.autor, f.pagina, 'CC0']) expect(linha).toContain(parte);
    }
  });
});
