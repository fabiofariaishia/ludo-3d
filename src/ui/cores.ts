import type { Cor } from '../shared/config';

/** Identificação de cada cor sem depender só da cor: nome e símbolo. */
export const NOME_COR: Record<Cor, string> = { vermelho: 'Vermelho', verde: 'Verde', amarelo: 'Amarelo', azul: 'Azul' };
export const SIMBOLO_COR: Record<Cor, string> = { vermelho: '●', verde: '▲', amarelo: '■', azul: '◆' };
export const HEX_COR: Record<Cor, string> = { vermelho: '#e8353b', verde: '#1fa855', amarelo: '#ffc21a', azul: '#2478e8' };
