/** A música de fundo. Falha de áudio ou de arquivo vira silêncio, nunca erro na partida. */
import { criarFila } from './escolha';
import { arquivoDaFaixa, FAIXAS, VARIAR } from './faixas';
import { ganhoDaMusica } from './volume';

export interface AjustesDaMusica {
  musica: boolean;
  /** Id de uma faixa ou `variar`. */
  faixa: string;
  volumeMusica: number;
}

export interface Posicao {
  faixa: string;
  segundos: number;
}

export interface Musica {
  definir(ajustes: AjustesDaMusica): void;
  /** O primeiro toque já veio. `forcado`: a página anterior já estava tocando. */
  liberar(forcado?: boolean): void;
  /** Um pouco mais baixa, para a comemoração. */
  abaixar(abaixada: boolean): void;
  suspender(): void;
  retomar(): void;
  encerrar(): void;
  posicao(): Posicao | null;
  /** Começa a próxima reprodução desta faixa no ponto dado. */
  continuarDe(posicao: Posicao): void;
}

export interface OpcoesMusica {
  criarContexto?: () => AudioContext;
  carregar?: (arquivo: string) => Promise<ArrayBuffer>;
  /** Onde ouvir os toques que liberam o áudio. Sem ele, só por `liberar`. */
  alvoDeDesbloqueio?: EventTarget | null;
  /** O navegador já aceita áudio? */
  tocada?: () => boolean;
  faixas?: readonly string[];
  aleatorio?: () => number;
}

const ENTRADA = 0.8;
const SAIDA = 0.4;
/** Mistura entre uma faixa e a seguinte, no modo "Variar". */
const CRUZA = 3;
/** Segundos antes da mistura para decodificar a seguinte: folga para o aparelho lento. */
const ANTECEDENCIA = 15;
const NA_VITORIA = 0.45;
const GESTOS = ['pointerdown', 'pointerup', 'keydown'];

async function baixar(arquivo: string): Promise<ArrayBuffer> {
  const resposta = await fetch(arquivo);
  if (!resposta.ok) throw new Error(`sem ${arquivo}`);
  return resposta.arrayBuffer();
}

interface Toque {
  id: string;
  fonte: AudioBufferSourceNode;
  ganho: GainNode;
  /** Instante do contexto em que a faixa estaria no segundo zero. */
  zero: number;
  duracao: number;
  variando: boolean;
}

export function criarMusica(opcoes: OpcoesMusica = {}): Musica {
  const criarContexto = opcoes.criarContexto ?? (() => new AudioContext());
  const carregar = opcoes.carregar ?? baixar;
  const tocada = opcoes.tocada ?? (() => true);
  const faixas = opcoes.faixas ?? FAIXAS.map((f) => f.id);
  const proximaDaFila = criarFila(faixas, opcoes.aleatorio);
  const alvo = opcoes.alvoDeDesbloqueio ?? null;

  let ajustes: AjustesDaMusica = { musica: false, faixa: '', volumeMusica: 0 };
  let liberada = false;
  let suspensa = false;
  let abaixada = false;
  let encerrada = false;
  let audio: { contexto: AudioContext; volume: GainNode } | null = null;
  let atual: Toque | null = null;
  let proxima: Toque | null = null;
  /** Escolha que está sendo carregada. */
  let carregando: string | null = null;
  /** Escolha que falhou: só é tentada de novo se o jogador mexer nela. */
  let falhou: string | null = null;
  /** Invalida cargas que ficaram para trás. */
  let geracao = 0;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let retomada: Posicao | null = null;
  const guardadas = new Map<string, Promise<AudioBuffer>>();

  const ignorar = () => {};
  const volumeGeral = () => ganhoDaMusica(ajustes.volumeMusica) * (abaixada ? NA_VITORIA : 1);

  function ligar() {
    try {
      if (!audio) {
        const contexto = criarContexto();
        const volume = contexto.createGain();
        volume.gain.value = volumeGeral();
        volume.connect(contexto.destination);
        audio = { contexto, volume };
      }
      if (audio.contexto.state !== 'running') audio.contexto.resume().catch(ignorar);
      return audio;
    } catch {
      return null;
    }
  }

  function aplicarVolume(): void {
    if (!audio) return;
    const { gain } = audio.volume;
    gain.cancelScheduledValues(audio.contexto.currentTime);
    gain.setTargetAtTime(volumeGeral(), audio.contexto.currentTime, 0.08);
  }

  function buffer(id: string): Promise<AudioBuffer> {
    let pronto = guardadas.get(id);
    if (!pronto) {
      pronto = carregar(arquivoDaFaixa(id)).then((dados) => audio!.contexto.decodeAudioData(dados));
      guardadas.set(id, pronto);
      pronto.catch(() => guardadas.delete(id));
    }
    return pronto;
  }

  /** Áudio decodificado ocupa dezenas de MB: fica só o que está em uso. */
  function esquecer(): void {
    for (const id of guardadas.keys()) if (id !== atual?.id && id !== proxima?.id) guardadas.delete(id);
  }

  function criarToque(id: string, dados: AudioBuffer, quando: number, deslocamento: number, entrada: number, variando: boolean): Toque {
    const { contexto, volume } = audio!;
    const fonte = contexto.createBufferSource();
    const ganho = contexto.createGain();
    fonte.buffer = dados;
    fonte.loop = !variando;
    fonte.connect(ganho);
    ganho.connect(volume);
    ganho.gain.setValueAtTime(0, quando);
    ganho.gain.linearRampToValueAtTime(1, quando + entrada);
    const toque: Toque = { id, fonte, ganho, zero: quando - deslocamento, duracao: dados.duration, variando };
    fonte.onended = () => {
      fonte.disconnect();
      ganho.disconnect();
      if (atual !== toque) return;
      atual = proxima;
      proxima = null;
      if (atual) agendarProxima(atual);
      else sincronizar();
      esquecer();
    };
    fonte.start(quando, deslocamento);
    return toque;
  }

  function silenciar(toque: Toque | null): void {
    if (!toque || !audio) return;
    try {
      const agora = audio.contexto.currentTime;
      const { gain } = toque.ganho;
      const valor = gain.value;
      gain.cancelScheduledValues(agora);
      gain.setValueAtTime(valor, agora);
      gain.linearRampToValueAtTime(0, agora + SAIDA);
      toque.fonte.stop(agora + SAIDA);
    } catch {
      // fonte já encerrada
    }
  }

  function parar(): void {
    geracao++;
    clearTimeout(espera);
    carregando = null;
    const onde = posicao();
    if (onde) retomada = onde;
    const antigos = [atual, proxima];
    atual = proxima = null;
    antigos.forEach(silenciar);
  }

  /** No "Variar", duas faixas decodificadas passam de 100 MB: a seguinte só entra perto do fim. */
  function agendarProxima(de: Toque): void {
    clearTimeout(espera);
    if (atual !== de || !audio || carregando) return;
    const falta = de.zero + de.duracao - CRUZA - ANTECEDENCIA - audio.contexto.currentTime;
    // com o app minimizado o relógio do áudio para e este não: confere de novo, sem pressa
    if (falta > 0) espera = setTimeout(() => agendarProxima(de), Math.max(1, falta) * 1000);
    else carregarProxima(de);
  }

  /** Depois de carregada, fica agendada no relógio do áudio. */
  function carregarProxima(de: Toque, tentativas = faixas.length): void {
    const g = geracao;
    const id = proximaDaFila(de.id);
    const valida = () => g === geracao && atual === de && !proxima;
    buffer(id)
      .then((dados) => {
        if (!valida()) return;
        const fim = de.zero + de.duracao;
        const inicio = Math.max(audio!.contexto.currentTime, fim - CRUZA);
        proxima = criarToque(id, dados, inicio, 0, CRUZA, true);
        de.ganho.gain.setValueAtTime(1, inicio);
        de.ganho.gain.linearRampToValueAtTime(0, Math.max(inicio, fim));
      })
      .catch(() => {
        if (valida() && tentativas > 1) carregarProxima(de, tentativas - 1);
      });
  }

  /** A escolha nova não entrou: o "Variar" que segue tocando volta a preparar a seguinte. */
  function retomarEspera(): void {
    if (atual?.variando && !proxima) agendarProxima(atual);
  }

  /** Leva o áudio ao que os ajustes e o estado da página pedem. */
  function sincronizar(): void {
    if (encerrada) return;
    if (!ajustes.musica) return parar();
    if (!liberada || suspensa || !ligar()) return;
    aplicarVolume();
    const escolha = ajustes.faixa;
    const variando = escolha === VARIAR;
    if (carregando === escolha || falhou === escolha) return;
    if (atual && atual.variando === variando && (variando || atual.id === escolha)) {
      if (carregando) {
        // voltou para a que já toca antes de a outra carregar
        geracao++;
        carregando = null;
        retomarEspera();
      }
      return;
    }
    const g = ++geracao;
    // a seguinte do "Variar" não entra enquanto a escolha nova carrega
    clearTimeout(espera);
    carregando = escolha;
    const id = variando ? (retomada && faixas.includes(retomada.faixa) ? retomada.faixa : proximaDaFila(atual?.id)) : escolha;
    buffer(id)
      .then((dados) => {
        if (g !== geracao) return;
        carregando = null;
        const antigos = [atual, proxima];
        atual = proxima = null;
        antigos.forEach(silenciar);
        const deslocamento = retomada?.faixa === id ? retomada.segundos % dados.duration : 0;
        retomada = null;
        atual = criarToque(id, dados, audio!.contexto.currentTime, deslocamento, ENTRADA, variando);
        if (variando) agendarProxima(atual);
        esquecer();
      })
      .catch(() => {
        if (g !== geracao) return;
        carregando = null;
        falhou = escolha;
        retomarEspera();
      });
  }

  function posicao(): Posicao | null {
    if (!atual || !audio) return null;
    const passado = Math.max(0, audio.contexto.currentTime - atual.zero);
    return { faixa: atual.id, segundos: passado % atual.duracao };
  }

  function liberar(forcado = false): void {
    if (!forcado && !tocada()) return;
    liberada = true;
    sincronizar();
  }

  const noGesto = () => liberar();
  for (const gesto of GESTOS) alvo?.addEventListener(gesto, noGesto, { capture: true, passive: true });

  return {
    definir(novos) {
      if (novos.faixa !== ajustes.faixa || novos.musica !== ajustes.musica) falhou = null;
      ajustes = { musica: novos.musica, faixa: novos.faixa, volumeMusica: novos.volumeMusica };
      aplicarVolume();
      sincronizar();
    },
    liberar,
    abaixar(sim) {
      abaixada = sim;
      aplicarVolume();
    },
    suspender() {
      suspensa = true;
      try {
        audio?.contexto.suspend().catch(ignorar);
      } catch {
        // contexto já fechado
      }
    },
    retomar() {
      suspensa = false;
      if (liberada && audio && ajustes.musica) ligar();
      sincronizar();
    },
    encerrar() {
      parar();
      encerrada = true;
      for (const gesto of GESTOS) alvo?.removeEventListener(gesto, noGesto, { capture: true });
      try {
        audio?.contexto.close().catch(ignorar);
      } catch {
        // contexto já fechado
      }
    },
    posicao,
    continuarDe(onde) {
      retomada = onde;
    },
  };
}
