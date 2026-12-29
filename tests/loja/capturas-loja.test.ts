/** Limites dos textos da ficha e conferência das imagens da loja. Não abre o Chrome. */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
// @ts-expect-error script em JavaScript, sem declaração de tipos
import { conferirImagem, conferirTextos, lerFicha, medirPng } from '../../scripts/capturas-loja.mjs';

const ficha = (titulo: string, curta: string, completa: string) =>
  ['# Ficha', '## Título', '```text', titulo, '```', '## Descrição curta', '```text', curta, '```', '## Descrição completa', '```text', completa, '```', ''].join('\r\n');

/** Só a assinatura e o IHDR, que é o que o script lê. */
function png(largura: number, altura: number, tipoDeCor = 2) {
  const b = Buffer.alloc(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12);
  b.writeUInt32BE(largura, 16);
  b.writeUInt32BE(altura, 20);
  b[24] = 8;
  b[25] = tipoDeCor;
  return b;
}

describe('textos da ficha', () => {
  it('lê os três blocos, também com quebra de linha do Windows', () => {
    expect(lerFicha(ficha('Nome', 'Curta', 'Linha 1\r\n\r\nLinha 2'))).toEqual({ titulo: 'Nome', curta: 'Curta', completa: 'Linha 1\n\nLinha 2' });
  });

  it('aceita no limite, contando caracteres completos', () => {
    expect(conferirTextos({ titulo: '🎲'.repeat(30), curta: 'a'.repeat(80), completa: 'a'.repeat(4000) })).toEqual([]);
  });

  it('reprova acima do limite e texto ausente', () => {
    expect(conferirTextos({ titulo: 'a'.repeat(31), curta: 'a'.repeat(81), completa: 'a'.repeat(4001) })).toEqual([
      'titulo: 31 caracteres (máximo 30)',
      'curta: 81 caracteres (máximo 80)',
      'completa: 4001 caracteres (máximo 4000)',
    ]);
    expect(conferirTextos({ titulo: '', curta: 'a', completa: 'a' })).toEqual(['titulo: vazio ou ausente']);
  });

  it('a ficha do repositório respeita os limites', async () => {
    const textos = lerFicha(await readFile(new URL('../../docs/loja/ficha.md', import.meta.url), 'utf8'));
    expect(conferirTextos(textos)).toEqual([]);
    expect(textos.titulo).toContain('Ludo 3D');
  });
});

describe('medidas das imagens', () => {
  const destaque = { largura: 1024, altura: 500 };

  it('mede o PNG pelo cabeçalho e recusa outro formato', () => {
    expect(medirPng(png(1024, 500))).toEqual({ largura: 1024, altura: 500, alfa: false });
    expect(medirPng(png(10, 10, 6)).alfa).toBe(true);
    expect(() => medirPng(Buffer.from('não é uma imagem, mesmo sendo comprido'))).toThrow('PNG');
  });

  it('reprova medida errada e transparência', () => {
    expect(conferirImagem('destaque.png', png(1024, 500), destaque)).toEqual([]);
    expect(conferirImagem('destaque.png', png(1024, 501), destaque)).toEqual(['destaque.png: 1024x501, esperado 1024x500']);
    expect(conferirImagem('destaque.png', png(1024, 500, 6), destaque)).toEqual(['destaque.png: tem canal de transparência']);
  });

  it('reprova captura acima de 2:1 e arquivo acima de 8 MB', () => {
    expect(conferirImagem('telefone-1.png', png(400, 900), { largura: 400, altura: 900, captura: true })).toEqual([
      'telefone-1.png: proporção acima de 2:1',
    ]);
    const grande = Buffer.concat([png(1024, 500), Buffer.alloc(8 * 1024 * 1024)]);
    expect(conferirImagem('destaque.png', grande, destaque)).toEqual(['destaque.png: passa de 8 MB']);
  });
});
