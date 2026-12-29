import '../shared/tokens.css';
import './estilo.css';
import { criarEfeitos } from '../efeitos';
import { peoesParaVencer } from '../engine/motor';
import { guardarPosicao, retirarPosicao } from '../musica/continuacao';
import { criarMusica } from '../musica/tocador';
import { ligarVoltar } from '../plataforma/voltar';
import { Cena } from '../scene/cena';
import { urlDaPartida, URL_RETOMAR } from '../shared/config';
import { apagarPartida, salvarPartida } from '../shared/retomada';
import type { Ajustes } from '../ui/armazenamento';
import { ajustesSalvos, guardarAjustes } from '../ui/contexto';
import { abrirPartida } from './abertura';
import { aplicarAjustes } from './ajustes';
import { pausarAoOcultar } from './atividade';
import { efeitosDepoisDoToque } from './gesto-antes';
import { Gestos, ToqueDuplo } from './gestos';
import { Hud } from './hud';
import { Partida } from './partida';
import { montarControlesDeSom } from './som-controles';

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
  const efeitos = criarEfeitos(efeitosDepoisDoToque(navigator, () => new AudioContext()));
  const ajustes = ajustesSalvos();
  aplicarAjustes(ajustes, { cena, efeitos });
  const musica = criarMusica({ alvoDeDesbloqueio: window, tocada: () => navigator.userActivation?.hasBeenActive ?? true });
  // veio de "Jogar de novo": a faixa segue de onde estava
  const posicao = retirarPosicao(() => sessionStorage);
  if (posicao) musica.continuarDe(posicao);
  musica.definir(ajustes);
  if (posicao) musica.liberar(true);
  pausarAoOcultar(document, cena, {
    suspender: () => {
      efeitos.suspender();
      musica.suspender();
    },
    retomar: () => {
      efeitos.retomar();
      musica.retomar();
    },
  });
  montarControlesDeSom(
    document.getElementById('hud')!,
    ajustes,
    (novos: Ajustes) => {
      guardarAjustes(novos);
      efeitos.definir(novos);
      musica.definir(novos);
    },
    () => efeitos.toque(),
  );
  const ajustar = () => {
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    cena.redimensionar(largura, altura, hud.areaLivre(largura, altura));
  };
  hud.mensagem(' ');
  cena.aoMudarVista = () => {
    hud.botaoVista.hidden = !cena.vistaAlterada;
    document.getElementById('hud')!.classList.toggle('ampliado', cena.vistaAlterada);
  };
  ajustar();
  window.addEventListener('resize', ajustar);

  const comToque = (acao: () => void) => () => {
    efeitos.toque();
    acao();
  };
  const sairParaMenu = comToque(() => location.replace('index.html'));
  let terminou = estado.fase === 'fim';
  const partida = new Partida(
    estado,
    emOrdem,
    cena,
    hud,
    efeitos,
    (e) => {
      if (e.fase !== 'fim') return void salvarPartida(config, e);
      terminou = true;
      apagarPartida();
      musica.abaixar(true);
    },
    (vencedor) =>
      hud.abrirJanela({
        titulo: `${vencedor.nome} venceu!`,
        texto: `${peoesParaVencer(config.regras) === 2 ? 'Dois' : 'Os quatro'} peões chegaram ao centro.`,
        participante: vencedor,
        principal: ['Jogar de novo', comToque(() => {
          guardarPosicao(() => sessionStorage, musica.posicao());
          location.replace(urlDaPartida({ ...config, semente: undefined }));
        })],
        outro: ['Menu', sairParaMenu],
        embaixo: true,
      }),
    !retomada && estado.lancamentos === 0,
  );

  const gestos = new Gestos();
  const toqueDuplo = new ToqueDuplo();
  hud.botaoDado.addEventListener('click', () => {
    if (!gestos.bloqueado(performance.now())) partida.lancar();
  });
  hud.botaoVista.addEventListener('click', comToque(() => void cena.vistaPadrao()));
  const perguntarSaida = comToque(() =>
    hud.abrirJanela({
      titulo: 'Sair da partida?',
      texto: 'Ela fica salva para você continuar depois.',
      principal: ['Continuar jogando', comToque(() => hud.fecharJanela())],
      outro: ['Sair', sairParaMenu],
    }),
  );
  hud.botaoSair.addEventListener('click', perguntarSaida);
  // fecha o que estiver aberto; sem nada aberto, pergunta antes de sair
  ligarVoltar()(() => {
    if (!document.getElementById('som-painel')!.hidden) document.getElementById('som-mais')!.click();
    else if (terminou) sairParaMenu();
    else if (hud.janelaAberta) hud.fecharJanela();
    else perguntarSaida();
  });

  // um dedo gira a câmera ou toca; dois aproximam e deslocam
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    gestos.pressionar(e.pointerId, e.clientX, e.clientY, performance.now());
  });
  canvas.addEventListener('pointermove', (e) => {
    const g = gestos.mover(e.pointerId, e.clientX, e.clientY);
    if (g?.tipo === 'girar') cena.orbitar(g.dx, g.dy);
    else if (g?.tipo === 'pinca') cena.pincar(g, g.comecou);
  });
  canvas.addEventListener('pointerup', (e) => {
    const agora = performance.now();
    const g = gestos.soltar(e.pointerId, agora);
    if (g?.tipo !== 'toque') return;
    // o toque age na hora; o segundo toque à toa devolve a vista padrão
    if (toqueDuplo.registrar(g.x, g.y, agora, partida.tocar(g.x, g.y))) void cena.vistaPadrao();
  });
  const largar = (e: PointerEvent) => gestos.cancelar(e.pointerId, performance.now());
  canvas.addEventListener('pointercancel', largar);
  canvas.addEventListener('lostpointercapture', largar);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cena.pincar({ foco: { x: e.clientX, y: e.clientY }, fator: Math.exp(-e.deltaY * 0.0015), dx: 0, dy: 0 });
    },
    { passive: false },
  );

  // só em desenvolvimento: para os testes no navegador acharem os peões na tela
  if (import.meta.env.DEV) Object.assign(window, { __ludo: { cena, partida } });

  void partida.jogar();
}

void iniciar();
