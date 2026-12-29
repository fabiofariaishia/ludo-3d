import './estilo/base.css';
import './estilo/telas.css';
import { ligarVoltar } from '../plataforma/voltar';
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
let largarVoltar: (() => void) | undefined;

function navegar(): void {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  atual?.destruir?.();
  largarVoltar?.();
  const criar = ROTAS[window.location.hash] ?? telaInicio;
  // no início ninguém atende, e o app só vai para segundo plano
  largarVoltar = criar === telaInicio ? undefined : aoVoltar(() => (window.location.hash = '#/'));
  atual = criar();
  app.replaceChildren(atual.el);
  window.scrollTo(0, 0);
}

aplicarMovimento();
const aoVoltar = ligarVoltar();
const sons = ligarSomDosBotoes();
window.addEventListener('hashchange', navegar);
navegar();
