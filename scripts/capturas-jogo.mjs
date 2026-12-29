/**
 * Capturas da partida no Chrome instalado: `node scripts/capturas-jogo.mjs`.
 * Sobe o Vite em modo de desenvolvimento, confere o console e grava docs/piloto/*.png.
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = fileURLToPath(new URL('../docs/piloto/', import.meta.url));

const config = {
  participantes: [
    { cor: 'vermelho', nome: 'Marina', avatar: '🦊', tipo: 'humano' },
    { cor: 'verde', nome: 'Robô Verde', avatar: '🤖', tipo: 'maquina', nivel: 'medio' },
    { cor: 'amarelo', nome: 'Bento', avatar: '🐼', tipo: 'humano' },
    { cor: 'azul', nome: 'Robô Azul', avatar: '🤖', tipo: 'maquina', nivel: 'dificil' },
  ],
  regras: { modo: 'classico', sairComUm: false, bloqueio: false, bonus: false },
  semente: 2026,
};

const TELAS = {
  telefone: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  tablet: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true },
  // medidas em px CSS do tablet-alvo (2560 x 1600)
  'redmi-deitado': { viewport: { width: 1138, height: 711 }, deviceScaleFactor: 2.25, hasTouch: true, isMobile: true },
  'redmi-em-pe': { viewport: { width: 711, height: 1138 }, deviceScaleFactor: 2.25, hasTouch: true, isMobile: true },
};

await mkdir(saida, { recursive: true });
const servidor = await createServer({
  root: raiz,
  logLevel: 'warn',
  // pré-empacota só o que a partida usa
  optimizeDeps: { entries: ['jogo.html'] },
  server: { port: 0, host: '127.0.0.1' },
});
await servidor.listen();
const endereco = `${servidor.resolvedUrls.local[0]}jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
const navegador = await chromium.launch({ channel: 'chrome' });
const erros = [];

async function abrir(tela, extra = '') {
  const contexto = await navegador.newContext(TELAS[tela]);
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(30000);
  pagina.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') erros.push(`${tela}: [${m.type()}] ${m.text()}`);
  });
  pagina.on('pageerror', (e) => erros.push(`${tela}: ${e.message}`));
  await pagina.goto(endereco + extra, { waitUntil: 'networkidle' });
  return pagina;
}

async function foto(pagina, nome) {
  await pagina.screenshot({ path: `${saida}${nome}.png` });
  console.log(`gravada ${nome}.png`);
}

/** O botão do dado fica habilitado quando é a vez de um humano lançar. */
const vezDoHumano = (pagina) => pagina.waitForSelector('#lancar:enabled');
const escolhendo = (pagina) =>
  pagina.waitForFunction(() => document.querySelector('#mensagem').textContent.includes('escolha'));

try {
  const fotografar = async (tela) => {
    let pagina = await abrir(tela);
    await vezDoHumano(pagina);
    await foto(pagina, `${tela}-inicio`);
    // lança pelo botão (que pulsa, por isso o force) e espera voltar a vez de um humano
    await pagina.tap('#lancar', { force: true });
    await pagina.waitForFunction(() => /tirou/i.test(document.querySelector('#mensagem').textContent));
    await vezDoHumano(pagina);
    await pagina.context().close();

    pagina = await abrir(tela, '&pular=260');
    await escolhendo(pagina);
    await foto(pagina, `${tela}-meio`);
    await pagina.context().close();

    pagina = await abrir(tela, '&pular=fim');
    await pagina.waitForSelector('#janela:not([hidden])');
    await foto(pagina, `${tela}-fim`);
    await pagina.context().close();
  };
  // as telas são independentes: duas por vez, para não sobrecarregar a máquina
  const nomes = Object.keys(TELAS);
  for (let i = 0; i < nomes.length; i += 2) await Promise.all(nomes.slice(i, i + 2).map(fotografar));
} finally {
  await navegador.close();
  await servidor.close();
}

if (erros.length) {
  console.error(`Erros ou avisos no console:\n${erros.join('\n')}`);
  process.exitCode = 1;
} else console.log('Capturas gravadas em docs/piloto/, sem erros no console.');
