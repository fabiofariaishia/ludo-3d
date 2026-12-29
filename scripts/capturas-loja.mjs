/**
 * Imagens da ficha da loja: destaque, 4 capturas de telefone e 4 de tablet.
 *
 *   node scripts/capturas-loja.mjs                 grava em docs/loja/imagens/
 *   node scripts/capturas-loja.mjs --saida <pasta> grava em outra pasta
 *   node scripts/capturas-loja.mjs --so-textos     só confere os textos da ficha
 *
 * Falha se um texto passar do limite, se uma imagem sair fora da medida ou se houver erro no console.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LIMITES = { titulo: 30, curta: 80, completa: 4000 };
const PESO_MAXIMO = 8 * 1024 * 1024;

const SECOES = { titulo: 'Título', curta: 'Descrição curta', completa: 'Descrição completa' };

/** Cada texto é o bloco ```text logo abaixo do título da seção, em `docs/loja/ficha.md`. */
export function lerFicha(markdown) {
  const texto = markdown.replace(/\r\n/g, '\n');
  return Object.fromEntries(
    Object.entries(SECOES).map(([campo, secao]) => {
      const achado = new RegExp(`^## ${secao}\\n+\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``, 'm').exec(texto);
      return [campo, achado?.[1].trim() ?? ''];
    }),
  );
}

export function conferirTextos(textos) {
  return Object.entries(LIMITES).flatMap(([campo, maximo]) => {
    const tamanho = Array.from(textos[campo] ?? '').length;
    if (!tamanho) return [`${campo}: vazio ou ausente`];
    return tamanho > maximo ? [`${campo}: ${tamanho} caracteres (máximo ${maximo})`] : [];
  });
}

/** Lê o cabeçalho IHDR, que é sempre o primeiro bloco do PNG. */
export function medirPng(buffer) {
  if (buffer.length < 26 || buffer.toString('latin1', 1, 4) !== 'PNG' || buffer.toString('latin1', 12, 16) !== 'IHDR') {
    throw new Error('não é um PNG');
  }
  // tipos de cor 4 e 6 têm canal alfa
  return { largura: buffer.readUInt32BE(16), altura: buffer.readUInt32BE(20), alfa: (buffer[25] & 4) !== 0 };
}

/** `captura`: nas capturas de tela a Play não aceita o lado maior acima do dobro do menor. */
export function conferirImagem(nome, buffer, { largura, altura, captura = false }) {
  const m = medirPng(buffer);
  const problemas = [];
  if (m.largura !== largura || m.altura !== altura) problemas.push(`${nome}: ${m.largura}x${m.altura}, esperado ${largura}x${altura}`);
  if (m.alfa) problemas.push(`${nome}: tem canal de transparência`);
  if (captura && Math.max(m.largura, m.altura) > 2 * Math.min(m.largura, m.altura)) problemas.push(`${nome}: proporção acima de 2:1`);
  if (buffer.length > PESO_MAXIMO) problemas.push(`${nome}: passa de 8 MB`);
  return problemas;
}

const DESTAQUE = { largura: 1024, altura: 500 };

/** Telas em px CSS; a imagem sai em `viewport * deviceScaleFactor`. */
const APARELHOS = {
  telefone: { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 },
  tablet: { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.6 },
};

const PARTIDA = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano' },
    { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', tipo: 'maquina', nivel: 'medio' },
    { cor: 'amarelo', nome: 'Bento', avatar: '🐼', tipo: 'humano' },
    { cor: 'azul', nome: 'Robô Azul', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
  ],
  regras: { modo: 'classico', sairComUm: false, bloqueio: false, bonus: false },
  semente: 2026,
};

async function gerar(raiz, saida) {
  // carregados aqui para as conferências acima não dependerem deles
  const { chromium } = await import('playwright');
  const { createServer } = await import('vite');

  await mkdir(saida, { recursive: true });
  const problemas = [];
  const servidor = await createServer({
    root: raiz,
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1' },
    optimizeDeps: { entries: ['index.html', 'jogo.html'] },
  });
  let navegador;

  const gravar = async (nome, buffer, esperado) => {
    problemas.push(...conferirImagem(nome, buffer, esperado));
    await writeFile(join(saida, nome), buffer);
    const { largura, altura } = medirPng(buffer);
    console.log(`gravada ${nome} (${largura}x${altura})`);
  };

  const novaPagina = async (opcoes, rotulo) => {
    const contexto = await navegador.newContext({ ...opcoes, locale: 'pt-BR', reducedMotion: 'reduce' });
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(30000);
    pagina.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) problemas.push(`${rotulo} console: ${m.text()}`);
    });
    pagina.on('pageerror', (e) => problemas.push(`${rotulo} exceção: ${e.message}`));
    return pagina;
  };

  /** Quatro telas por aparelho: início, nova partida, partida e resultado. */
  const fotografar = async (base, aparelho) => {
    const { viewport, deviceScaleFactor } = APARELHOS[aparelho];
    const esperado = { largura: viewport.width * deviceScaleFactor, altura: viewport.height * deviceScaleFactor, captura: true };
    const pagina = await novaPagina({ ...APARELHOS[aparelho], hasTouch: true, isMobile: true }, aparelho);
    const foto = async (numero) => {
      await pagina.evaluate(() => document.fonts.ready);
      const buffer = await pagina.screenshot({ animations: 'disabled' });
      await gravar(`${aparelho}-${numero}.png`, buffer, esperado);
      return buffer;
    };
    const jogo = (pular) => `${base}jogo.html?config=${encodeURIComponent(JSON.stringify(PARTIDA))}&pular=${pular}`;

    await pagina.goto(base);
    await pagina.locator('.palco[data-pronta="sim"]').waitFor();
    await foto(1);
    await pagina.getByRole('link', { name: 'Jogar', exact: true }).click();
    await pagina.getByRole('button', { name: 'Começar partida' }).waitFor();
    await foto(2);

    // para no momento em que uma pessoa precisa escolher o peão
    await pagina.goto(jogo(260), { waitUntil: 'networkidle' });
    await pagina.locator('#mensagem', { hasText: 'escolha' }).or(pagina.getByRole('button', { name: /^Mover peão/ })).first().waitFor();
    await foto(3);
    // para o destaque: só o tabuleiro, com fundo transparente, para não haver emenda na arte
    const tabuleiro = await pagina.screenshot({
      omitBackground: true,
      style: 'html, body { background: transparent !important; } #hud, #janela { visibility: hidden !important; }',
    });

    // a partida salva pelo passo anterior venceria o `pular`, por isso a página é limpa antes
    await pagina.evaluate(() => localStorage.clear());
    await pagina.goto(jogo('fim'), { waitUntil: 'networkidle' });
    await pagina.getByRole('dialog').filter({ visible: true }).waitFor();
    await foto(4);
    await pagina.context().close();
    return tabuleiro;
  };

  /** Arte 1024x500: o nome do jogo ao lado de um recorte da partida. Fonte e imagem vão embutidas. */
  const destaque = async (tabuleiro) => {
    const fonte = await readFile(join(raiz, 'src/ui/fontes/fredoka-latin-wght-normal.woff2'));
    const pagina = await novaPagina({ viewport: { width: DESTAQUE.largura, height: DESTAQUE.altura }, deviceScaleFactor: 1 }, 'destaque');
    await pagina.setContent(`<!doctype html><meta charset="utf-8"><style>
      @font-face { font-family: Fredoka; font-weight: 300 700; src: url(data:font/woff2;base64,${fonte.toString('base64')}); }
      body { margin: 0; width: 1024px; height: 500px; overflow: hidden; display: flex; align-items: center;
        font-family: Fredoka, sans-serif; color: #fff8ec; background: radial-gradient(circle at 30% 40%, #2a5c94, #17375e 75%); }
      div { flex: 1; text-align: center; }
      h1 { margin: 0; font-size: 130px; line-height: 1; }
      i { font-style: normal; display: inline-block; text-shadow: 0 8px 0 #0004; }
      p { margin: 24px 0 0; font-size: 34px; font-weight: 500; }
      figure { margin: 0; width: 540px; height: 500px; position: relative; }
      /* a cena do tablet ampliada, com o tabuleiro no meio do quadro; o resto é transparente */
      img { position: absolute; width: 850px; left: -173px; top: 0; }
    </style><div>
      <h1><i style="color:#e8353b">L</i><i style="color:#1fa855">u</i><i style="color:#ffc21a">d</i><i style="color:#2478e8">o</i> 3D</h1>
      <p>De 2 a 4 jogadores<br>sem internet</p>
    </div><figure><img alt="" src="data:image/png;base64,${tabuleiro.toString('base64')}"></figure>`);
    await pagina.evaluate(async () => {
      await document.fonts.ready;
      await document.images[0].decode();
    });
    await gravar('destaque.png', await pagina.screenshot(), DESTAQUE);
    await pagina.context().close();
  };

  try {
    await servidor.listen();
    const base = servidor.resolvedUrls.local[0];
    // no Windows, usa a placa de vídeo também no Chrome sem janela
    const args = process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : [];
    navegador = await chromium.launch({ channel: 'chrome', args });
    // no máximo 2 páginas ao mesmo tempo
    const [, tabuleiro] = await Promise.all([fotografar(base, 'telefone'), fotografar(base, 'tablet')]);
    await destaque(tabuleiro);
  } finally {
    await navegador?.close();
    await servidor.close();
  }
  return problemas;
}

async function principal(argumentos) {
  const raiz = fileURLToPath(new URL('..', import.meta.url));
  const problemas = conferirTextos(lerFicha(await readFile(join(raiz, 'docs/loja/ficha.md'), 'utf8')));
  if (!argumentos.includes('--so-textos')) {
    const i = argumentos.indexOf('--saida');
    if (i >= 0 && !argumentos[i + 1]) throw new Error('--saida precisa de uma pasta');
    const saida = i >= 0 ? resolve(argumentos[i + 1]) : join(raiz, 'docs/loja/imagens');
    problemas.push(...(await gerar(raiz, saida)));
  }
  if (problemas.length) {
    console.error(`${problemas.length} problema(s):\n- ${[...new Set(problemas)].join('\n- ')}`);
    process.exitCode = 1;
  } else console.log('Ficha e imagens conferidas, sem problemas.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await principal(process.argv.slice(2));
