/** Mede o tamanho das partidas: `npx vite-node tests/medicao/duracao.ts [modo]`. Sem modo, mede os dois. */
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import { CORES, REGRAS_PADRAO, type Modo, type Nivel } from '../../src/shared/config';

const PARTIDAS = 1000;
const SEMENTE = 20261229;

function percentil(ordenado: number[], p: number): number {
  return ordenado[Math.min(ordenado.length - 1, Math.floor((p / 100) * ordenado.length))]!;
}

function resumo(valores: number[]) {
  const o = [...valores].sort((a, b) => a - b);
  const media = o.reduce((s, v) => s + v, 0) / o.length;
  return { media: Math.round(media), p10: percentil(o, 10), p50: percentil(o, 50), p90: percentil(o, 90), p99: percentil(o, 99) };
}

const pedido = process.argv.at(-1);
const modos: Modo[] = pedido === 'classico' || pedido === 'rapido' ? [pedido] : ['classico', 'rapido'];

for (const modo of modos) {
  for (const [jogadores, nivel] of [4, 2].flatMap((j) => (['facil', 'medio', 'dificil'] as Nivel[]).map((n) => [j, n] as const))) {
    const cores = jogadores === 4 ? CORES : (['vermelho', 'amarelo'] as const);
    const lancamentos: number[] = [];
    const movimentos: number[] = [];
    let casas = 0;
    let capturas = 0;
    let automaticos = 0;
    for (let n = 0; n < PARTIDAS; n++) {
      let e = criarPartida(cores, REGRAS_PADRAO[modo], SEMENTE + n);
      let moveu = 0;
      while (e.fase !== 'fim') {
        let resultado;
        if (e.fase === 'rolar') resultado = aplicar(e, { tipo: 'rolar' });
        else {
          if (new Set(jogadasLegais(e).map((j) => j.de)).size === 1) automaticos++;
          resultado = aplicar(e, { tipo: 'mover', peao: escolherJogada(e, nivel) });
          moveu++;
        }
        for (const ev of resultado.eventos) {
          if (ev.tipo === 'moveu') casas += ev.caminho.length;
          if (ev.tipo === 'capturou') capturas++;
        }
        e = resultado.estado;
      }
      lancamentos.push(e.lancamentos);
      movimentos.push(moveu);
    }
    const media = (v: number) => (v / PARTIDAS).toFixed(1);
    console.log(modo, jogadores, nivel, JSON.stringify({ lancamentos: resumo(lancamentos), movimentos: resumo(movimentos), casasPorPartida: media(casas), capturas: media(capturas), movimentosSemEscolha: media(automaticos) }));
  }
}
