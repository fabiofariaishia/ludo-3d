/**
 * Renderiza cada receita num OfflineAudioContext do Chrome instalado e mede o som.
 * Uso: node tests/efeitos/medir-audio.mjs
 */
import { chromium } from 'playwright';
import { createServer } from 'vite';

const servidor = await createServer({ server: { port: 0 }, logLevel: 'error' });
await servidor.listen();
const navegador = await chromium.launch({ channel: 'chrome' });
let falhas = [];
try {
  const pagina = await navegador.newPage();
  await pagina.goto(`${servidor.resolvedUrls.local[0]}src/efeitos/demo.html`);
  const medidas = await pagina.evaluate(async () => {
    const { receita } = await import('/src/efeitos/receitas.ts');
    const { criarSaida, tocarCamadas } = await import('/src/efeitos/sintese.ts');
    const TAXA = 48000;
    // o compressor do Chrome precisa de um instante para assentar; no jogo o contexto já está em uso
    const COMECO = 0.2;

    async function medir(rotulo, listas) {
      const contexto = new OfflineAudioContext(1, TAXA * 3, TAXA);
      const saida = criarSaida(contexto);
      contexto.suspend(COMECO).then(() => {
        for (const camadas of listas) tocarCamadas(contexto, saida, camadas, () => {});
        contexto.resume();
      });
      const amostras = (await contexto.startRendering()).getChannelData(0);
      let pico = 0;
      let ultima = 0;
      let saturadas = 0;
      let salto = 0;
      amostras.forEach((a, i) => {
        const modulo = Math.abs(a);
        pico = Math.max(pico, modulo);
        if (modulo >= 0.999) saturadas++;
        if (modulo > 0.001) ultima = i;
        if (i) salto = Math.max(salto, Math.abs(a - amostras[i - 1]));
      });
      // janela de 50 ms mais forte: aproxima o volume percebido de sons curtos
      const janela = TAXA * 0.05;
      let soma = 0;
      let maior = 0;
      amostras.forEach((a, i) => {
        soma += a * a - (i >= janela ? amostras[i - janela] ** 2 : 0);
        maior = Math.max(maior, soma);
      });
      return {
        rotulo,
        duracao: ultima / TAXA - COMECO,
        prevista: Math.max(...listas.flat().map((c) => c.inicio + c.duracao)),
        pico,
        rms: 10 * Math.log10(maior / janela),
        saturadas,
        salto,
        inicio: Math.abs(amostras[0]),
        fim: Math.abs(amostras.at(-1)),
      };
    }

    const casos = [
      ['dado 850 ms', 'dado', 850], ['dado 1275 ms', 'dado', 1275], ['dado 382 ms', 'dado', 382],
      ['passo (1a casa)', 'passo', 0], ['passo (13a casa)', 'passo', 12], ['saida', 'saida'],
      ['captura', 'captura'], ['casaSegura', 'casaSegura'], ['chegada', 'chegada'], ['suaVez', 'suaVez'],
      ['terceiroSeis', 'terceiroSeis'], ['toque', 'toque'], ['vitoria', 'vitoria'],
    ];
    const resultado = [];
    for (const [rotulo, nome, p] of casos) resultado.push(await medir(rotulo, [receita(nome, p)]));
    // pior caso: o limite de vozes todo ocupado pelos sons mais cheios, no mesmo instante
    resultado.push(await medir('pior caso: 6x vitoria', Array(6).fill(receita('vitoria'))));
    resultado.push(await medir('pior caso: 6x captura', Array(6).fill(receita('captura'))));
    return resultado;
  });

  console.log('som                       duração  pico   RMS 50 ms');
  for (const m of medidas) {
    console.log(`${m.rotulo.padEnd(25)} ${m.duracao.toFixed(2)} s   ${m.pico.toFixed(3)}  ${m.rms.toFixed(1)} dBFS`);
    const sozinho = !m.rotulo.startsWith('pior');
    const falha = (motivo) => falhas.push(`${m.rotulo}: ${motivo}`);
    if (m.pico >= 1 || m.saturadas) falha('saturou');
    if (m.pico < 0.05) falha('silêncio');
    if (m.inicio > 0.001 || m.fim > 0.001) falha('não começa ou não termina em zero');
    if (sozinho && Math.abs(m.duracao - m.prevista) > 0.12) falha(`duração prevista ${m.prevista.toFixed(2)} s`);
    if (sozinho && (m.rms < -24 || m.rms > -12)) falha('volume fora de -24 a -12 dBFS');
  }
} finally {
  await navegador.close();
  await servidor.close();
}
console.log(falhas.length ? `FALHOU\n${falhas.join('\n')}` : 'TUDO CERTO');
process.exitCode = falhas.length ? 1 : 0;
