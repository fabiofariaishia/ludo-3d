/**
 * Oráculo independente das regras, escrito a partir de docs/decisoes.md e
 * src/shared/config.ts, antes de ler o motor. Não importa nada de src/.
 * Assento i: 0 vermelho, 1 verde, 2 amarelo, 3 azul; saída na casa 13 * i.
 */
export interface RegrasO { sairComUm: boolean; bloqueio: boolean; bonus: boolean }
export interface EstadoO {
  regras: RegrasO;
  /** Assentos em jogo, na ordem dos turnos. */
  ativos: number[];
  /** Progresso dos 4 peões por assento: -1 base, 0..50 pista, 51..55 reta, 56 centro. */
  pos: Record<number, number[]>;
  vez: number;
  /** Seis seguidos já tirados na vez atual. */
  seis: number;
  vencedor: number | null;
  /** Peões que é preciso levar ao centro: 4 no clássico, 2 no rápido (decisoes.md). */
  meta: number;
}
export interface PassoO {
  estado: EstadoO;
  capturas: { assento: number; peao: number }[];
  chegou: boolean;
  terceiroSeis: boolean;
}
export const SEGURAS = [0, 8, 13, 21, 26, 34, 39, 47];

export const casaDe = (assento: number, p: number): number | null =>
  p >= 0 && p <= 50 ? (assento * 13 + p) % 52 : null;

export function novoO(ativos: number[], rapido: boolean, regras: RegrasO, vez: number): EstadoO {
  const pos: Record<number, number[]> = {};
  for (const a of ativos) pos[a] = rapido ? [0, 0, -1, -1] : [-1, -1, -1, -1];
  return { regras, ativos, pos, vez, seis: 0, vencedor: null, meta: rapido ? 2 : 4 };
}

/** Lacuna: a decisão não diz se o bloqueio vale para o próprio dono. Aqui, só para os adversários. */
function haBloqueioAlheio(e: EstadoO, assento: number, casa: number): boolean {
  return e.ativos.some((a) => a !== assento && e.pos[a]!.filter((p) => casaDe(a, p) === casa).length >= 2);
}

export function legaisO(e: EstadoO, dado: number): number[] {
  if (e.vencedor !== null) return [];
  if (dado === 6 && e.seis === 2) return [];
  const saida: number[] = [];
  for (let i = 0; i < 4; i++) {
    const p = e.pos[e.vez]![i]!;
    if (p === 56) continue;
    if (p === -1) {
      if (dado !== 6 && !(dado === 1 && e.regras.sairComUm)) continue;
      if (e.regras.bloqueio && haBloqueioAlheio(e, e.vez, casaDe(e.vez, 0)!)) continue;
      saida.push(i);
      continue;
    }
    if (p + dado > 56) continue;
    let livre = true;
    if (e.regras.bloqueio)
      for (let q = p + 1; q <= p + dado; q++) {
        const c = casaDe(e.vez, q);
        if (c !== null && haBloqueioAlheio(e, e.vez, c)) livre = false;
      }
    if (livre) saida.push(i);
  }
  return saida;
}

function proximo(e: EstadoO): number {
  return e.ativos[(e.ativos.indexOf(e.vez) + 1) % e.ativos.length]!;
}

export function passoO(antes: EstadoO, dado: number, peao: number | null): PassoO {
  const e: EstadoO = structuredClone(antes);
  const r: PassoO = { estado: e, capturas: [], chegou: false, terceiroSeis: false };
  if (dado === 6 && e.seis === 2) {
    r.terceiroSeis = true;
    e.vez = proximo(e);
    e.seis = 0;
    return r;
  }
  if (peao !== null) {
    const p = e.pos[e.vez]![peao]!;
    const novo = p === -1 ? 0 : p + dado;
    e.pos[e.vez]![peao] = novo;
    r.chegou = novo === 56;
    const casa = casaDe(e.vez, novo);
    if (casa !== null && !SEGURAS.includes(casa))
      for (const a of e.ativos)
        if (a !== e.vez)
          e.pos[a]!.forEach((q, i) => {
            if (casaDe(a, q) === casa) {
              e.pos[a]![i] = -1;
              r.capturas.push({ assento: a, peao: i });
            }
          });
    if (e.pos[e.vez]!.filter((q) => q === 56).length >= e.meta) {
      e.vencedor = e.vez;
      return r;
    }
  }
  const premio = e.regras.bonus && (r.capturas.length > 0 || r.chegou);
  if (dado === 6) e.seis += 1;
  else e.seis = 0;
  if (dado !== 6 && !premio) e.vez = proximo(e);
  return r;
}
