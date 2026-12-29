import './estilo/base.css';
import './estilo/telas.css';
import { aplicarMovimento, type Tela } from './contexto';
import { ligarSomDosBotoes } from './toque';
import { telaAjustes } from './telas/ajustes';
import { telaComoJogar } from './telas/como-jogar';
import { telaPausa, telaResultado } from './telas/demonstracoes';
import { telaInicio } from './telas/inicio';
import { telaJogadores } from './telas/jogadores';
import { telaPartida } from './telas/partida';

const ROTAS: Record<string, () => Tela> = {
  '#/': telaInicio,
  '#/jogadores': telaJogadores,
  '#/partida': telaPartida,
  '#/como-jogar': telaComoJogar,
  '#/ajustes': () => telaAjustes(sons.tocar),
  '#/pausa': telaPausa,
  '#/resultado': telaResultado,
};

const app = document.getElementById('app')!;
let atual: Tela | undefined;

function navegar(): void {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  atual?.destruir?.();
  atual = (ROTAS[window.location.hash] ?? telaInicio)();
  app.replaceChildren(atual.el);
  window.scrollTo(0, 0);
}

aplicarMovimento();
const sons = ligarSomDosBotoes();
window.addEventListener('hashchange', navegar);
navegar();
