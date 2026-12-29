import '../shared/tokens.css';
import './estilo.css';
import { criarEfeitos } from '../efeitos';
import { Cena } from '../scene/cena';
import { urlDaPartida, URL_RETOMAR } from '../shared/config';
import { apagarPartida, salvarPartida } from '../shared/retomada';
import { ajustesSalvos } from '../ui/contexto';
import { abrirPartida } from './abertura';
import { aplicarAjustes } from './ajustes';
import { pausarAoOcultar } from './atividade';
import { Hud } from './hud';
import { Partida } from './partida';

async function iniciar(): Promise<void> {
  const abertura = abrirPartida(location.search, () => crypto.getRandomValues(new Uint32Array(1))[0]!);
  if (!abertura) return location.replace('index.html');
  const { config, recusada, retomada } = abertura;
  const { participantes } = config;
  let { estado } = abertura;

  if (import.meta.env.DEV) {
    const ate = new URLSearchParams(location.search).get('pular');
    if (ate && !retomada) estado = (await import('./pular')).pular(estado, participantes, ate);
  }
  // recarregar continua esta partida, em vez de criar outra
  if (!retomada && estado.fase !== 'fim' && salvarPartida(config, estado)) history.replaceState(null, '', URL_RETOMAR);

  // mesma ordem dos assentos do motor
  const emOrdem = estado.jogadores.map((j) => participantes.find((p) => p.cor === j.cor)!);
  const canvas = document.getElementById('cena') as HTMLCanvasElement;
  const hud = new Hud(emOrdem);
  hud.atualizar(estado, estado.jogadores[estado.vez]!.cor);
  if (estado.dado) hud.dado(estado.dado);
  if (recusada) hud.aviso('Configuração inválida: começou uma partida padrão.');

  const cena = new Cena(canvas, estado);
  const efeitos = criarEfeitos();
  aplicarAjustes(ajustesSalvos(), { cena, efeitos });
  pausarAoOcultar(document, cena, efeitos);
  const ajustar = () => {
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    cena.redimensionar(largura, altura, hud.areaLivre(largura, altura));
  };
  hud.mensagem(' ');
  ajustar();
  window.addEventListener('resize', ajustar);

  const comToque = (acao: () => void) => () => {
    efeitos.toque();
    acao();
  };
  const sairParaMenu = comToque(() => location.replace('index.html'));
  const partida = new Partida(
    estado,
    emOrdem,
    cena,
    hud,
    efeitos,
    (e) => (e.fase === 'fim' ? apagarPartida() : salvarPartida(config, e)),
    (vencedor) =>
      hud.abrirJanela({
        titulo: `${vencedor.nome} venceu!`,
        texto: 'Os quatro peões chegaram ao centro.',
        participante: vencedor,
        principal: ['Jogar de novo', comToque(() => location.replace(urlDaPartida({ ...config, semente: undefined })))],
        outro: ['Menu', sairParaMenu],
        embaixo: true,
      }),
  );

  hud.botaoDado.addEventListener('click', () => partida.lancar());
  hud.botaoSair.addEventListener(
    'click',
    comToque(() =>
      hud.abrirJanela({
        titulo: 'Sair da partida?',
        texto: 'Ela fica salva para você continuar depois.',
        principal: ['Continuar jogando', comToque(() => hud.fecharJanela())],
        outro: ['Sair', sairParaMenu],
      }),
    ),
  );

  // arrastar gira a câmera; toque curto joga
  let toque: { id: number; x: number; y: number; arrastando: boolean } | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (toque) return;
    toque = { id: e.pointerId, x: e.clientX, y: e.clientY, arrastando: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (toque?.id !== e.pointerId) return;
    const dx = e.clientX - toque.x;
    const dy = e.clientY - toque.y;
    if (!toque.arrastando && Math.hypot(dx, dy) < 10) return;
    toque.arrastando = true;
    cena.orbitar(dx, dy);
    toque.x = e.clientX;
    toque.y = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (toque?.id !== e.pointerId) return;
    if (!toque.arrastando) partida.tocar(e.clientX, e.clientY);
    toque = null;
  });
  canvas.addEventListener('pointercancel', () => (toque = null));

  void partida.jogar();
}

void iniciar();
