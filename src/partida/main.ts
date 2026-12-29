import '../shared/tokens.css';
import './estilo.css';
import { criarPartida } from '../engine/motor';
import { Cena } from '../scene/cena';
import { lerConfig } from './config';
import { Hud } from './hud';
import { Partida } from './partida';

async function iniciar(): Promise<void> {
  const { config, recusada } = lerConfig(location.search);
  const { participantes, regras } = config;
  // a semente nasce aqui fora: o motor não usa relógio nem Math.random
  const semente = config.semente ?? crypto.getRandomValues(new Uint32Array(1))[0]!;
  let estado = criarPartida(participantes.map((p) => p.cor), regras, semente);

  if (import.meta.env.DEV) {
    const ate = new URLSearchParams(location.search).get('pular');
    if (ate) estado = (await import('./pular')).pular(estado, participantes, ate);
  }

  // mesma ordem dos assentos do motor
  const emOrdem = estado.jogadores.map((j) => participantes.find((p) => p.cor === j.cor)!);
  const canvas = document.getElementById('cena') as HTMLCanvasElement;
  const hud = new Hud(emOrdem);
  hud.atualizar(estado, estado.jogadores[estado.vez]!.cor);
  if (estado.dado) hud.dado(estado.dado);
  if (recusada) hud.aviso('Configuração inválida: começou uma partida padrão.');

  const cena = new Cena(canvas, estado);
  const ajustar = () => {
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    cena.redimensionar(largura, altura, hud.areaLivre(largura, altura));
  };
  hud.mensagem(' ');
  ajustar();
  window.addEventListener('resize', ajustar);

  const sairParaMenu = () => location.assign('index.html');
  const partida = new Partida(estado, emOrdem, cena, hud, (vencedor) =>
    hud.abrirJanela({
      titulo: `${vencedor.nome} venceu!`,
      texto: 'Os quatro peões chegaram ao centro.',
      participante: vencedor,
      principal: ['Jogar de novo', () => location.reload()],
      outro: ['Menu', sairParaMenu],
      embaixo: true,
    }),
  );

  hud.botaoDado.addEventListener('click', () => partida.lancar());
  hud.botaoSair.addEventListener('click', () =>
    hud.abrirJanela({
      titulo: 'Sair da partida?',
      texto: 'O andamento será perdido.',
      principal: ['Continuar jogando', () => hud.fecharJanela()],
      outro: ['Sair', sairParaMenu],
    }),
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
