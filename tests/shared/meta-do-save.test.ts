import { expect, it } from 'vitest';
import { criarPartida } from '../../src/engine/motor';
import { validarEstado } from '../../src/engine/validar';
import { REGRAS_PADRAO, type ConfigPartida, type Modo } from '../../src/shared/config';

const conferir = (modo: Modo, noCentro: number) => {
  const config: ConfigPartida = {
    participantes: [
      { cor: 'vermelho', nome: 'Ana', avatar: '', tipo: 'humano' },
      { cor: 'amarelo', nome: 'Robô', avatar: '', tipo: 'maquina', nivel: 'medio' },
    ],
    regras: REGRAS_PADRAO[modo],
  };
  const estado = criarPartida(['vermelho', 'amarelo'], config.regras, 1);
  estado.jogadores[1]!.peoes = [0, 1, 2, 3].map((i) => (i < noCentro ? 56 : 0));
  return validarEstado(config, estado) !== null;
};

it('o save é recusado quando alguém já alcançou a meta do modo', () => {
  expect([1, 2].map((n) => conferir('rapido', n))).toEqual([true, false]);
  expect([2, 3, 4].map((n) => conferir('classico', n))).toEqual([true, true, false]);
});
