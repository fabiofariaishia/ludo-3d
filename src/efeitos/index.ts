/** Sons e vibração. Falha de áudio nunca interrompe a partida. */
import { ganhoDosEfeitos } from '../musica/volume';
import { BASE, casaDaPista, casaSegura } from '../engine/tabuleiro';
import type { Evento } from '../engine/tipos';
import { receita, type Camada, type NomeDoSom } from './receitas';
import { criarSaida, tocarCamadas, VOLUME_MESTRE, type Voz } from './sintese';
import type { Efeitos, Impacto, OpcoesEfeitos, Vibrar } from './tipos';

export type { Efeitos, Impacto, OpcoesEfeitos, Vibrar, ContextoDoEvento } from './tipos';

export const MAX_VOZES = 6;

/** Milissegundos para `navigator.vibrate`. */
const PADROES: Record<Impacto, number | number[]> = { leve: 20, media: 45, forte: [60, 40, 90] };

const vibrarNoNavegador: Vibrar = (impacto) => {
  navigator.vibrate?.(PADROES[impacto]);
};

// no toque, o navegador só libera o áudio no `pointerup`; no mouse, já no `pointerdown`
const GESTOS = ['pointerdown', 'pointerup', 'keydown'];

function somDoEvento(evento: Evento): NomeDoSom | null {
  switch (evento.tipo) {
    case 'rolou':
      return 'dado';
    case 'moveu': {
      if (evento.de === BASE) return 'saida';
      const casa = casaDaPista(evento.cor, evento.para);
      return casa !== null && casaSegura(casa) ? 'casaSegura' : null;
    }
    case 'capturou':
      return 'captura';
    case 'chegou':
      return 'chegada';
    case 'terceiroSeis':
      return 'terceiroSeis';
    case 'venceu':
      return 'vitoria';
    default:
      return null;
  }
}

export function criarEfeitos(opcoes: OpcoesEfeitos = {}): Efeitos {
  const vibrar = opcoes.vibrar ? opcoes.vibrar.bind(opcoes) : vibrarNoNavegador;
  const criarContexto = opcoes.criarContexto ?? (() => new AudioContext());
  const alvo = opcoes.alvoDeDesbloqueio ?? (typeof window === 'undefined' ? null : window);
  let ajustes = { som: true, vibracao: true, volumeEfeitos: 80 };
  let suspenso = false;
  let audio: { contexto: AudioContext; saida: GainNode } | null = null;
  const volume = () => VOLUME_MESTRE * ganhoDosEfeitos(ajustes.volumeEfeitos);
  const vozes: Voz[] = [];
  let casa = 0;

  const ignorar = () => {};

  /** Contexto pronto para uso, criado sob demanda; `null` com som desligado ou em segundo plano. */
  function ligar() {
    if (!ajustes.som || suspenso) return null;
    try {
      if (!audio || audio.contexto.state === 'closed') {
        const contexto = criarContexto();
        const saida = criarSaida(contexto);
        saida.gain.value = volume();
        audio = { contexto, saida };
      }
      if (audio.contexto.state !== 'running') audio.contexto.resume().catch(ignorar);
      return audio;
    } catch {
      return null;
    }
  }

  /** `noGesto`: o pedido vem de um toque, então o contexto está sendo liberado agora. */
  function tocar(camadas: () => Camada[], noGesto = false): void {
    const pronto = ligar();
    // com o contexto parado, os sons ficariam na fila e sairiam todos juntos depois
    if (!pronto || (!noGesto && pronto.contexto.state !== 'running')) return;
    try {
      while (vozes.length >= MAX_VOZES) vozes.shift()!.parar();
      const voz: Voz = tocarCamadas(pronto.contexto, pronto.saida, camadas(), () => {
        const i = vozes.indexOf(voz);
        if (i >= 0) vozes.splice(i, 1);
      });
      vozes.push(voz);
    } catch {
      // sem som, a partida segue
    }
  }

  function calar(): void {
    for (const voz of vozes.splice(0)) {
      try {
        voz.parar();
      } catch {
        // voz já encerrada
      }
    }
  }

  function tremer(impacto: Impacto): void {
    if (!ajustes.vibracao || suspenso) return;
    try {
      void Promise.resolve(vibrar(impacto)).catch(ignorar);
    } catch {
      // aparelho sem vibração
    }
  }

  for (const gesto of GESTOS) alvo?.addEventListener(gesto, ligar, { capture: true, passive: true });

  return {
    definir(novos) {
      const antes = ajustes.volumeEfeitos;
      ajustes = { som: novos.som, vibracao: novos.vibracao, volumeEfeitos: novos.volumeEfeitos ?? antes };
      if (audio && ajustes.volumeEfeitos !== antes) audio.saida.gain.setTargetAtTime(volume(), audio.contexto.currentTime, 0.05);
      if (!ajustes.som) calar();
    },
    evento(evento, { humano, duracaoMs }) {
      if (evento.tipo === 'rolou' || evento.tipo === 'moveu') casa = 0;
      const som = somDoEvento(evento);
      if (som) tocar(() => receita(som, som === 'dado' ? duracaoMs : undefined));
      if (!humano) return;
      if (evento.tipo === 'capturou') tremer('media');
      else if (evento.tipo === 'venceu') tremer('forte');
    },
    passo() {
      const atual = casa++;
      tocar(() => receita('passo', atual));
    },
    toque() {
      tocar(() => receita('toque'), true);
    },
    suaVez() {
      casa = 0;
      tocar(() => receita('suaVez'));
      tremer('leve');
    },
    suspender() {
      suspenso = true;
      calar();
      try {
        audio?.contexto.suspend().catch(ignorar);
      } catch {
        // contexto já fechado
      }
    },
    retomar() {
      suspenso = false;
      if (audio) ligar();
    },
  };
}
