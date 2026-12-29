// Gera o ícone, a abertura e a imagem da loja a partir de recursos/icone.svg,
// no Chrome instalado. Uso: node scripts/gerar-icones.mjs
import { mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const res = `${raiz}android/app/src/main/res`;
const svg = await readFile(`${raiz}recursos/icone.svg`, 'utf8');
const cores = await readFile(`${res}/values/ic_launcher_background.xml`, 'utf8');
const fundo = /name="ic_launcher_background">(#[0-9a-fA-F]{6})</.exec(cores)?.[1];
if (!fundo) throw new Error('cor ic_launcher_background não encontrada');

const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
/** Parte do desenho de 108 que o lançador mostra (72 no centro): usada onde não há máscara adaptável. */
const VISIVEL = '18 18 72 72';

const navegador = await chromium.launch({ channel: 'chrome' });
try {
  const pagina = await navegador.newPage();

  /** forma: 'livre' (transparente), 'cantos', 'circulo' ou 'cheio' (quadrado sem transparência). */
  async function gravar(arquivo, lado, forma) {
    const desenho = svg.replace(
      'viewBox="0 0 108 108"',
      `viewBox="${forma === 'livre' ? '0 0 108 108' : VISIVEL}" width="${lado}" height="${lado}" style="display:block"`,
    );
    const raio = { cantos: '18%', circulo: '50%' }[forma] ?? '0';
    const cor = forma === 'livre' ? 'transparent' : fundo;
    await pagina.setViewportSize({ width: lado, height: lado });
    await pagina.setContent(
      `<body style="margin:0;background:transparent"><div style="width:${lado}px;height:${lado}px;overflow:hidden;background:${cor};border-radius:${raio}">${desenho}</div></body>`,
    );
    await mkdir(dirname(arquivo), { recursive: true });
    await pagina.screenshot({ path: arquivo, omitBackground: forma !== 'cheio' });
  }

  for (const [densidade, escala] of Object.entries(DENSIDADES)) {
    const pasta = `${res}/mipmap-${densidade}`;
    await gravar(`${pasta}/ic_launcher_foreground.png`, 108 * escala, 'livre');
    await gravar(`${pasta}/ic_launcher.png`, 48 * escala, 'cantos');
    await gravar(`${pasta}/ic_launcher_round.png`, 48 * escala, 'circulo');
  }
  // 288 dp em xxhdpi; o sistema mostra o círculo central de 192 dp, que contém a zona segura
  await gravar(`${res}/drawable-xxhdpi/splash_icone.png`, 864, 'livre');
  await gravar(`${raiz}docs/loja/icone-512.png`, 512, 'cheio');
} finally {
  await navegador.close();
}
