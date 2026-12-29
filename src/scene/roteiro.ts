import { BASE } from '../engine/tabuleiro';
import type { Evento } from '../engine/tipos';

export type Moveu = Extract<Evento, { tipo: 'moveu' }>;
export type Capturou = Extract<Evento, { tipo: 'capturou' }>;
export type Chegou = Extract<Evento, { tipo: 'chegou' }>;

/** Sons da jogada, chamados no tempo da animação. */
export interface Aviso {
  evento: (e: Evento) => void;
  passo: () => void;
}

/** As animações que a cena sabe fazer. */
export interface Palco {
  caminhar(e: Moveu, pousou: (progresso: number) => void): Promise<void>;
  capturar(e: Capturou): Promise<void>;
  chegar(e: Chegou): void;
}

/**
 * Passa os eventos de um movimento para o palco, um de cada vez, e avisa o som no momento certo:
 * "moveu" ao terminar o caminho, "capturou" no início da queda e "chegou" depois do caminho.
 * A vitória fica para quem chama a comemoração.
 */
export async function encenarJogada(eventos: Evento[], palco: Palco, aviso: Aviso): Promise<void> {
  for (const evento of eventos) {
    if (evento.tipo === 'moveu') {
      await palco.caminhar(evento, () => {
        if (evento.de !== BASE) aviso.passo();
      });
      aviso.evento(evento);
    } else if (evento.tipo === 'capturou') {
      aviso.evento(evento);
      await palco.capturar(evento);
    } else if (evento.tipo === 'chegou') {
      aviso.evento(evento);
      palco.chegar(evento);
    }
  }
}
