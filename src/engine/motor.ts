/**
 * Motor de regras do Ludo. Puro: sem tela, sem relógio e sem Math.random.
 * Cada ação recebe um estado e devolve um estado novo mais os eventos ocorridos.
 */
import { CORES, type Cor, type Regras } from '../shared/config';
import { sortear, sortearDado } from './aleatorio';
import { BASE, casaDaPista, casaSegura, CENTRO } from './tabuleiro';
import type { Acao, EstadoJogo, Evento, Jogada, JogadorEstado, Resultado } from './tipos';

export const PEOES_POR_JOGADOR = 4;

/** Quantos peões é preciso levar ao centro para vencer. */
export function peoesParaVencer(regras: Regras): number {
  return regras.modo === 'rapido' ? 2 : PEOES_POR_JOGADOR;
}

export function criarPartida(cores: readonly Cor[], regras: Regras, semente: number): EstadoJogo {
  const assentos = CORES.filter((cor) => cores.includes(cor));
  if (assentos.length < 2 || assentos.length !== cores.length) {
    throw new Error('A partida precisa de 2 a 4 cores diferentes.');
  }
  // No modo rápido, dois peões já começam na casa de saída.
  const naSaida = regras.modo === 'rapido' ? 2 : 0;
  return {
    regras: { ...regras },
    jogadores: assentos.map((cor) => ({
      cor,
      peoes: Array.from({ length: PEOES_POR_JOGADOR }, (_, i) => (i < naSaida ? 0 : BASE)),
    })),
    vez: 0,
    fase: 'rolar',
    dado: null,
    seisSeguidos: 0,
    semente: semente >>> 0,
    vencedor: null,
    lancamentos: 0,
  };
}

/** Sorteia quem começa a partir da própria semente. Usar só numa partida recém-criada. */
export function sortearPrimeiro(estado: EstadoJogo): EstadoJogo {
  const { valor, semente } = sortear(estado.semente);
  return { ...estado, vez: Math.floor(valor * estado.jogadores.length), semente };
}

/** Há dois ou mais peões de um adversário de `cor` na casa da pista? */
function casaBloqueada(estado: EstadoJogo, cor: Cor, casa: number): boolean {
  return estado.jogadores.some(
    (j) => j.cor !== cor && j.peoes.filter((p) => casaDaPista(j.cor, p) === casa).length >= 2,
  );
}

function avaliar(estado: EstadoJogo, jogador: JogadorEstado, peao: number, dado: number): Jogada | null {
  const { regras } = estado;
  const de = jogador.peoes[peao]!;
  let para: number;
  if (de === BASE) {
    if (dado !== 6 && !(regras.sairComUm && dado === 1)) return null;
    para = 0;
  } else {
    para = de + dado;
    if (de === CENTRO || para > CENTRO) return null;
  }

  if (regras.bloqueio) {
    for (let p = de === BASE ? 0 : de + 1; p <= para; p++) {
      const casa = casaDaPista(jogador.cor, p);
      if (casa !== null && casaBloqueada(estado, jogador.cor, casa)) return null;
    }
  }

  const capturas: Jogada['capturas'] = [];
  const destino = casaDaPista(jogador.cor, para);
  if (destino !== null && !casaSegura(destino)) {
    for (const outro of estado.jogadores) {
      if (outro.cor === jogador.cor) continue;
      outro.peoes.forEach((p, i) => {
        if (casaDaPista(outro.cor, p) === destino) capturas.push({ cor: outro.cor, peao: i });
      });
    }
  }
  return { peao, de, para, capturas };
}

/** Jogadas possíveis com o dado sorteado (vazio fora da fase de mover). */
export function jogadasLegais(estado: EstadoJogo): Jogada[] {
  if (estado.fase !== 'mover' || estado.dado === null) return [];
  const jogador = estado.jogadores[estado.vez]!;
  return jogador.peoes.flatMap((_, i) => avaliar(estado, jogador, i, estado.dado!) ?? []);
}

/** Fecha a jogada: o mesmo jogador lança de novo ou a vez passa. */
function encerrar(estado: EstadoJogo, eventos: Evento[], motivo: 'seis' | 'captura' | 'chegada' | null): void {
  const { cor } = estado.jogadores[estado.vez]!;
  estado.fase = 'rolar';
  estado.dado = null;
  if (motivo) {
    eventos.push({ tipo: 'jogaDeNovo', cor, motivo });
    return;
  }
  eventos.push({ tipo: 'passouVez', cor });
  estado.vez = (estado.vez + 1) % estado.jogadores.length;
  estado.seisSeguidos = 0;
}

export function aplicar(anterior: EstadoJogo, acao: Acao): Resultado {
  if (anterior.fase === 'fim') throw new Error('A partida já terminou.');
  if (acao.tipo !== 'rolar' && acao.tipo !== 'mover') throw new Error('Ação desconhecida.');
  if (acao.tipo !== anterior.fase) throw new Error(`Ação "${acao.tipo}" fora de hora.`);

  const estado: EstadoJogo = {
    ...anterior,
    jogadores: anterior.jogadores.map((j) => ({ cor: j.cor, peoes: [...j.peoes] })),
  };
  const eventos: Evento[] = [];
  const jogador = estado.jogadores[estado.vez]!;
  const { cor } = jogador;

  if (acao.tipo === 'rolar') {
    const { valor, semente } = sortearDado(estado.semente);
    estado.semente = semente;
    estado.lancamentos++;
    estado.seisSeguidos = valor === 6 ? estado.seisSeguidos + 1 : 0;
    eventos.push({ tipo: 'rolou', cor, valor });
    if (estado.seisSeguidos >= 3) {
      eventos.push({ tipo: 'terceiroSeis', cor });
      encerrar(estado, eventos, null);
    } else {
      estado.fase = 'mover';
      estado.dado = valor;
      if (jogadasLegais(estado).length === 0) {
        eventos.push({ tipo: 'semJogada', cor });
        encerrar(estado, eventos, valor === 6 ? 'seis' : null);
      }
    }
    return { estado, eventos };
  }

  const jogada = jogadasLegais(estado).find((j) => j.peao === acao.peao);
  if (!jogada) throw new Error(`O peão ${acao.peao} não pode se mover.`);
  const { peao, de, para, capturas } = jogada;
  const caminho = de === BASE ? [0] : Array.from({ length: para - de }, (_, i) => de + i + 1);
  jogador.peoes[peao] = para;
  eventos.push({ tipo: 'moveu', cor, peao, de, para, caminho });
  for (const c of capturas) {
    const vitima = estado.jogadores.find((j) => j.cor === c.cor)!;
    eventos.push({ tipo: 'capturou', cor, vitima: c.cor, peao: c.peao, de: vitima.peoes[c.peao]! });
    vitima.peoes[c.peao] = BASE;
  }
  if (para === CENTRO) eventos.push({ tipo: 'chegou', cor, peao });

  if (jogador.peoes.filter((p) => p === CENTRO).length >= peoesParaVencer(estado.regras)) {
    estado.fase = 'fim';
    estado.dado = null;
    estado.vencedor = cor;
    eventos.push({ tipo: 'venceu', cor });
  } else {
    const bonus = !estado.regras.bonus ? null : capturas.length > 0 ? 'captura' : para === CENTRO ? 'chegada' : null;
    encerrar(estado, eventos, estado.dado === 6 ? 'seis' : bonus);
  }
  return { estado, eventos };
}
