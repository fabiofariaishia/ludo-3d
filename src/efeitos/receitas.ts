/** Receitas dos sons: só dados, sem WebAudio. */
export interface Camada {
  tipo: 'tom' | 'ruido';
  /** Segundos a partir do começo do som. */
  inicio: number;
  duracao: number;
  volume: number;
  /** Frequência do tom, ou centro do filtro do ruído (Hz). */
  freq: number;
  /** Se presente, a frequência desliza até este valor. */
  freqFinal?: number;
  onda?: OscillatorType;
}

export type NomeDoSom =
  | 'dado' | 'passo' | 'saida' | 'captura' | 'casaSegura' | 'chegada'
  | 'suaVez' | 'terceiroSeis' | 'toque' | 'vitoria';

export const DURACAO_PADRAO_DO_DADO = 850;

const tom = (
  inicio: number, duracao: number, volume: number, freq: number, freqFinal?: number, onda: OscillatorType = 'sine',
): Camada => ({ tipo: 'tom', inicio, duracao, volume, freq, freqFinal, onda });

const ruido = (inicio: number, duracao: number, volume: number, freq: number): Camada =>
  ({ tipo: 'ruido', inicio, duracao, volume, freq });

/** Pancada de plástico: tom que cai depressa mais um estalido filtrado. */
const batida = (inicio: number, freq: number, volume: number, duracao = 0.07): Camada[] => [
  tom(inicio, duracao, volume, freq, freq * 0.55, 'triangle'),
  ruido(inicio, 0.025, volume * 0.8, freq * 6),
];

/** Nota de xilofone de brinquedo: fundamental e um harmônico curto. */
const nota = (inicio: number, freq: number, duracao: number, volume: number): Camada[] => [
  tom(inicio, duracao, volume, freq),
  tom(inicio, duracao * 0.5, volume * 0.25, freq * 3),
];

/** Chacoalho e três quiques nos instantes em que a cena encosta o dado na mesa. */
function dado(ms: number): Camada[] {
  const d = Math.min(3000, Math.max(200, Number.isFinite(ms) ? ms : DURACAO_PADRAO_DO_DADO)) / 1000;
  const estalidos = Math.max(5, Math.round((0.34 * d) / 0.042));
  const chacoalho = Array.from({ length: estalidos }, (_, i) =>
    // altura e força variam em ciclo fixo, para o chacoalho não soar mecânico
    ruido((i / estalidos) * 0.34 * d, 0.022, 0.3 + 0.08 * ((i * 3) % 4), 2200 + 450 * ((i * 5) % 7)),
  );
  return [
    ...chacoalho,
    ...batida(0.4 * d, 330, 0.55),
    ...batida(0.8 * d, 290, 0.4),
    ...batida(0.97 * d, 260, 0.25, 0.05),
  ];
}

/** Sobe um quarto de tom por casa, até meia oitava. */
function passo(casa: number): Camada[] {
  return batida(0, 520 * 2 ** (Math.min(12, Math.max(0, casa)) / 24), 0.38, 0.06);
}

const RECEITAS: Record<Exclude<NomeDoSom, 'dado' | 'passo'>, () => Camada[]> = {
  saida: () => [tom(0, 0.14, 0.32, 320, 760, 'triangle'), ...nota(0.12, 784, 0.2, 0.34)],
  captura: () => [
    tom(0, 0.36, 0.34, 940, 190, 'triangle'),
    ...batida(0.36, 210, 0.6, 0.14),
    ...batida(0.47, 160, 0.3, 0.1),
  ],
  casaSegura: () => [...nota(0, 880, 0.16, 0.3), ...nota(0.09, 1318.5, 0.28, 0.3)],
  chegada: () => [...nota(0, 784, 0.18, 0.33), ...nota(0.15, 1175, 0.4, 0.33)],
  suaVez: () => [...nota(0, 587.3, 0.14, 0.34), ...nota(0.11, 784, 0.26, 0.34)],
  terceiroSeis: () => [
    tom(0, 0.17, 0.38, 392, 370, 'triangle'),
    tom(0.18, 0.17, 0.38, 311, 294, 'triangle'),
    tom(0.36, 0.36, 0.38, 233, 175, 'triangle'),
  ],
  toque: () => batida(0, 720, 0.34, 0.05),
  vitoria: () => [
    ...[523.3, 659.3, 784, 1046.5].flatMap((f, i) => nota(i * 0.13, f, 0.22, 0.34)),
    ...[523.3, 659.3, 784, 1046.5].flatMap((f) => nota(0.56, f, 0.7, 0.16)),
  ],
};

/** `parametro`: duração em ms para o dado; número da casa (0, 1, 2…) para o passo. */
export function receita(nome: NomeDoSom, parametro?: number): Camada[] {
  if (nome === 'dado') return dado(parametro ?? DURACAO_PADRAO_DO_DADO);
  if (nome === 'passo') return passo(parametro ?? 0);
  return RECEITAS[nome]();
}
