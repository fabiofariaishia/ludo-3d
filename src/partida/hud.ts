/** A camada HTML sobre o canvas. Textos vindos da configuração entram só por textContent. */
import { peoesParaVencer } from '../engine/motor';
import { CENTRO } from '../engine/tabuleiro';
import type { EstadoJogo } from '../engine/tipos';
import type { Cor, Participante } from '../shared/config';
import { PIPS } from '../scene/dado3d';

const obter = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function elemento(tag: string, classe: string, texto = ''): HTMLElement {
  const e = document.createElement(tag);
  e.className = classe;
  e.textContent = texto;
  return e;
}

/** Forma de cada cor, para quem não distingue as cores. */
const FORMAS: Readonly<Record<Cor, string>> = { vermelho: '●', verde: '▲', amarelo: '■', azul: '◆' };

/** O avatar é mostrado se for um único emoji; senão, a inicial do nome. */
function simbolo({ avatar, nome }: Participante): string {
  const partes = Array.from(new Intl.Segmenter('pt-BR').segment(avatar), (s) => s.segment);
  if (partes.length === 1 && /\p{Extended_Pictographic}/u.test(avatar)) return avatar;
  return Array.from(nome)[0]!.toLocaleUpperCase('pt-BR');
}

export interface Janela {
  titulo: string;
  texto: string;
  participante?: Participante;
  principal: [string, () => void];
  outro: [string, () => void];
  /** Encosta o cartão embaixo, para o tabuleiro continuar visível. */
  embaixo?: boolean;
}

export class Hud {
  readonly botaoDado = obter<HTMLButtonElement>('lancar');
  readonly botaoSair = obter<HTMLButtonElement>('sair');
  readonly botaoVista = obter<HTMLButtonElement>('vista');
  private cartoes = new Map<Cor, HTMLElement>();

  constructor(private participantes: Participante[]) {
    for (const p of participantes) {
      const item = elemento('li', 'jogador');
      item.style.setProperty('--cor', `var(--${p.cor})`);
      const dados = elemento('div', 'dados');
      dados.append(elemento('div', 'nome', p.nome), elemento('div', 'chegadas'));
      const selo = elemento('span', 'selo', simbolo(p));
      const forma = elemento('span', 'forma', FORMAS[p.cor]);
      forma.setAttribute('aria-label', p.cor);
      selo.append(forma);
      item.append(selo, dados);
      this.cartoes.set(p.cor, item);
      obter('jogadores').append(item);
    }
    this.dado(6);
  }

  atualizar(estado: EstadoJogo, corDaVez: Cor): void {
    const meta = peoesParaVencer(estado.regras);
    for (const jogador of estado.jogadores) {
      const item = this.cartoes.get(jogador.cor)!;
      item.classList.toggle('vez', jogador.cor === corDaVez);
      const chegaram = jogador.peoes.filter((p) => p === CENTRO).length;
      const linha = item.querySelector('.chegadas')!;
      const maquina = this.participantes.find((p) => p.cor === jogador.cor)!.tipo === 'maquina';
      linha.replaceChildren(
        ...Array.from({ length: meta }, (_, i) => elemento('span', i < chegaram ? 'ponto cheio' : 'ponto')),
        elemento('span', '', maquina ? 'máquina' : ''),
      );
      linha.setAttribute('aria-label', `${chegaram} de ${meta} peões no centro`);
    }
    this.botaoDado.style.setProperty('--cor', `var(--${corDaVez})`);
  }

  dado(valor: number): void {
    const face = elemento('span', 'face');
    for (const [u, v] of PIPS[valor - 1]!) {
      const pip = elemento('span', 'pip');
      pip.style.gridColumn = String(u + 2);
      pip.style.gridRow = String(2 - v);
      face.append(pip);
    }
    this.botaoDado.replaceChildren(face);
  }

  mensagem(texto: string): void {
    obter('mensagem').textContent = texto;
  }

  aviso(texto: string): void {
    const aviso = obter('aviso');
    aviso.textContent = texto;
    aviso.hidden = !texto;
  }

  abrirJanela({ titulo, texto, participante, principal, outro, embaixo }: Janela): void {
    const veu = obter('janela');
    const selo = obter('janela-selo');
    selo.hidden = !participante;
    if (participante) {
      selo.textContent = simbolo(participante);
      selo.append(elemento('span', 'forma', FORMAS[participante.cor]));
      selo.style.setProperty('--cor', `var(--${participante.cor})`);
    }
    obter('janela-titulo').textContent = titulo;
    obter('janela-texto').textContent = texto;
    for (const [id, [rotulo, acao]] of [['janela-principal', principal], ['janela-outro', outro]] as const) {
      const botao = obter<HTMLButtonElement>(id);
      botao.textContent = rotulo;
      botao.onclick = acao;
    }
    veu.classList.toggle('baixo', !!embaixo);
    veu.hidden = false;
  }

  fecharJanela(): void {
    obter('janela').hidden = true;
  }

  get janelaAberta(): boolean {
    return !obter('janela').hidden;
  }

  /** Retângulo da tela que sobra para o tabuleiro. */
  areaLivre(largura: number, altura: number) {
    const jogadores = obter('jogadores').getBoundingClientRect();
    const controle = obter('controle').getBoundingClientRect();
    const folga = 8;
    if (largura > altura) {
      const x = jogadores.right + folga;
      return { x, y: folga, largura: controle.left - folga - x, altura: altura - 2 * folga };
    }
    const y = jogadores.bottom + folga;
    return { x: folga, y, largura: largura - 2 * folga, altura: controle.top - folga - y };
  }
}
