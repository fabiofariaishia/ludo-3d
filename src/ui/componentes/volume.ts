/** Controle deslizante de volume, das telas e do tabuleiro. */
import '../estilo/volume.css';
import { h } from '../dom';

export interface ControleDeVolume {
  el: HTMLElement;
  definir(volume: number): void;
}

/** `aoSoltar`: quando o dedo sai do controle, para dar uma amostra do som. */
export function controleDeVolume(rotulo: string, volume: number, aoMudar: (volume: number) => void, aoSoltar?: () => void): ControleDeVolume {
  const numero = h('span', { 'aria-hidden': 'true' });
  const trilho: HTMLInputElement = h('input', {
    type: 'range', min: 0, max: 100, step: 1, 'aria-label': `Volume: ${rotulo}`,
    oninput: () => {
      numero.textContent = `${trilho.value}%`;
      aoMudar(Number(trilho.value));
    },
    onchange: () => aoSoltar?.(),
  });
  const definir = (v: number) => {
    trilho.value = String(v);
    numero.textContent = `${v}%`;
  };
  definir(volume);
  return { el: h('label', { class: 'volume' }, h('span', { class: 'volume-nome' }, h('b', {}, rotulo), numero), trilho), definir };
}
