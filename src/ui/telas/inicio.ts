import { ROTULO_CONTINUAR, URL_RETOMAR } from '../../shared/config';
import { lerPartida } from '../../shared/retomada';
import { ajustesSalvos, type Tela } from '../contexto';
import { desenho, h } from '../dom';
import { ICONES, tabuleiroSVG } from '../desenhos';

export function telaInicio(): Tela {
  const palco = h('div', { class: 'palco', 'aria-hidden': 'true' });
  const item = (rota: string, classe: string, icone: string, texto: string) =>
    h('a', { class: `botao ${classe}`, href: rota }, desenho(icone), h('span', {}, texto));
  const marca = h('h1', { class: 'marca', 'aria-label': 'Ludo 3D' },
    h('span', { class: 'letras', 'aria-hidden': 'true' },
      ...[...'LUDO'].map((letra) => h('i', {}, letra)),
    ),
    h('span', { class: 'selo', 'aria-hidden': 'true' }, '3D'),
  );
  const continuar = item(URL_RETOMAR, 'verde', ICONES.jogar, ROTULO_CONTINUAR);
  const el = h('div', { class: 'ui tela inicio' },
    marca,
    palco,
    h('nav', { class: 'menu', 'aria-label': 'Menu principal' },
      item('#/partida', 'amarelo grande', ICONES.jogar, 'Jogar'),
      h('div', { class: 'menu-baixo' },
        item('#/jogadores', 'azul', ICONES.jogadores, 'Jogadores'),
        item('#/como-jogar', 'verde', ICONES.ajuda, 'Como jogar'),
        item('#/ajustes', 'vermelho', ICONES.ajustes, 'Ajustes'),
      ),
    ),
  );

  // "voltar" do navegador pode devolver a tela pronta: confere de novo
  const conferirSalva = () => {
    if (lerPartida()) el.querySelector('.menu')!.prepend(continuar);
    else continuar.remove();
  };
  conferirSalva();
  window.addEventListener('pageshow', conferirSalva);

  // A cena 3D carrega à parte; sem WebGL fica o tabuleiro desenhado.
  let desmontar: (() => void) | undefined;
  let saiu = false;
  const reserva = () => palco.append(desenho(tabuleiroSVG(), 'desenho tabuleiro-reserva'));
  import('../fundo/cena')
    .then(({ montarCena }) => {
      if (!saiu) desmontar = montarCena(palco, !ajustesSalvos().reduzirMovimento);
    })
    .catch(() => {
      if (!saiu) reserva();
    });

  return {
    el,
    destruir: () => {
      saiu = true;
      window.removeEventListener('pageshow', conferirSalva);
      desmontar?.();
    },
  };
}
