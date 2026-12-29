// Percorre as telas por clique no Chrome instalado e grava docs/telas/*.png.
// Falha se houver erro no console, rolagem horizontal ou alvo de toque menor que 48 px.
import { mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = `${raiz}docs/telas`;

const MEDIDAS = {
  '412x915': { width: 412, height: 915 },
  '1280x800': { width: 1280, height: 800 },
  '915x412': { width: 915, height: 412 },
  '800x1280': { width: 800, height: 1280 },
};
/** Medidas extras em que só a tela inicial é conferida. */
const SO_INICIO = { '1280x752': { width: 1280, height: 752 }, '1024x640': { width: 1024, height: 640 } };
/** Tela densa, como a do Redmi Pad 2 (em 1x os acentos pequenos saem retos). */
const DENSIDADE = 2;
const COMPLETAS = new Set(['412x915', '1280x800']);

const problemas = [];
await mkdir(saida, { recursive: true });
/** `node scripts/capturas-telas.mjs 06 07` regrava só essas telas; sem argumentos, todas. */
const filtro = process.argv.slice(2);
const querida = (nome) => !filtro.length || filtro.some((f) => nome.startsWith(f));
for (const nome of await readdir(saida)) if (nome.endsWith('.png') && querida(nome)) await rm(`${saida}/${nome}`);

const servidor = await createServer({ root: raiz, logLevel: 'error', server: { port: 0 }, optimizeDeps: { entries: ['index.html'] } });
await servidor.listen();
const base = servidor.resolvedUrls.local[0];
const navegador = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });

try {
  // no máximo 3 páginas ao mesmo tempo
  const fila = [
    ...Object.entries(MEDIDAS).map(([medida, viewport]) => () => percorrer(medida, viewport)),
    ...Object.entries(SO_INICIO).map(([medida, viewport]) => () => percorrer(medida, viewport, true)),
  ];
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) await fila.shift()(); }));
} finally {
  await navegador.close();
  await servidor.close();
}

if (problemas.length) {
  console.error(`${problemas.length} problema(s):\n- ${[...new Set(problemas)].join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log('Fluxo completo sem erros no console, sem rolagem horizontal e com alvos de 48 px.');
}

async function percorrer(medida, viewport, soInicio = false) {
  const completa = COMPLETAS.has(medida);
  const contexto = await navegador.newContext({ viewport, deviceScaleFactor: DENSIDADE, hasTouch: true, locale: 'pt-BR' });
  const pagina = await contexto.newPage();
  pagina.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && problemas.push(`${medida} console: ${m.text()}`));
  pagina.on('pageerror', (e) => problemas.push(`${medida} exceção: ${e.message}`));
  // A partida é de outra frente: aqui basta conferir o endereço pedido.
  await pagina.route(/jogo\.html/, (rota) => rota.fulfill({ contentType: 'text/html', body: '<!doctype html><title>partida</title>' }));

  const conferir = async (nome) => {
    const achados = await pagina.evaluate(() => {
      const lista = [];
      if (document.documentElement.scrollWidth > window.innerWidth) lista.push('rolagem horizontal');
      const raizAtual = document.querySelector('dialog[open]') ?? document.querySelector('.camada') ?? document;
      for (const el of raizAtual.querySelectorAll('button, a, input')) {
        const { width, height } = el.getBoundingClientRect();
        if (width && (width < 47.5 || height < 47.5)) lista.push(`alvo ${Math.round(width)}x${Math.round(height)}: ${el.textContent || el.getAttribute('aria-label')}`);
      }
      for (const el of document.querySelectorAll('button, h1, h2, h3')) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) lista.push(`texto cortado: ${el.textContent}`);
      }
      return lista;
    });
    problemas.push(...achados.map((a) => `${medida} ${nome}: ${a}`));
  };

  const foto = async (nome, inteira = true) => {
    await pagina.evaluate(() => document.fonts.ready);
    await conferir(nome);
    if (!querida(`${nome}-${medida}`)) return;
    // Para mostrar o conteúdo inteiro, a janela cresce até a altura da página
    // (o rodapé fixo fica no fim, e não no meio da imagem).
    const altura = inteira ? await pagina.evaluate(() => document.documentElement.scrollHeight) : viewport.height;
    if (altura > viewport.height) await pagina.setViewportSize({ width: viewport.width, height: altura });
    await pagina.screenshot({ path: `${saida}/${nome}-${medida}.png`, animations: 'disabled' });
    if (altura > viewport.height) await pagina.setViewportSize(viewport);
  };
  const botao = (nome) => pagina.getByRole('button', { name: nome, exact: true });
  const voltar = () => pagina.getByRole('link', { name: 'Voltar ao início' }).click();
  const menu = (nome) => pagina.getByRole('link', { name: nome, exact: true }).click();

  await pagina.goto(base);
  await pagina.locator('.palco[data-pronta="sim"]').waitFor();
  const folga = Number(await pagina.locator('.palco').getAttribute('data-folga'));
  if (!(folga >= 8)) problemas.push(`${medida}: tabuleiro do início com folga de ${folga} px`);
  await foto('01-inicio', false);
  if (soInicio) return contexto.close();

  // Jogadores: cadastrar, editar, excluir e limite
  await menu('Jogadores');
  if (completa) await foto('02-jogadores-vazio');
  const cadastrar = async (nome) => {
    await pagina.getByRole('button', { name: 'Novo jogador' }).first().click();
    await pagina.getByLabel('Nome', { exact: true }).fill(nome);
    await botao('Salvar').click();
  };
  await pagina.getByRole('button', { name: 'Novo jogador' }).first().click();
  await botao('Salvar').click();
  assert.equal(await pagina.getByRole('alert').textContent(), 'Digite um nome.');
  await pagina.getByLabel('Nome', { exact: true }).fill('Ana');
  await pagina.getByRole('radio', { name: 'Azul' }).click();
  if (completa) await foto('03-jogadores-editor', false);
  await botao('Salvar').click();
  await cadastrar('<b>Beto</b>');
  await botao('Editar <b>Beto</b>').click();
  await pagina.getByLabel('Nome', { exact: true }).fill('Beto');
  await botao('Salvar').click();
  await cadastrar('Carolina Maria');
  await cadastrar('Davi');
  assert.equal(await pagina.getByRole('button', { name: 'Novo jogador' }).count(), 0, 'limite de 4');
  await foto('04-jogadores');
  await botao('Excluir Davi').click();
  if (completa) await foto('05-jogadores-excluir', false);
  await pagina.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
  assert.equal(await pagina.locator('.ficha').count(), 3);
  await pagina.reload();
  assert.equal(await pagina.locator('.ficha').count(), 3, 'jogadores persistem');
  await voltar();

  // Nova partida: nome digitado no cartão; cadastrado só por escolha
  await menu('Jogar');
  await foto('06-partida');
  await foto('06-partida-na-tela', false);
  // No fim da rolagem, nada fica atrás do botão.
  await pagina.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const coberto = await pagina.evaluate(() => {
    const barra = document.querySelector('.rodape');
    if (getComputedStyle(barra).position !== 'sticky') return 0;
    return document.querySelector('.regras-painel').getBoundingClientRect().bottom - barra.getBoundingClientRect().top;
  });
  if (coberto > 0) problemas.push(`${medida}: rodapé cobre ${coberto} px das regras no fim da rolagem`);
  await foto('06-partida-fim', false);
  await pagina.evaluate(() => window.scrollTo(0, 0));

  const campo = (cor) => pagina.getByRole('textbox', { name: `Seu nome, ${cor}` });
  await botao('Mais pessoas').click();
  assert.equal(await pagina.locator('.lugar-cartao.humano').count(), 2);
  await campo('vermelho').click();
  await campo('vermelho').pressSequentially('  Lia  ');
  await campo('vermelho').press('Enter');
  assert.equal(await campo('vermelho').inputValue(), 'Lia');

  // Teclado virtual simulado: a janela encolhe com o campo em foco.
  await campo('amarelo').click();
  await campo('amarelo').pressSequentially('Maria Fernanda Souza');
  const teclado = { '412x915': 380, '915x412': 210, '1280x800': 380, '800x1280': 420 }[medida];
  await pagina.setViewportSize({ width: viewport.width, height: viewport.height - teclado });
  for (const alvo of [campo('amarelo'), pagina.locator('[data-cor="amarelo"]').getByRole('button', { name: 'Confirmar nome' })]) {
    const caixa = await alvo.boundingBox();
    if (caixa.y < 0 || caixa.y + caixa.height > viewport.height - teclado) problemas.push(`${medida}: teclado cobre o campo ou o OK (y=${Math.round(caixa.y)})`);
    const livre = await alvo.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
    if (!livre) problemas.push(`${medida}: campo ou OK encoberto com o teclado aberto`);
  }
  await foto('07-partida-teclado', false);
  await pagina.locator('[data-cor="amarelo"]').getByRole('button', { name: 'Confirmar nome' }).click();
  await pagina.setViewportSize(viewport);
  assert.equal(await campo('amarelo').inputValue(), 'Maria Fernanda');

  // O nome fica ao mudar contagem, modo e regras.
  await botao('Menos pessoas').click();
  await botao('Mais pessoas').click();
  await pagina.getByRole('radio', { name: /Rápido/ }).click();
  await pagina.getByRole('switch', { name: /Bloqueio/ }).click();
  assert.equal(await campo('vermelho').inputValue(), 'Lia');
  assert.equal(await campo('amarelo').inputValue(), 'Maria Fernanda');
  await foto('08-partida-rapido');

  await pagina.locator('[data-cor="amarelo"]').getByRole('button', { name: 'Usar jogador cadastrado' }).click();
  await foto('07-partida-escolher', false);
  await pagina.getByRole('dialog').getByRole('button', { name: /Carolina/ }).click();
  assert.equal(await pagina.locator('[data-cor="amarelo"] .quem-joga b').textContent(), 'Carolina Maria');

  for (const cor of ['vermelho', 'verde', 'azul', 'amarelo']) await pagina.locator(`[data-cor="${cor}"]`).getByRole('radio', { name: 'Vazio' }).click();
  assert.equal(await botao('Começar partida').isDisabled(), true);
  if (completa) await foto('09-partida-invalida');
  await botao('Eu contra 3 robôs').click();
  await campo('vermelho').fill('Lia');
  await botao('Começar partida').click();
  await pagina.waitForURL(/jogo\.html\?config=/);
  const config = JSON.parse(new URL(pagina.url()).searchParams.get('config'));
  assert.equal(config.participantes.length, 4);
  assert.deepEqual(config.participantes.filter((p) => p.tipo === 'humano').map((p) => p.nome), ['Lia']);
  assert.deepEqual(config.regras, { modo: 'rapido', sairComUm: false, bloqueio: true, bonus: true });
  await pagina.goBack();
  await pagina.goto(`${base}#/`);

  // A última montagem volta ao reabrir o app, e o atalho mantém o nome.
  await pagina.reload();
  await menu('Jogar');
  assert.equal(await campo('vermelho').inputValue(), 'Lia');
  assert.equal(await pagina.getByRole('radio', { name: /Rápido/ }).getAttribute('aria-checked'), 'true');
  assert.equal(await pagina.getByRole('switch', { name: /Bloqueio/ }).getAttribute('aria-checked'), 'true');
  await botao('Mais pessoas').click();
  await botao('Eu contra 3 robôs').click();
  assert.equal(await campo('vermelho').inputValue(), 'Lia');
  await voltar();

  await menu('Como jogar');
  await foto('10-como-jogar');
  await pagina.getByRole('radio', { name: 'Rápido' }).click();
  if (completa) await foto('11-como-jogar-rapido');
  await voltar();

  await menu('Ajustes');
  await pagina.getByRole('switch', { name: /Som/ }).click();
  await pagina.getByRole('radio', { name: 'Rápida' }).click();
  await foto('12-ajustes');
  await pagina.reload();
  assert.equal(await pagina.getByRole('switch', { name: /Som/ }).getAttribute('aria-checked'), 'false', 'ajustes persistem');
  await voltar();

  await pagina.goto(`${base}#/pausa`);
  await foto('13-pausa', false);
  await botao('Sair').click();
  await pagina.getByRole('dialog', { name: 'Sair da partida?' }).getByRole('button', { name: 'Cancelar' }).click();
  await botao('Continuar').click();
  await pagina.getByRole('dialog', { name: 'Resultado da partida' }).waitFor();
  await foto('14-resultado', false);
  await botao('Menu').click();
  await pagina.waitForURL(/#\/$/);

  await contexto.close();
}
