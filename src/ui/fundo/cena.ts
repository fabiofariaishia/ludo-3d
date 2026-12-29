import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CORES, type Cor } from '../../shared/config';
import { HEX_COR } from '../cores';
import { tabuleiroSVG } from '../desenhos';

/** Giro médio da mesa e quanto ele balança (radianos). */
const GIRO = -0.2;
const BALANCO = 0.14;
/** Fração do palco que a cena pode ocupar em cada direção. */
const OCUPACAO = 0.93;

/** Cena decorativa da tela inicial. Devolve a função que libera tudo. */
export function montarCena(alvo: HTMLElement, animar: boolean): () => void {
  const renderizador = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderizador.shadowMap.enabled = true;
  renderizador.shadowMap.type = THREE.PCFShadowMap;
  renderizador.toneMapping = THREE.NeutralToneMapping;
  alvo.append(renderizador.domElement);

  const cena = new THREE.Scene();
  const gerador = new THREE.PMREMGenerator(renderizador);
  const ambiente = gerador.fromScene(new RoomEnvironment(), 0.04);
  cena.environment = ambiente.texture;
  cena.environmentIntensity = 0.55;

  const sol = new THREE.DirectionalLight(0xffffff, 1.6);
  sol.position.set(5, 11, 6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.radius = 4;
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  sol.shadow.camera.updateProjectionMatrix();
  cena.add(sol, new THREE.AmbientLight(0xffffff, 0.35));

  const mesa = new THREE.Group();
  cena.add(mesa);

  const plastico = (cor: string | number) =>
    new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
  const solido = (geometria: THREE.BufferGeometry, material: THREE.Material) => {
    const malha = new THREE.Mesh(geometria, material);
    malha.castShadow = true;
    malha.receiveShadow = true;
    return malha;
  };

  // Tabuleiro: caixa arredondada com o desenho por cima
  const base = solido(new RoundedBoxGeometry(10.8, 0.7, 10.8, 4, 0.3), plastico('#0f6fd1'));
  base.position.y = -0.36;
  const tela = document.createElement('canvas');
  tela.width = tela.height = 1024;
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  const tampo = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ map: textura, roughness: 0.55 }),
  );
  tampo.rotation.x = -Math.PI / 2;
  tampo.position.y = 0.001;
  tampo.receiveShadow = true;
  mesa.add(base, tampo);

  // Peão torneado
  const perfil = [[0, 0], [0.46, 0], [0.5, 0.1], [0.42, 0.22], [0.25, 0.55], [0.17, 0.92], [0.27, 0.99], [0.17, 1.06], [0, 1.06]];
  const corpo = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const cabeca = new THREE.SphereGeometry(0.33, 32, 20);
  const peoes: THREE.Group[] = [];
  const posicoes: Record<Cor, Array<[number, number]>> = {
    vermelho: [[-3.6, -2.4], [-2.4, -3.5], [-0.67, 2.0]],
    verde: [[2.4, -3.5], [3.6, -2.4]],
    amarelo: [[3.5, 2.3], [2.2, 3.5], [2, 0]],
    azul: [[-3.3, 2.6], [-1.6, 4.0]],
  };
  for (const cor of CORES) {
    const material = plastico(HEX_COR[cor]);
    for (const [x, z] of posicoes[cor]) {
      const peao = new THREE.Group();
      const topo = solido(cabeca, material);
      topo.position.y = 1.28;
      peao.add(solido(corpo, material), topo);
      peao.position.set(x, 0, z);
      peao.scale.setScalar(1.12);
      mesa.add(peao);
      peoes.push(peao);
    }
  }

  // Dado flutuando
  const dado = new THREE.Group();
  dado.add(solido(new RoundedBoxGeometry(1.7, 1.7, 1.7, 5, 0.34), plastico('#ffffff')));
  const pinta = new THREE.SphereGeometry(0.15, 16, 12);
  const tinta = plastico('#1d2433');
  const faces: Array<[THREE.Vector3, Array<[number, number]>]> = [
    [new THREE.Vector3(0, 1, 0), [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]],
    [new THREE.Vector3(0, 0, 1), [[-1, -1], [0, 0], [1, 1]]],
    [new THREE.Vector3(1, 0, 0), [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]],
    [new THREE.Vector3(-1, 0, 0), [[-1, -1], [1, 1]]],
  ];
  for (const [normal, pontos] of faces) {
    const giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    for (const [u, v] of pontos) {
      const p = new THREE.Mesh(pinta, tinta);
      p.position.set(u * 0.42, v * 0.42, 0.83).applyQuaternion(giro);
      p.quaternion.copy(giro);
      p.scale.z = 0.35;
      dado.add(p);
    }
  }
  dado.position.set(0.2, 2.5, 0.4);
  dado.rotation.set(0.35, -0.65, 0.2);
  mesa.add(dado);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const direcao = new THREE.Vector3();
  const alvoDoOlhar = new THREE.Vector3(0, 0.3, 0);
  const desenhar = () => renderizador.render(cena, camera);

  // Pontos extremos da cena (cantos do tabuleiro, topo dos peões e do dado) em todo o balanço da mesa.
  const extremos: THREE.Vector3[] = [];
  const cantos = [-5.4, 5.4].flatMap((x) => [-5.4, 5.4].flatMap((z) => [-0.72, 0].map((y) => new THREE.Vector3(x, y, z))));
  const altos = [-4.2, 4.2].flatMap((x) => [-4.2, 4.2].map((z) => new THREE.Vector3(x, 2.2, z)));
  altos.push(new THREE.Vector3(0.2, 4.3, 0.4));
  const eixo = new THREE.Vector3(0, 1, 0);
  for (const giro of [GIRO - BALANCO, GIRO, GIRO + BALANCO]) {
    for (const ponto of [...cantos, ...altos]) extremos.push(ponto.clone().applyAxisAngle(eixo, giro));
  }

  /** Retângulo ocupado na tela (de -1 a 1) com a câmera à distância dada. */
  const enquadrar = (distancia: number) => {
    camera.position.copy(direcao).multiplyScalar(distancia).add(alvoDoOlhar);
    camera.lookAt(alvoDoOlhar);
    camera.updateMatrixWorld();
    const caixa = new THREE.Box2();
    for (const ponto of extremos) {
      const p = ponto.clone().project(camera);
      caixa.expandByPoint(new THREE.Vector2(p.x, p.y));
    }
    return caixa;
  };

  const ajustar = () => {
    const largura = alvo.clientWidth;
    const altura = alvo.clientHeight;
    if (!largura || !altura) return;
    renderizador.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // Em pé, olha mais de cima para o tabuleiro ocupar melhor a altura.
    direcao.set(0, camera.aspect < 1 ? 1 : 0.82, camera.aspect < 1 ? 0.66 : 0.78).normalize();
    // Menor distância em que tudo cabe, deixando folga nas bordas.
    let perto = 8;
    let longe = 150;
    for (let i = 0; i < 24; i += 1) {
      const meio = (perto + longe) / 2;
      const { min, max } = enquadrar(meio);
      if (max.x - min.x <= 2 * OCUPACAO && max.y - min.y <= 2 * OCUPACAO) longe = meio;
      else perto = meio;
    }
    const caixa = enquadrar(longe);
    const centro = caixa.getCenter(new THREE.Vector2());
    camera.setViewOffset(largura, altura, (centro.x * largura) / 2, (-centro.y * altura) / 2, largura, altura);
    // Menor distância (em px) até a borda, conferida pelo script de capturas.
    const tamanho = caixa.getSize(new THREE.Vector2());
    alvo.dataset.folga = String(Math.floor(Math.min((2 - tamanho.x) * largura, (2 - tamanho.y) * altura) / 4));
    desenhar();
  };

  const posar = (t: number) => {
    mesa.rotation.y = GIRO + Math.sin(t * 0.25) * BALANCO;
    dado.position.y = 2.5 + Math.sin(t * 1.5) * 0.22;
    dado.rotation.y = -0.65 + Math.sin(t * 0.6) * 0.4;
    peoes.forEach((p, i) => (p.position.y = Math.max(0, Math.sin(t * 2 + i * 1.7) - 0.82) * 2));
  };
  posar(0);

  const imagem = new Image();
  imagem.onload = () => {
    tela.getContext('2d')?.drawImage(imagem, 0, 0, 1024, 1024);
    textura.needsUpdate = true;
    desenhar();
    alvo.dataset.pronta = 'sim';
  };
  imagem.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tabuleiroSVG())}`;

  const observador = new ResizeObserver(ajustar);
  observador.observe(alvo);
  ajustar();
  if (animar) {
    const inicio = performance.now();
    renderizador.setAnimationLoop(() => {
      posar((performance.now() - inicio) / 1000);
      desenhar();
    });
  }

  return () => {
    observador.disconnect();
    renderizador.setAnimationLoop(null);
    cena.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    textura.dispose();
    ambiente.dispose();
    gerador.dispose();
    renderizador.dispose();
    renderizador.forceContextLoss();
    renderizador.domElement.remove();
  };
}
