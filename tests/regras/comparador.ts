/** Roda partidas no motor e no oráculo lado a lado e conta os casos raros. */
import { escolherJogada } from '../../src/bot/bot';
import { aplicar, criarPartida, jogadasLegais } from '../../src/engine/motor';
import type { EstadoJogo } from '../../src/engine/tipos';
import { CORES, type Modo, type Nivel, type Regras } from '../../src/shared/config';
import { casaDe, legaisO, novoO, passoO, SEGURAS, type EstadoO } from './oraculo';

export type Quem = 'aleatorio' | Nivel;
export type Contagem = Record<string, number>;
export const QUEM: Quem[] = ['aleatorio', 'facil', 'medio', 'dificil'];
/** Todos os conjuntos de 2, 3 e 4 cores, inclusive não vizinhas. */
export const MESAS = Array.from({ length: 16 }, (_, m) => [0, 1, 2, 3].filter((i) => m & (1 << i))).filter((a) => a.length >= 2);
export const OPCOES = Array.from({ length: 8 }, (_, m) => ({ sairComUm: !!(m & 1), bloqueio: !!(m & 2), bonus: !!(m & 4) }));

export function gerador(s: number): () => number {
  let x = (s * 2654435761 + 12345) >>> 0 || 1;
  return () => {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    return x / 4294967296;
  };
}

export function falha(texto: string, detalhes: unknown): never {
  throw new Error(`${texto}\n${JSON.stringify(detalhes)}`);
}

function igual(m: EstadoJogo, o: EstadoO, onde: unknown): void {
  const j = m.jogadores;
  if (j.length !== o.ativos.length) falha('número de jogadores', onde);
  for (let k = 0; k < j.length; k++) {
    if (j[k]!.cor !== CORES[o.ativos[k]!]) falha('ordem dos assentos', onde);
    for (let i = 0; i < 4; i++) if (j[k]!.peoes[i] !== o.pos[o.ativos[k]!]![i]) falha('posição dos peões', { onde, m, o });
  }
  if (j[m.vez]!.cor !== CORES[o.vez]) falha('quem joga em seguida', { onde, m, o });
  if ((m.vencedor === null ? null : CORES.indexOf(m.vencedor)) !== o.vencedor) falha('vitória', { onde, m, o });
  if ((m.fase === 'fim') !== (o.vencedor !== null)) falha('fim', { onde, m, o });
  if (m.fase !== 'fim' && m.seisSeguidos !== o.seis) falha('contador de seis', { onde, m, o });
}

const soma = (c: Contagem, k: string) => (c[k] = (c[k] ?? 0) + 1);

/** Casos vistos a partir do estado anterior, com lógica do lado do oráculo. */
function contar(c: Contagem, a: EstadoO, dado: number, legais: number[], peao: number | null, r: ReturnType<typeof passoO>): void {
  const meus = a.pos[a.vez]!;
  const par = (casa: number | null, meu: boolean) =>
    casa !== null && a.ativos.some((x) => (x === a.vez) === meu && a.pos[x]!.filter((p) => casaDe(x, p) === casa).length >= 2);
  const adversario = (casa: number | null) =>
    casa !== null && a.ativos.some((x) => x !== a.vez && a.pos[x]!.some((p) => casaDe(x, p) === casa));
  if (r.terceiroSeis) { soma(c, 'terceiro 6 perde a vez'); return; }
  if (dado === 6 && !legais.length) soma(c, '6 sem jogada legal, lança de novo');
  if (dado !== 6 && !legais.length) soma(c, 'sem jogada, passa a vez');
  meus.forEach((p, i) => {
    if (p >= 0 && p < 56 && p + dado > 56) soma(c, 'chegada não exata recusada');
    if (!a.regras.bloqueio || legais.includes(i)) return;
    if (p === -1 && dado === 6) soma(c, 'bloqueio alheio na saída impede sair com 6');
    if (p === -1 && dado === 1 && a.regras.sairComUm) soma(c, 'bloqueio alheio na saída impede sair com 1');
    if (p < 0 || p + dado > 56) return;
    const fim = casaDe(a.vez, p + dado);
    soma(c, par(fim, false) ? 'bloqueio impede parar em cima' : 'bloqueio impede passar por cima');
    for (let q = p + 1; q <= p + dado; q++) {
      const casa = casaDe(a.vez, q);
      if (par(casa, false) && SEGURAS.includes(casa!)) soma(c, 'bloqueio em casa segura');
    }
    if (p + dado > 50) soma(c, 'bloqueio na pista impede entrar na reta');
  });
  if (peao === null) return;
  const de = meus[peao]!;
  const para = r.estado.pos[a.vez]![peao]!;
  const casa = casaDe(a.vez, para);
  if (de === -1) {
    soma(c, dado === 1 ? 'saiu da base com 1' : 'saiu da base com 6');
    if (adversario(casa)) soma(c, 'saiu da base sobre adversário, sem captura');
  }
  if (de <= 50 && para > 50) soma(c, 'volta completa e entrada na reta');
  if (de > 50 && para < 56) soma(c, 'andou dentro da reta');
  if (casa !== null && SEGURAS.includes(casa) && adversario(casa)) soma(c, 'casa segura com cores diferentes');
  for (let q = Math.max(de, -1) + 1; de >= 0 && q < para; q++) {
    if (adversario(casaDe(a.vez, q))) soma(c, 'passou por cima de adversário sem capturar');
    if (a.regras.bloqueio && par(casaDe(a.vez, q), true)) soma(c, 'passou pelo próprio bloqueio');
    if (q > 50 && meus.filter((p) => p === q).length >= 2) soma(c, 'passou por par próprio na reta');
  }
  if (a.regras.bloqueio && par(casa, true)) soma(c, 'parou no próprio bloqueio');
  if (para > 50 && para < 56 && meus.includes(para)) soma(c, 'dois peões na mesma casa da reta');
  if (r.capturas.length) soma(c, 'captura');
  if (r.capturas.length > 1) soma(c, 'captura de mais de um peão');
  if (r.chegou) soma(c, 'chegada ao centro');
  if (r.estado.vencedor !== null) {
    soma(c, 'vitória');
    if (a.regras.bonus) soma(c, 'último peão chega com bônus: vence');
    if (dado === 6) soma(c, 'vitória com 6');
    return;
  }
  if (a.regras.bonus) {
    if (r.capturas.length) soma(c, dado === 6 ? 'bônus de captura junto com 6' : 'bônus de captura');
    if (r.chegou) soma(c, dado === 6 ? 'bônus de chegada junto com 6' : 'bônus de chegada');
    if (dado !== 6 && a.seis > 0 && (r.capturas.length || r.chegou)) soma(c, 'bônus sem 6 zera a sequência de 6');
    if (dado === 6 && a.seis === 1 && (r.capturas.length || r.chegou)) soma(c, 'segundo 6 com bônus (3º 6 ainda perde a vez)');
  }
}

/** Lança e move no motor e no oráculo; devolve os dois estados novos. */
export function passo(
  m0: EstadoJogo, o0: EstadoO, escolher: (e: EstadoJogo, legais: number[]) => number, c: Contagem, onde: unknown,
): [EstadoJogo, EstadoO] {
  const lancou = aplicar(m0, { tipo: 'rolar' });
  const evento = lancou.eventos[0]!;
  const dado = evento.tipo === 'rolou' ? evento.valor : falha('sem lançamento', onde);
  const legais = legaisO(o0, dado);
  const doMotor = lancou.estado.fase === 'mover' ? jogadasLegais(lancou.estado) : [];
  if (doMotor.map((j) => j.peao).join() !== legais.join()) falha('jogadas legais', { onde, dado, o0, legais, doMotor });
  soma(c, 'lançamentos');
  soma(c, `dado ${dado}`);
  let m = lancou.estado;
  let peao: number | null = null;
  let capturas = '';
  if (legais.length) {
    peao = escolher(m, legais);
    if (!legais.includes(peao)) falha('escolha ilegal da máquina', { onde, dado, o0, peao });
    const moveu = aplicar(m, { tipo: 'mover', peao });
    m = moveu.estado;
    capturas = moveu.eventos.flatMap((e) => (e.tipo === 'capturou' ? [`${CORES.indexOf(e.vitima)}${e.peao}`] : [])).sort().join();
  }
  const r = passoO(o0, dado, peao);
  if (r.capturas.map((x) => `${x.assento}${x.peao}`).sort().join() !== capturas) falha('captura', { onde, dado, o0, peao, capturas, r });
  for (const x of r.capturas) if (SEGURAS.includes(casaDe(x.assento, o0.pos[x.assento]![x.peao]!)!)) falha('captura em casa segura', onde);
  igual(m, r.estado, { onde, dado, peao, o0 });
  contar(c, o0, dado, legais, peao, r);
  return [m, r.estado];
}

/** Devolve o controle ao Vitest, que derruba o teste se ficar 60 s sem resposta. */
export const respirar = () => new Promise<void>((ok) => setImmediate(ok));

/**
 * `parte` divide as mesas entre dois arquivos que rodam ao mesmo tempo. A semente vem da ordem geral,
 * então as duas partes juntas jogam exatamente as mesmas partidas de uma execução inteira.
 */
export async function compararPartidas(modo: Modo, porCombinacao: number, c: Contagem, parte: 0 | 1): Promise<number> {
  let partidas = 0;
  let jogadas = 0;
  for (const opcoes of OPCOES)
    for (const [i, mesa] of MESAS.entries()) {
      if (i % 2 !== parte) {
        partidas += QUEM.length * porCombinacao;
        continue;
      }
      await respirar();
      for (const quem of QUEM)
        for (let n = 0; n < porCombinacao; n++) {
          const semente = (partidas * 7919 + (modo === 'rapido' ? 1e9 : 1)) >>> 0;
          const regras: Regras = { modo, ...opcoes };
          const sorte = gerador(semente);
          let m = criarPartida(mesa.map((i) => CORES[i]!), regras, semente);
          let o = novoO(mesa, modo === 'rapido', opcoes, mesa[0]!);
          const onde = { regras, mesa, quem, semente };
          igual(m, o, onde);
          let k = 0;
          for (; m.fase !== 'fim' && k < 20000; k++)
            [m, o] = passo(m, o, (e, l) => (quem === 'aleatorio' ? l[Math.floor(sorte() * l.length)]! : escolherJogada(e, quem)), c, onde);
          if (m.fase !== 'fim') falha('partida sem fim', onde);
          partidas++;
          jogadas++;
        }
    }
  return jogadas;
}

export function mostrar(titulo: string, c: Contagem): void {
  console.log(`${titulo}\n` + Object.entries(c).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `  ${k}: ${v}`).join('\n'));
}

/** Casos que toda execução precisa ter exercitado. */
export const RAROS = [
  'terceiro 6 perde a vez', '6 sem jogada legal, lança de novo', 'chegada não exata recusada', 'saiu da base com 1',
  'bloqueio alheio na saída impede sair com 6', 'bloqueio alheio na saída impede sair com 1', 'bloqueio impede parar em cima',
  'bloqueio impede passar por cima', 'bloqueio em casa segura', 'bloqueio na pista impede entrar na reta',
  'saiu da base sobre adversário, sem captura', 'volta completa e entrada na reta', 'casa segura com cores diferentes',
  'passou por cima de adversário sem capturar', 'passou pelo próprio bloqueio', 'passou por par próprio na reta',
  'parou no próprio bloqueio', 'dois peões na mesma casa da reta', 'captura de mais de um peão',
  'último peão chega com bônus: vence', 'vitória com 6', 'bônus de captura', 'bônus de captura junto com 6',
  'bônus de chegada', 'bônus de chegada junto com 6', 'bônus sem 6 zera a sequência de 6',
  'segundo 6 com bônus (3º 6 ainda perde a vez)',
];
