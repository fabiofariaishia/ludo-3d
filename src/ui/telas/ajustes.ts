import { comVolume, type Canal } from '../../musica/escolha';
import { FAIXAS } from '../../musica/faixas';
import type { Ajustes } from '../armazenamento';
import { interruptor, segmentos } from '../componentes/controles';
import { controleDeVolume } from '../componentes/volume';
import { ajustesSalvos, guardarAjustes, type Tela } from '../contexto';
import { h } from '../dom';
import { moldura } from './moldura';

/** `amostra`: o toque que mostra o volume novo dos efeitos. */
export function telaAjustes(amostra?: () => void): Tela {
  const ajustes = ajustesSalvos();
  const aviso = h('p', { class: 'aviso', role: 'status' });
  const salvar = () => {
    aviso.textContent = guardarAjustes(ajustes) ? 'Ajustes salvos neste aparelho.' : 'Não foi possível salvar neste aparelho.';
  };
  const mudar = <K extends keyof Ajustes>(campo: K, valor: Ajustes[K]) => {
    ajustes[campo] = valor;
    salvar();
  };

  const ligaEfeitos = interruptor('Som dos efeitos', 'Dado, peões e comemoração.', ajustes.som, (v) => mudar('som', v));
  const ligaMusica = interruptor('Música de fundo', 'A faixa é escolhida em Nova partida.', ajustes.musica, (v) => mudar('musica', v));
  /** Mexer no volume de um som desligado liga o som. */
  const volume = (canal: Canal, rotulo: string, valor: number, liga: HTMLElement, aoSoltar?: () => void) =>
    controleDeVolume(rotulo, valor, (v) => {
      Object.assign(ajustes, comVolume(ajustes, canal, v));
      liga.setAttribute('aria-checked', 'true');
      salvar();
    }, aoSoltar);
  const volumeEfeitos = volume('efeitos', 'Efeitos', ajustes.volumeEfeitos, ligaEfeitos, amostra);
  const volumeMusica = volume('musica', 'Música', ajustes.volumeMusica, ligaMusica);
  const creditos = FAIXAS.map((f) => `${f.titulo} (${f.autor})`).join(', ');

  return {
    el: moldura('ajustes', 'Ajustes',
      h('div', { class: 'corpo' },
        h('section', { class: 'painel' },
          h('h2', {}, 'Som e toque'),
          ligaEfeitos,
          volumeEfeitos.el,
          ligaMusica,
          volumeMusica.el,
          interruptor('Vibração', 'Vibra em capturas e na sua vez.', ajustes.vibracao, (v) => {
            mudar('vibracao', v);
            if (v) navigator.vibrate?.(40);
          }),
        ),
        h('section', { class: 'painel' },
          h('h2', {}, 'Animação'),
          h('p', {}, 'Velocidade dos peões e do dado'),
          segmentos<Ajustes['velocidade']>('Velocidade da animação', [['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida']], ajustes.velocidade,
            (v) => mudar('velocidade', v)),
          interruptor('Reduzir movimento', 'Menos giros, saltos e confetes.', ajustes.reduzirMovimento, (v) => mudar('reduzirMovimento', v)),
        ),
        aviso,
        h('p', { class: 'creditos' }, `Músicas em domínio público (CC0), do OpenGameArt: ${creditos}.`),
      ),
    ),
  };
}
