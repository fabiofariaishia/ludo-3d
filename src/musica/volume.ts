/** Do controle (0 a 100) ao ganho: a curva quadrática acompanha melhor o ouvido que a reta. */
export const ganhoDaMusica = (volume: number): number => (volume / 100) ** 2;

/** Nos efeitos, 80% (o padrão) vale o volume que o jogo sempre teve. */
export const ganhoDosEfeitos = (volume: number): number => (volume / 80) ** 2;

export const normalizarVolume = (valor: unknown, padrao: number): number =>
  typeof valor === 'number' && Number.isFinite(valor) ? Math.round(Math.min(100, Math.max(0, valor))) : padrao;
