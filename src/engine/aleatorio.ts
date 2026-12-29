/** Gerador com semente (mulberry32): devolve um número em [0, 1) e o próximo estado. */
export function sortear(semente: number): { valor: number; semente: number } {
  const proxima = (semente + 0x6d2b79f5) >>> 0;
  let t = proxima;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { valor: ((t ^ (t >>> 14)) >>> 0) / 4294967296, semente: proxima };
}

export function sortearDado(semente: number): { valor: number; semente: number } {
  const r = sortear(semente);
  return { valor: 1 + Math.floor(r.valor * 6), semente: r.semente };
}
