# 001 - Ludo 3D: o que falta para a versão 1.0

| Métrica | Valor |
|---|---|
| Escopo | plano + implementação |
| Modo | LEVE (um planner e um checker) |
| Nº de ondas | 10 (as ondas 1, 5, 6, 7 e 8 podem começar juntas) |
| Alteração de schema | nenhuma; os formatos em `localStorage` não mudam |
| Confiança geral | alta, com pendências separadas no fim |
| Status | IMPLEMENTANDO |

- **Arquivo:** `./planos/001-LUDO-3D.md`
- **Reescrito em:** 29/12/2026
- **Pedido original:** Ludo 3D para telefones e tablets Android, de 2 a 4 jogadores, pessoas ou robôs. Este documento cobre só o que falta até a 1.0.
- **Critério de pronto:** APK 1.0.0 assinado e aprovado pelo verificador, CI verde, partida completa no Redmi Pad 2 e aceite do usuário.
- **Contratos dos agentes:** `~/.claude/skills/plano-multiagente-ondas/references/agentes.md`
- **Retornos dos agentes:** `./planos/001-LUDO-3D/agentes/`
- **Base dos trechos before:** commit `652d905` mais a implementação do botão voltar, lida na pasta de trabalho **ainda sem commit**: `package.json`, `src/plataforma/voltar.ts`, `src/ui/main.ts`, `src/partida/main.ts` e `src/partida/hud.ts`. Se ela mudar antes do commit, localizar pelo texto.

## Já entregue (fora das ondas)
Telas, partida 3D, Capacitor 8, sons, animações, zoom, salvar e retomar, sorteio de quem começa, Rápido com 2 peões, auditoria das regras, nomes digitados, última montagem, 11 músicas, volumes separados, permissão VIBRATE e tela cheia. O **botão voltar** está em conclusão pelo orquestrador.

## TL;DR
- A partida passa a usar a pausa e o resultado das telas, com um só controle de parada.
- O tabuleiro ganha símbolos por cor, a moldura azul do início e qualidade automática em aparelhos lentos.
- Cada peão jogável ganha um botão numerado, que também serve ao TalkBack.
- O app ganha ícone, abertura, assinatura, CI, E2E, manual e material da loja.
- O fim é em série: integração, APK assinado e tablet.

## Histórico
- 29/12/2026: primeira versão do plano, com 11 ondas.
- 29/12/2026: checker devolveu com 13 correções (`agentes/f3-checker.md`).
- 29/12/2026: Onda 0, piloto, telas, regras e música foram para o `main`.
- 29/12/2026: plano reescrito só com o que falta. O usuário pediu o botão voltar imediatamente, e ele saiu das ondas.
- 29/12/2026: na releitura, `tsc` sem erros e 344 testes passando em 157 s, com 4 workers e outra tarefa na máquina.
- 29/12/2026: checker reconferiu e pediu 3 correções de texto, aplicadas como ele escreveu. As 13 anteriores estão atendidas, e os before conferem.
- 29/12/2026: aprovado pelo usuário. A chave de assinatura fica numa pasta particular fora do repositório, com cópia em pasta privada do Drive; o caminho não é publicado.

### Destino das 13 correções
1. **Onda 0:** concluída, saiu do plano.
2. **Onda 1 sobrescrevendo a retomada:** ela não toca mais em `retomada.ts`.
3. **Dependências:** refeitas. O segundo plano fica no Item 4.
4. **Zoom:** já existe. Os números dos peões acompanham a vista (Itens 6 e 7).
5. **Contrato de som:** já existe em `src/efeitos/tipos.ts`; não há cópia.
6. **Reduzir movimento:** já aplicado em `src/partida/ajustes.ts:9`.
7. **Testes que não rodavam:** dependências injetadas, sem DOM. O E2E usa nomes literais.
8. **Build sem arquivos web:** a ordem completa está no Item 16.
9. **Chave:** Itens 2 e 14 e manual.
10. **Troca de assinatura no tablet:** Onda 10 e Riscos.
11. **Tela cheia:** adotada.
12. **Trechos antigos:** todos relidos.
13. **Regras sem dono:** auditoria encerrada. Nenhuma onda altera `src/engine/**` ou `src/bot/**`.

## Decisões
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Segundo plano | `visibilitychange`; plugin App | **Plugin no app, página no navegador, nunca os dois.** `visibilitychange` já funcionou no tablet e é o plano B se o plugin falhar. |
| Pausa | cada parte se pausa; um controlador | **Um controlador**, que soma os motivos "pausa" e "segundo plano". Voltar ao app não encerra uma pausa aberta. |
| Volta do segundo plano | abrir a pausa; seguir | **Seguir do mesmo ponto**, como hoje. |
| Tela acesa | Wake Lock da página; Keep Awake | **Keep Awake 8.0.1.** Só liga e desliga `FLAG_KEEP_SCREEN_ON`, sem permissão. |
| Vibração | Haptics; `navigator.vibrate` | **Manter `navigator.vibrate`.** A permissão já está no manifesto. |
| Áreas seguras | novas variáveis; `env()` atual | **Manter `env()`.** O `SystemBars` já trata os dois casos (ver Descobertas). Resta testar com recorte de câmera. |
| Qualidade gráfica | menu; níveis salvos; queda automática | **Queda automática na sessão.** O tablet mede 11,2 ms de mediana e não precisa dela; é proteção para aparelhos mais fracos. |
| "Variar" | deixar; adiar a segunda faixa; transmitir | **Adiar a segunda faixa.** Mantém a mistura de 3 s e encurta o tempo com duas na memória. |
| Splash | plugin; tema nativo | **Tema nativo**, sem dependência nova. |
| Assinatura | segredo no GitHub; local | **Local.** O repositório é público. |
| Backup do Android | ligado; desligado | **Desligado.** Os nomes digitados não vão para a nuvem. |

**Cortado da 1.0:** Haptics, menu de qualidade, AVD de tablet API 36, script agregador de verificação, online, estatísticas, conquistas, outros idiomas, novos modos, anúncios, telemetria e publicação automática.

## Descobertas que zeraram ambiguidade
- **Áreas seguras:** com WebView 140 ou mais novo, `SystemBars.java` repassa as margens à página. Nos mais antigos, aplica o espaço por fora e zera as margens. Nos dois casos o `env()` atual serve.
- **Atividade:** `BridgeActivity.java:97` avisa "ativo" em `onResume`, e `:118` avisa "inativo" em `onStop`. É isso que o evento `appStateChange` repassa.
- **Diálogos:** `src/partida/estilo.css:1-5` zera as margens e tira a centralização do `<dialog>`.
- **Ajustes duplicados:** `som-controles.ts:17` guarda uma cópia própria. Sem sincronizar, um ajuste feito na pausa seria desfeito pelo próximo toque no som.
- **Memória do "Variar":** decodificadas em 48 kHz estéreo, as faixas ocupam de 9 a 63 MB. O pior par (Polca e Caixinha) soma cerca de 113 MB. Hoje a segunda é decodificada logo no início da primeira.
- **Contexto gráfico:** ao recuperar o contexto, o Three.js refaz o próprio estado (`onContextRestore`), mas nada redesenha o mapa de ambiente gerado na GPU.
- **SDK:** API 36 e build-tools 35.0.0 estão instalados; não há `android/local.properties` nem `ANDROID_HOME` definidos.

## Fluxo: hoje e depois
```mermaid
flowchart LR
    subgraph Hoje
      A["X ou voltar"] --> B["Janela própria: sair?"]
      C["Segundo plano"] --> D["visibilitychange"]
    end
    subgraph Depois
      E["Pausar ou voltar"] --> G["Andamento"]
      F["Segundo plano pelo plugin"] --> G
      G --> H["Cena, música, efeitos e tela acesa"]
    end
```

## Cenários
| Cenário | Resultado esperado |
|---|---|
| Abrir, recarregar ou retomar ⭐ | igual a hoje |
| Pausar durante dado, salto ou vez do robô 🆕 | congela e continua do mesmo ponto |
| Minimizar com a pausa aberta 🆕 | na volta, continua pausado |
| Voltar na partida 🆕 | fecha confirmação, painel de som ou pausa; sem nada aberto, pausa |
| Voltar no resultado | vai ao início |
| Fim da partida 🆕 | classificação completa; a tela pode apagar |
| Escolher peão 🆕 | por toque no peão ou por botão numerado |
| WebGL indisponível 🆕 | mensagem e botão Menu |

---

## Itens de mudança

### Área A — Base (Onda 1)

#### Item 1 — Dependência, versão e comandos · `package.json:4`, `:10`, `:13` · Confiança: alta
**Before:**
```json
  "version": "0.1.0",
```
```json
    "test": "vitest run"
```
```json
    "@capacitor/android": "8.7.2",
```
**After:**
```json
  "version": "1.0.0",
```
```json
    "test": "vitest run",
    "e2e": "node tests/e2e/rodar.mjs",
    "apk:verificar": "node scripts/verificar-apk.mjs"
```
```json
    "@capacitor-community/keep-awake": "8.0.1",
    "@capacitor/android": "8.7.2",
```
Depois: `npm install`, `npm run build` e `npx cap sync android`. Incluir no commit o lock, `android/app/capacitor.build.gradle` e `android/capacitor.settings.gradle`.

#### Item 2 — Proteger chaves · `.gitignore:11` · Confiança: alta
**Before:**
```
*.keystore
```
**After:**
```
*.keystore
*.p12
*.pfx
*.pem
```

#### Item 3 — Cor única da moldura · `src/shared/tokens.css:12` · Confiança: alta
**Before:**
```css
  --toque-min: 48px;
```
**After:**
```css
  --toque-min: 48px;
  /* Borda do tabuleiro, igual no início e na partida. */
  --moldura: #0f6fd1;
```

#### Item 4 — Tela acesa e segundo plano · `src/plataforma/aparelho.ts` (novo) · Confiança: alta
**Before:** o arquivo não existe. Hoje quem trata é `src/partida/atividade.ts:19`:
```ts
  doc.addEventListener('visibilitychange', conferir);
```
**After:**
```ts
/** Tela acesa e segundo plano: no app, pelos plugins; no navegador, pela própria página. */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';

/** Uma única fonte por ambiente. Informa também o estado atual, logo ao ligar. */
export function ouvirAtividade(
  tratar: (ativo: boolean) => void,
  nativo = Capacitor.isNativePlatform(),
  app: Pick<typeof App, 'addListener' | 'getState'> = App,
  doc: Pick<Document, 'hidden' | 'addEventListener'> = document,
): void {
  if (nativo) {
    void app.addListener('appStateChange', ({ isActive }) => tratar(isActive));
    void app.getState().then(({ isActive }) => tratar(isActive));
    return;
  }
  doc.addEventListener('visibilitychange', () => tratar(!doc.hidden));
  tratar(!doc.hidden);
}

/** O sinal fica na janela do Android e sobrevive à troca de página: quem liga precisa desligar. */
export function manterTelaAcesa(acesa: boolean): void {
  if (!Capacitor.isNativePlatform()) return;
  void (acesa ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {});
}
```
Teste (`tests/plataforma/aparelho.test.ts`): no modo nativo, só o plugin é ouvido; no navegador, só a página; o estado inicial chega nos dois.

### Área B — Partida (Onda 2)

#### Item 5 — Controle único de parada · `src/partida/atividade.ts:1-21` · Confiança: alta
**Before:**
```ts
export function pausarAoOcultar(
  doc: Pick<Document, 'hidden' | 'addEventListener'>,
  cena: { pausar(): void; continuar(): void },
  efeitos: { suspender(): void; retomar(): void },
): void {
```
**After (arquivo inteiro):**
```ts
/** O único lugar que para e retoma a partida: pausa e segundo plano se somam. */
interface Audio {
  suspender(): void;
  retomar(): void;
}
interface Partes {
  cena: { pausar(): void; continuar(): void };
  musica: Audio;
  efeitos: Audio;
  telaAcesa: (acesa: boolean) => void;
}

export function criarAndamento({ cena, musica, efeitos, telaAcesa }: Partes) {
  let pausada = false;
  let oculta = false;
  let acabou = false;
  let parada = false;

  const conferir = () => {
    const parar = pausada || oculta;
    if (parar !== parada) {
      parada = parar;
      if (parar) {
        cena.pausar();
        musica.suspender();
      } else {
        musica.retomar();
        cena.continuar();
      }
    }
    telaAcesa(!parar && !acabou);
  };
  conferir();

  return {
    /** Os efeitos seguem ligados, para os botões da pausa terem som. */
    pausar(sim: boolean): void {
      pausada = sim;
      conferir();
    },
    ocultar(sim: boolean): void {
      if (sim === oculta) return;
      oculta = sim;
      if (sim) efeitos.suspender();
      else efeitos.retomar();
      conferir();
    },
    /** Partida terminada: a tela já pode apagar. */
    encerrar(): void {
      acabou = true;
      conferir();
    },
  };
}
```
Testes: pausar, ocultar e reaparecer mantém parado; continuar retoma uma única vez; encerrar libera a tela.

#### Item 6 — Página e HUD · `jogo.html:11-32`, `src/partida/hud.ts` · Confiança: alta
**Before (`jogo.html:11`, `:16`, `:20-22`):**
```html
    <canvas id="cena" aria-label="Tabuleiro de Ludo"></canvas>
```
```html
        <button id="lancar" type="button" aria-label="Lançar o dado" disabled></button>
```
```html
      <button id="sair" type="button" aria-label="Sair da partida">✕</button>
    </div>
    <div id="janela" class="veu" hidden>
```
**After:** o bloco `#janela` sai inteiro, das linhas 22 a 32. O `<script>` da linha 33 fica.
```html
    <canvas id="cena" role="img" aria-label="Tabuleiro de Ludo"></canvas>
```
```html
        <button id="lancar" type="button" aria-label="Lançar o dado" disabled></button>
        <div id="peoes" role="group" aria-label="Escolha o peão" hidden></div>
```
```html
      <button id="pausar" type="button" aria-label="Pausar">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
      </button>
    </div>
```
**Before (`hud.ts:17-18`, `:39`, `:49-52`, `:64`, `:74`):**
```ts
/** Forma de cada cor, para quem não distingue as cores. */
const FORMAS: Readonly<Record<Cor, string>> = { vermelho: '●', verde: '▲', amarelo: '■', azul: '◆' };
```
```ts
  readonly botaoSair = obter<HTMLButtonElement>('sair');
```
```ts
      const selo = elemento('span', 'selo', simbolo(p));
      const forma = elemento('span', 'forma', FORMAS[p.cor]);
      forma.setAttribute('aria-label', p.cor);
      selo.append(forma);
```
```ts
      item.classList.toggle('vez', jogador.cor === corDaVez);
```
```ts
    this.botaoDado.style.setProperty('--cor', `var(--${corDaVez})`);
```
**After:** `FORMAS` sai e entra `import { SIMBOLO_COR } from '../ui/cores';`. Saem também a interface `Janela` (`:27-35`) e os métodos `abrirJanela`, `fecharJanela` e `janelaAberta` (`:98-124`).
```ts
  readonly botaoPausa = obter<HTMLButtonElement>('pausar');
  private caixaPeoes = obter('peoes');
  private numeros: { el: HTMLElement; peao: number }[] = [];
  private onde: (peao: number) => { x: number; y: number } = () => ({ x: 0, y: 0 });
```
```ts
      const selo = elemento('span', 'selo', simbolo(p));
      const forma = elemento('span', 'forma', SIMBOLO_COR[p.cor]);
      forma.setAttribute('role', 'img');
      forma.setAttribute('aria-label', p.cor);
      selo.append(forma);
      dados.querySelector('.chegadas')!.setAttribute('role', 'img');
```
```ts
      item.classList.toggle('vez', jogador.cor === corDaVez);
      item.setAttribute('aria-current', String(jogador.cor === corDaVez));
```
```ts
    this.botaoDado.style.setProperty('--cor', `var(--${corDaVez})`);
    this.caixaPeoes.style.setProperty('--cor', `var(--${corDaVez})`);
```
Métodos novos:
```ts
  /** Um botão numerado por escolha, no lugar do dado; o mesmo número aparece sobre o peão. */
  oferecerPeoes(
    opcoes: { peao: number; descricao: string }[],
    onde: (peao: number) => { x: number; y: number },
    escolher: (peao: number) => void,
  ): void {
    this.onde = onde;
    this.caixaPeoes.replaceChildren(
      ...opcoes.map(({ peao, descricao }) => {
        const botao = elemento('button', 'peao-botao', String(peao + 1));
        botao.setAttribute('type', 'button');
        botao.setAttribute('aria-label', `Mover peão ${peao + 1}: ${descricao}`);
        botao.addEventListener('click', () => escolher(peao));
        return botao;
      }),
    );
    this.numeros = opcoes.map(({ peao }) => {
      const el = elemento('span', 'peao-numero', String(peao + 1));
      el.setAttribute('aria-hidden', 'true');
      return { el, peao };
    });
    // no começo da HUD, para os controles ficarem por cima
    obter('hud').prepend(...this.numeros.map((n) => n.el));
    this.botaoDado.hidden = true;
    this.caixaPeoes.hidden = false;
    this.reposicionarPeoes();
  }

  reposicionarPeoes(): void {
    for (const { el, peao } of this.numeros) {
      const { x, y } = this.onde(peao);
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  }

  recolherPeoes(): void {
    for (const { el } of this.numeros) el.remove();
    this.numeros = [];
    this.caixaPeoes.hidden = true;
    this.botaoDado.hidden = false;
  }
```

#### Item 7 — Escolha por botão e estado final · `src/partida/partida.ts:24`, `:86`, `:130-134` · Confiança: alta
**Before:**
```ts
    private aoVencer: (vencedor: Participante) => void,
```
```ts
    this.aoVencer(vencedor);
```
```ts
      this.hud.mensagem(`Tirou ${valor}: escolha um peão`);
      this.cena.destacar(vez.cor, jogadas);
      peao = await new Promise<number>((escolher) => (this.esperandoPeao = { jogadas, escolher }));
      this.esperandoPeao = null;
      this.cena.apagarDestaques();
```
**After:**
```ts
    private aoVencer: (final: EstadoJogo) => void,
```
```ts
    this.aoVencer(this.estado);
```
```ts
      this.hud.mensagem(`Tirou ${valor}: escolha um peão`);
      this.cena.destacar(vez.cor, jogadas);
      // peões na mesma casa fazem a mesma jogada: um botão só
      const opcoes = jogadas.filter((j, i) => jogadas.findIndex((o) => o.de === j.de) === i);
      peao = await new Promise<number>((escolher) => {
        this.esperandoPeao = { jogadas, escolher };
        this.hud.oferecerPeoes(
          opcoes.map((j) => ({ peao: j.peao, descricao: descreverJogada(j) })),
          (n) => this.cena.pontoDoPeao(vez.cor, n),
          escolher,
        );
      });
      this.esperandoPeao = null;
      this.hud.recolherPeoes();
      this.cena.apagarDestaques();
```
**`src/partida/descricao.ts` (novo):**
```ts
import { BASE, CENTRO } from '../engine/tabuleiro';
import type { Jogada } from '../engine/tipos';
import { NOME_COR } from '../ui/cores';

/** O que a jogada faz, em poucas palavras, para o leitor de tela. */
export function descreverJogada({ de, para, capturas }: Jogada): string {
  const casas = para - de;
  const acao = de === BASE ? 'sai da base' : para === CENTRO ? 'chega ao centro' : `anda ${casas} ${casas === 1 ? 'casa' : 'casas'}`;
  const cores = [...new Set(capturas.map((c) => NOME_COR[c.cor].toLowerCase()))];
  return cores.length ? `${acao} e captura ${cores.join(' e ')}` : acao;
}
```
Em `tests/partida/partida.test.ts`, acrescentar `oferecerPeoes` e `recolherPeoes` à HUD falsa e `pontoDoPeao` à cena falsa. A linha 71 passa a `(e) => (vencedor = e.vencedor ?? '')`. Testes novos: escolher por botão equivale a tocar no peão; peões juntos geram um botão. Em `tests/regras/conducao.test.ts`, fazer os mesmos acréscimos à HUD e à cena falsas; na linha 79, `(v) => (venceu = v.cor)` passa a `(e) => (venceu = e.vencedor ?? '')`. As conferências do oráculo não mudam.

#### Item 8 — Classificação · `src/partida/classificacao.ts` (novo) · Confiança: alta
**Before:** o arquivo não existe. O componente espera `Colocado[]`, do primeiro ao último (`src/ui/componentes/resultado.ts:8-21`).
**After:**
```ts
import { CENTRO } from '../engine/tabuleiro';
import type { EstadoJogo } from '../engine/tipos';
import type { Participante } from '../shared/config';
import type { Colocado } from '../ui/componentes/resultado';

/** Vencedor primeiro; depois, mais peões no centro; no empate, quem andou mais. */
export function classificar(estado: EstadoJogo, participantes: readonly Participante[]): Colocado[] {
  return estado.jogadores
    .map(({ cor, peoes }) => {
      const { nome, avatar } = participantes.find((p) => p.cor === cor)!;
      const noCentro = peoes.filter((p) => p === CENTRO).length;
      return {
        venceu: Number(cor === estado.vencedor),
        noCentro,
        andou: peoes.reduce((soma, p) => soma + p, 0),
        colocado: { cor, nome, avatar, detalhe: `${noCentro} no centro` },
      };
    })
    .sort((a, b) => b.venceu - a.venceu || b.noCentro - a.noCentro || b.andou - a.andou)
    .map((j) => j.colocado);
}
```
O `import type` evita carregar o CSS do componente nos testes em Node.

#### Item 9 — Ligação da partida · `src/partida/main.ts` · Confiança: alta
**9.1 Imports · `:1-2`, `:4`, `:15`**
**Before:**
```ts
import '../shared/tokens.css';
import './estilo.css';
```
```ts
import { peoesParaVencer } from '../engine/motor';
```
```ts
import { pausarAoOcultar } from './atividade';
```
**After:** o import de `peoesParaVencer` sai.
```ts
import '../ui/estilo/base.css';
import './estilo.css';
```
```ts
import { manterTelaAcesa, ouvirAtividade } from '../plataforma/aparelho';
import { criarPausa } from '../ui/componentes/pausa';
import { criarResultado } from '../ui/componentes/resultado';
import { h } from '../ui/dom';
import { criarAndamento } from './atividade';
import { classificar } from './classificacao';
```
`base.css` já importa os tokens e define a Fredoka.

**9.2 Som e andamento · `:46`, `:54-73`**
**Before:**
```ts
  const ajustes = ajustesSalvos();
```
```ts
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
```
**After:**
```ts
  let ajustes = ajustesSalvos();
```
```ts
  const andamento = criarAndamento({ cena, musica, efeitos, telaAcesa: manterTelaAcesa });
  ouvirAtividade((ativo) => andamento.ocultar(!ativo));
  const camadaHud = document.getElementById('hud')!;
  const usarAjustes = (novos: Ajustes) => {
    ajustes = novos;
    guardarAjustes(novos);
    efeitos.definir(novos);
    musica.definir(novos);
  };
  const controlesDeSom = montarControlesDeSom(camadaHud, ajustes, usarAjustes, () => efeitos.toque());
```

**9.3 Vista e fonte · `:82`, `:85`**
**Before:**
```ts
    document.getElementById('hud')!.classList.toggle('ampliado', cena.vistaAlterada);
```
```ts
  window.addEventListener('resize', ajustar);
```
**After:**
```ts
    camadaHud.classList.toggle('ampliado', cena.vistaAlterada);
    hud.reposicionarPeoes();
```
```ts
  window.addEventListener('resize', ajustar);
  // a Fredoka pode mudar a altura da HUD quando termina de carregar
  void document.fonts.ready.then(ajustar);
```

**9.4 Resultado · `:91-92`, `:105-116`**
**Before:**
```ts
  const sairParaMenu = comToque(() => location.replace('index.html'));
  let terminou = estado.fase === 'fim';
```
```ts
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
```
**After:**
```ts
  const sairParaMenu = comToque(() => location.replace('index.html'));
  const recomecar = comToque(() => {
    guardarPosicao(() => sessionStorage, musica.posicao());
    location.replace(urlDaPartida({ ...config, semente: undefined }));
  });
  /** Cobre a partida e leva o foco ao botão principal. */
  const mostrarCamada = (camada: HTMLElement) => {
    camadaHud.inert = true;
    document.body.append(camada);
    camada.querySelector<HTMLElement>('.botao.verde')?.focus();
  };
  let terminou = estado.fase === 'fim';
```
```ts
    (final) => {
      andamento.encerrar();
      mostrarCamada(criarResultado({ classificacao: classificar(final, emOrdem), aoJogarDeNovo: recomecar, aoMenu: sairParaMenu }));
    },
```

**9.5 Pausa e voltar · `:126-141`**
**Before:**
```ts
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
```
**After:**
```ts
  let fecharPausa: (() => void) | null = null;
  const pausar = comToque(() => {
    if (fecharPausa || terminou) return;
    andamento.pausar(true);
    const camada = criarPausa({
      ajustes,
      aoMudarAjustes: (novos) => {
        usarAjustes(novos);
        controlesDeSom.definir(novos);
        efeitos.toque();
      },
      aoContinuar: comToque(() => fecharPausa?.()),
      aoReiniciar: recomecar,
      aoSair: sairParaMenu,
    });
    fecharPausa = () => {
      fecharPausa = null;
      camada.remove();
      camadaHud.inert = false;
      andamento.pausar(false);
      hud.botaoPausa.focus();
    };
    mostrarCamada(camada);
  });
  hud.botaoPausa.addEventListener('click', pausar);
  // fecha o que estiver aberto; sem nada aberto, pausa
  ligarVoltar()(() => {
    if (!document.getElementById('som-painel')!.hidden) document.getElementById('som-mais')!.click();
    else if (fecharPausa) fecharPausa();
    else if (terminou) sairParaMenu();
    else pausar();
  });
```
As confirmações são `<dialog>`, e `src/plataforma/voltar.ts:16-17` já as fecha primeiro.

**9.6 Falha gráfica · `:179`**
**Before:**
```ts
void iniciar();
```
**After:**
```ts
iniciar().catch((erro: unknown) => {
  console.error(erro);
  document.body.append(
    h('div', { class: 'ui camada', role: 'alertdialog', 'aria-label': 'Falha ao abrir a partida' },
      h('div', { class: 'painel cartao-camada' },
        h('h2', {}, 'Não deu para abrir o tabuleiro'),
        h('p', {}, 'Este aparelho não conseguiu mostrar a partida em 3D.'),
        h('a', { class: 'botao verde', href: 'index.html' }, 'Menu'),
      ),
    ),
  );
});
```

#### Item 10 — Controles de som sincronizados · `src/partida/som-controles.ts:16`, `:113-114` · Confiança: alta
**Before:**
```ts
): void {
```
```ts
  pintar();
  hud.append(grupo, painel);
```
**After:**
```ts
): { definir(novos: Ajustes): void } {
```
```ts
  pintar();
  hud.append(grupo, painel);
  return {
    /** Os ajustes mudaram em outro lugar (a pausa). */
    definir(novos) {
      ajustes = novos;
      pintar();
    },
  };
```

#### Item 11 — Pausa com os três sons · `src/ui/componentes/pausa.ts:20`, `:34`, `:39` · Confiança: alta
**Before:**
```ts
  const mudar = (campo: 'som' | 'vibracao') => (ligado: boolean) => {
```
```ts
        interruptor('Som', '', ajustes.som, mudar('som')),
```
```ts
        h('button', { type: 'button', class: 'botao vermelho', onclick: () => confirmar('Sair da partida?', 'O andamento atual será perdido.', 'Sair', o.aoSair) }, 'Sair'),
```
**After:**
```ts
  const mudar = (campo: 'som' | 'musica' | 'vibracao') => (ligado: boolean) => {
```
```ts
        interruptor('Som dos efeitos', '', ajustes.som, mudar('som')),
        interruptor('Música de fundo', '', ajustes.musica, mudar('musica')),
```
```ts
        h('button', { type: 'button', class: 'botao vermelho', onclick: () => confirmar('Sair da partida?', 'Ela fica salva para você continuar depois.', 'Sair', o.aoSair) }, 'Sair'),
```

#### Item 12 — Estilo e capturas da partida · `src/partida/estilo.css`, `scripts/capturas-jogo.mjs` · Confiança: alta
**Before (`estilo.css:16`, `:86-87`, `:207`, `:259`):**
```css
  font-family: ui-rounded, 'Nunito', 'Segoe UI', Roboto, system-ui, sans-serif;
```
```css
.selo,
#janela-selo {
```
```css
#sair {
  position: absolute;
```
```css
  #sair {
    top: auto;
```
**After:** saem as regras das janelas antigas (`:105-109` e `:276-336`).
```css
  font-family: var(--fonte);
```
```css
.selo {
```
```css
/* o reinício de margens acima tira a centralização nativa */
dialog {
  margin: auto;
}
/* mesmo tamanho do dado, para o tabuleiro não se mexer */
#peoes {
  display: grid;
  grid-template-columns: repeat(2, var(--toque-min));
  align-content: center;
  gap: 8px;
  height: 104px;
}
.peao-botao {
  height: var(--toque-min);
  border-radius: 14px;
  border: 4px solid var(--cor);
  background: var(--papel);
  color: var(--tinta);
  font-size: 22px;
  font-weight: 700;
}
.peao-numero {
  position: fixed;
  transform: translate(-50%, -100%);
  min-width: 22px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--tinta);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}
#pausar {
  display: grid;
  place-items: center;
  position: absolute;
```
```css
  #pausar {
    top: auto;
```
**Before (`capturas-jogo.mjs:71`, `:84`):**
```js
    await foto(pagina, `${tela}-inicio`);
```
```js
    await pagina.waitForSelector('#janela:not([hidden])');
```
**After:**
```js
    await foto(pagina, `${tela}-inicio`);
    await pagina.tap('#pausar');
    await pagina.waitForSelector('.camada');
    await foto(pagina, `${tela}-pausa`);
    await pagina.getByRole('button', { name: 'Continuar', exact: true }).tap();
```
```js
    await pagina.waitForSelector('.camada.resultado');
```

### Área C — Cena 3D (Onda 3)

#### Item 13 — Símbolos, moldura, qualidade e recuperação · `src/scene/**` · Confiança: alta

**13.1 Formas · `src/scene/simbolos.ts` (novo)**
**Before:** não existe. As telas já usam ● ▲ ■ ◆ (`src/ui/cores.ts:5`).
**After:**
```ts
/** O símbolo de cada cor como geometria, na mesma correspondência de SIMBOLO_COR. */
import { Shape } from 'three';
import type { Cor } from '../shared/config';

export function formaDaCor(cor: Cor, raio: number): Shape {
  const s = new Shape();
  if (cor === 'vermelho') {
    s.absarc(0, 0, raio, 0, Math.PI * 2, false);
    return s;
  }
  const lados = cor === 'verde' ? 3 : 4;
  const inicio = cor === 'amarelo' ? Math.PI / 4 : Math.PI / 2;
  for (let i = 0; i < lados; i++) {
    const a = inicio + (i * 2 * Math.PI) / lados;
    if (i === 0) s.moveTo(raio * Math.cos(a), raio * Math.sin(a));
    else s.lineTo(raio * Math.cos(a), raio * Math.sin(a));
  }
  return s;
}
```

**13.2 Tabuleiro · `src/scene/tabuleiro3d.ts:43-44`, `:53`, `:78`**
**Before:**
```ts
  por(retanguloArredondado(16.1, 16.1, 1.1), 0, 0, -0.8, -0.06, token('fundo-claro'), 0.18);
  por(retanguloArredondado(15.7, 15.7, 0.9), 0, 0, -0.1, 0, papel, 0.04);
```
```ts
    disco(0.85, c.x, c.z, 0.185, clara);
```
```ts
    if (saida >= 0) por(estrela(0.34), casa.x, casa.z, ALTURA_CASA - 0.01, ALTURA_CASA + 0.012, branco, 0);
```
**After:**
```ts
  por(retanguloArredondado(16.1, 16.1, 0.5), 0, 0, -0.8, 0, token('moldura'), 0.18);
  por(retanguloArredondado(15.2, 15.2, 0.4), 0, 0, -0.1, 0.01, papel, 0.02);
```
```ts
    disco(0.85, c.x, c.z, 0.185, clara);
    por(formaDaCor(cor, 0.55), c.x, c.z, 0.17, 0.2, tinta, 0);
```
```ts
    if (saida >= 0) por(formaDaCor(CORES[saida]!, 0.32), casa.x, casa.z, ALTURA_CASA - 0.01, ALTURA_CASA + 0.012, branco, 0);
```

**13.3 Peões · `src/scene/pecas.ts:46-49`, `:55-56`, `:65-67`; `src/scene/cena.ts:93-95`**
**Before (`pecas.ts`):**
```ts
  readonly visuais: PeaoVisual[];

  constructor(cores: Color[]) {
    const material = new MeshStandardMaterial({ roughness: 0.16, metalness: 0.05 });
```
```ts
    cores.forEach((cor, i) => this.malha.setColorAt(i, cor));
    this.visuais = cores.map(() => ({ posicao: new Vector3(), escala: 1, achatamento: 1 }));
```
```ts
      this.malha.setMatrixAt(i, molde.matrix);
    });
    this.malha.instanceMatrix.needsUpdate = true;
  }
}

export interface Destaque {
```
**After:**
```ts
  readonly visuais: PeaoVisual[];
  /** Uma malha por jogador: a placa branca com o símbolo no alto da cabeça. */
  readonly simbolos: InstancedMesh[];

  constructor(assentos: readonly Cor[]) {
    const cores = assentos.flatMap((cor) => Array.from({ length: 4 }, () => corDoJogador(cor)));
    const material = new MeshStandardMaterial({ roughness: 0.16, metalness: 0.05 });
```
```ts
    cores.forEach((cor, i) => this.malha.setColorAt(i, cor));
    this.visuais = cores.map(() => ({ posicao: new Vector3(), escala: 1, achatamento: 1 }));
    const daPlaca = new MeshLambertMaterial({ vertexColors: true });
    this.simbolos = assentos.map((cor) => {
      const m = new InstancedMesh(placaDoPeao(cor), daPlaca, 4);
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.frustumCulled = false;
      return m;
    });
```
```ts
      this.malha.setMatrixAt(i, molde.matrix);
      this.simbolos[Math.floor(i / 4)]!.setMatrixAt(i % 4, molde.matrix);
    });
    for (const m of [this.malha, ...this.simbolos]) m.instanceMatrix.needsUpdate = true;
  }
}

export interface Destaque {
```
Antes da classe `Peoes`:
```ts
/** Cobre o topo da esfera, que termina em 1,267. */
function placaDoPeao(cor: Cor): BufferGeometry {
  const disco = new CylinderGeometry(0.2, 0.2, 0.13, 20).translate(0, 1.21, 0);
  const simbolo = placa(formaDaCor(cor, 0.15), 1.27, 1.29, 0);
  return mergeGeometries([pintar(disco, new Color('#ffffff')), pintar(simbolo, token('tinta'))]);
}
```
Imports: `BufferGeometry`, `Color` (agora como valor), `CylinderGeometry`, `MeshLambertMaterial`, `mergeGeometries`, `Cor`, `formaDaCor`, `corDoJogador`, `pintar`, `placa` e `token`.

**Before (`cena.ts:93-95`):**
```ts
    const coresDosPeoes: Color[] = this.cores.flatMap((cor) => Array.from({ length: 4 }, () => corDoJogador(cor)));
    this.peoes = new Peoes(coresDosPeoes);
    this.cena.add(criarTabuleiro(), this.contorno.malha, this.peoes.malha, this.destaques.malha, this.dado, this.particulas.malha);
```
**After:**
```ts
    this.peoes = new Peoes(this.cores);
    this.cena.add(criarTabuleiro(), this.contorno.malha, this.peoes.malha, ...this.peoes.simbolos, this.destaques.malha, this.dado, this.particulas.malha);
```

**13.4 Qualidade automática · `src/scene/qualidade.ts` (novo); `src/scene/cena.ts:32`, `:81-83`, `:111-113`, `:228`**
```ts
/** Baixa a qualidade quando o aparelho não acompanha. Vale só para a sessão e nunca sobe. */
const NIVEIS = [
  { pixels: 2_600_000, sombra: true },
  { pixels: 1_600_000, sombra: true },
  { pixels: 1_000_000, sombra: false },
] as const;
/** Quadros animados por avaliação. */
const AMOSTRA = 90;
/** Mediana, em ms, acima da qual a animação já não parece contínua. */
const LIMITE = 25;

export class Qualidade {
  private nivel = 0;
  private tempos: number[] = [];

  get atual(): (typeof NIVEIS)[number] {
    return NIVEIS[this.nivel]!;
  }

  /** Devolve true quando baixou um nível. */
  registrar(ms: number): boolean {
    if (this.nivel === NIVEIS.length - 1 || this.tempos.push(ms) < AMOSTRA) return false;
    const mediana = this.tempos.sort((a, b) => a - b)[AMOSTRA / 2]!;
    this.tempos = [];
    if (mediana <= LIMITE) return false;
    this.nivel++;
    return true;
  }
}
```
**Before (`cena.ts`):**
```ts
const PIXELS_MAXIMOS = 2_600_000;
```
```ts
    const sol = new DirectionalLight(0xfff4e2, 1.5);
    sol.position.set(-7, 16, 8);
    sol.castShadow = true;
```
```ts
    const limite = Math.sqrt(PIXELS_MAXIMOS / (largura * altura));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limite));
    this.renderer.setSize(largura, altura, false);
```
```ts
    const passo = this.relogio.avancar(delta);
```
**After:** a constante sai. Entram os campos `private qualidade = new Qualidade();` e `private sol = new DirectionalLight(0xfff4e2, 1.5);`.
```ts
    const { sol } = this;
    sol.position.set(-7, 16, 8);
    sol.castShadow = true;
```
```ts
    this.aplicarQualidade();
```
```ts
    const passo = this.relogio.avancar(delta);
    if (passo.desenhar && !this.relogio.parado && this.qualidade.registrar(delta)) this.aplicarQualidade();
```
```ts
  private aplicarQualidade(): void {
    const { pixels, sombra } = this.qualidade.atual;
    const limite = Math.sqrt(pixels / (this.largura * this.altura));
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, limite));
    this.renderer.setSize(this.largura, this.altura, false);
    this.sol.castShadow = sombra;
    this.sujo = true;
  }
```

**13.5 Contexto recuperado · `src/scene/cena.ts:75-78`, `:105`**
**Before:**
```ts
    const gerador = new PMREMGenerator(this.renderer);
    this.cena.environment = gerador.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cena.environmentIntensity = 0.55;
    gerador.dispose();
```
```ts
    canvas.addEventListener('webglcontextrestored', () => this.redesenhar());
```
**After:** as quatro linhas viram o método `private criarAmbiente(): void`, chamado no mesmo ponto do construtor.
```ts
    canvas.addEventListener('webglcontextrestored', () => {
      // o mapa de ambiente foi desenhado na GPU e se perde junto com o contexto
      this.criarAmbiente();
      this.redesenhar();
    });
```
Testes: `simbolos.test.ts` (quatro formas distintas, dentro do raio) e `qualidade.test.ts` (11 ms não baixa; 33 ms baixa até o último nível; um pico isolado não baixa).

### Área D — Telas (Onda 4)

#### Item 14a — Moldura, tela liberada e medidas do tablet · `src/ui/fundo/cena.ts:51`, `src/ui/main.ts:39`, `scripts/capturas-telas.mjs:16`, `:160` · Confiança: alta
**Before:**
```ts
  const base = solido(new RoundedBoxGeometry(10.8, 0.7, 10.8, 4, 0.3), plastico('#0f6fd1'));
```
```ts
aplicarMovimento();
```
```js
  '800x1280': { width: 800, height: 1280 },
```
```js
  const teclado = { '412x915': 380, '915x412': 210, '1280x800': 380, '800x1280': 420 }[medida];
```
**After:**
```ts
  // mesma cor da partida; a borda tem a mesma proporção (10,8 para 10 e 16,1 para 15)
  const moldura = getComputedStyle(document.documentElement).getPropertyValue('--moldura').trim();
  const base = solido(new RoundedBoxGeometry(10.8, 0.7, 10.8, 4, 0.3), plastico(moldura));
```
```ts
// quem veio da partida pode ter deixado a tela presa acesa
manterTelaAcesa(false);
aplicarMovimento();
```
```js
  '800x1280': { width: 800, height: 1280 },
  // px CSS do Redmi Pad 2
  '711x1138': { width: 711, height: 1138 },
  '1138x711': { width: 1138, height: 711 },
```
```js
  const teclado = { '412x915': 380, '915x412': 210, '1280x800': 380, '800x1280': 420, '711x1138': 420, '1138x711': 330 }[medida];
```
Import em `main.ts`: `import { manterTelaAcesa } from '../plataforma/aparelho';`. A fila de três páginas não muda.

### Área E — Música (Onda 5)

#### Item 14b — Segunda faixa só perto do fim · `src/musica/tocador.ts:46`, `:173-174`, `:182-199` · Confiança: alta
**Before:**
```ts
const CRUZA = 3;
```
```ts
    geracao++;
    carregando = null;
```
```ts
  /** No "Variar", a seguinte fica agendada no relógio do áudio: minimizar não atrapalha. */
  function agendarProxima(de: Toque, tentativas = faixas.length): void {
    const g = geracao;
```
```ts
        if (valida() && tentativas > 1) agendarProxima(de, tentativas - 1);
```
**After:**
```ts
const CRUZA = 3;
/** Segundos antes da mistura para decodificar a seguinte: folga para o aparelho lento. */
const ANTECEDENCIA = 15;
```
```ts
    geracao++;
    clearTimeout(espera);
    carregando = null;
```
```ts
  /** No "Variar", duas faixas decodificadas passam de 100 MB: a seguinte só entra perto do fim. */
  function agendarProxima(de: Toque): void {
    clearTimeout(espera);
    if (atual !== de || !audio) return;
    const falta = de.zero + de.duracao - CRUZA - ANTECEDENCIA - audio.contexto.currentTime;
    // com o app minimizado o relógio do áudio para e este não: confere de novo, sem pressa
    if (falta > 0) espera = setTimeout(() => agendarProxima(de), Math.max(1, falta) * 1000);
    else carregarProxima(de);
  }

  /** Depois de carregada, fica agendada no relógio do áudio. */
  function carregarProxima(de: Toque, tentativas = faixas.length): void {
    const g = geracao;
```
```ts
        if (valida() && tentativas > 1) carregarProxima(de, tentativas - 1);
```
Declarar `let espera: ReturnType<typeof setTimeout> | undefined;` junto de `geracao` (`:87`). O pico no instante da troca continua; o que cai é o tempo com duas faixas.

Testes, com relógio falso: no começo há uma só faixa carregada; perto do fim a segunda entra com mistura; minimizada, não carrega; desligar cancela a espera. Adaptar os dois testes de `describe('variar')`.

### Área F — Android nativo (Onda 6)

#### Item 14c — Assinatura e versão · `android/app/build.gradle:1`, `:11`, `:19-21` · Confiança: alta
**Before:**
```groovy
apply plugin: 'com.android.application'
```
```groovy
        versionName "1.0"
```
```groovy
    buildTypes {
        release {
            minifyEnabled false
```
**After:**
```groovy
apply plugin: 'com.android.application'

// Fica fora do repositório. Sem a variável, o release sai sem assinatura.
def arquivoChave = System.getenv('LUDO_KEYSTORE_PROPERTIES')
def chave = new Properties()
if (arquivoChave) { file(arquivoChave).withInputStream { chave.load(it) } }
```
```groovy
        versionName "1.0.0"
```
```groovy
    signingConfigs {
        if (arquivoChave) {
            release {
                storeFile file(chave['storeFile'])
                storePassword chave['storePassword']
                keyAlias chave['keyAlias']
                keyPassword chave['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            if (arquivoChave) { signingConfig signingConfigs.release }
            minifyEnabled false
```

#### Item 15 — Ícone, abertura e backup · `android/app/src/main/**`, `recursos/**`, `scripts/gerar-icones.mjs` · Confiança: alta
**Before (`AndroidManifest.xml:5`):**
```xml
        android:allowBackup="true"
```
**After:**
```xml
        android:allowBackup="false"
```
**Before (`values/styles.xml:15`, `:19-21`):**
```xml
        <item name="android:background">@null</item>
```
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
```
**After:**
```xml
        <item name="android:background">@null</item>
        <item name="android:windowBackground">@color/ic_launcher_background</item>
```
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_icone</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
```
**Before (`values/ic_launcher_background.xml:3`):**
```xml
    <color name="ic_launcher_background">#FFFFFF</color>
```
**After:**
```xml
    <color name="ic_launcher_background">#17375E</color>
```
**Before (`mipmap-anydpi-v26/ic_launcher.xml:4` e `ic_launcher_round.xml:4`):**
```xml
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
```
**After:**
```xml
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>
```
**`drawable/ic_launcher_monochrome.xml` (novo):**
```xml
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <group android:translateX="33.6" android:translateY="28.5" android:scaleX="0.85" android:scaleY="0.85">
        <path android:fillColor="#FFFFFF" android:pathData="M8,52c0,-12 9,-17 11,-27h10c2,10 11,15 11,27 -8,5 -24,5 -32,0z"/>
        <path android:fillColor="#FFFFFF" android:pathData="M12,16a12,12 0,1 1,24 0a12,12 0,1 1,-24 0z"/>
    </group>
</vector>
```
**`recursos/icone.svg` (novo), dentro da zona segura do ícone adaptável:**
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <g transform="translate(24 26) scale(.85)" stroke="#fff" stroke-width="2.5">
    <path d="M8 52c0-12 9-17 11-27h10c2 10 11 15 11 27-8 5-24 5-32 0z" fill="#e8353b"/>
    <circle cx="24" cy="16" r="12" fill="#e8353b"/>
  </g>
  <g transform="rotate(10 66 66)">
    <rect x="54" y="54" width="24" height="24" rx="6" fill="#fff8ec"/>
    <g fill="#1d2433"><circle cx="60" cy="60" r="2.2"/><circle cx="66" cy="66" r="2.2"/><circle cx="72" cy="72" r="2.2"/></g>
  </g>
</svg>
```
`scripts/gerar-icones.mjs` abre o SVG no Chrome pelo Playwright e grava com `omitBackground`:
- `ic_launcher_foreground.png`: 108, 162, 216, 324 e 432 px (mdpi a xxxhdpi), transparente;
- `ic_launcher.png` e `ic_launcher_round.png`: 48, 72, 96, 144 e 192 px, com fundo `#17375e`, cantos arredondados e círculo;
- `drawable-xxhdpi/splash_icone.png`: 864 px, transparente;
- `docs/loja/icone-512.png`: 512 px, com fundo e sem transparência.

Saem os 11 arquivos `drawable*/splash.png`. O usuário vê o ícone antes da Onda 9; trocá-lo depois é só editar o SVG e rodar o script.

### Área G — CI e E2E (Onda 7)

#### Item 16 — CI, verificador do APK e E2E · arquivos novos · Confiança: alta no desenho; o runner só se confirma na primeira execução
**Before:** `.github/`, `tests/e2e/` e `scripts/verificar-apk.mjs` não existem.

**After (`.github/workflows/ci.yml`):**
```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true
jobs:
  testes:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    strategy:
      fail-fast: false
      matrix:
        parte: [1, 2]
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx vitest run --shard=${{ matrix.parte }}/2
  e2e:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: node tests/e2e/rodar.mjs
  android:
    runs-on: ubuntu-24.04
    timeout-minutes: 25
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with: { node-version: 22, cache: npm }
      - uses: actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880 # v6.3.0
        with: { distribution: temurin, java-version: 21, cache: gradle }
      - run: npm ci
      - run: npm run build
      - run: npx cap sync android
      - run: bash ./gradlew assembleRelease
        working-directory: android
      - run: node scripts/verificar-apk.mjs android/app/build/outputs/apk/release/app-release-unsigned.apk
```
O `npm run build` já inclui o `tsc`.

**`scripts/verificar-apk.mjs <apk>`:** usa `aapt2 dump badging` das build-tools mais novas em `ANDROID_HOME`. Reprova se faltar qualquer condição:
- pacote `br.com.ludo3d`, versão 1.0.0, mínimo 24 e alvo 36;
- sem `application-debuggable` e sem `native-code`;
- permissões exatas: `android.permission.VIBRATE` e `br.com.ludo3d.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`;
- com `--assinado`, `java -jar <build-tools>/lib/apksigner.jar verify --print-certs` termina sem erro.

**`tests/e2e/rodar.mjs`:** Vite de desenvolvimento com `port: 0`, Chrome instalado, WebGL por software no CI (`--use-angle=swiftshader --enable-unsafe-swiftshader`), duas páginas por vez, em 412×915 e 1138×711. Qualquer erro no console reprova.
1. Nova partida, começar, lançar o dado e recarregar: a partida continua.
2. Pausar na vez do robô: o estado salvo não muda; ao continuar, muda.
3. Pausar, ocultar e reaparecer: segue pausado.
4. `Escape` na partida, na confirmação, na pausa, no resultado e nas telas.
5. Escolher peão pelo botão, com `?pular=260`.
6. `?pular=fim`: classificação com 2, 3 e 4 participantes; "Jogar de novo" abre outra partida.
7. Save inválido: "Continuar partida" não aparece.
8. `WEBGL_lose_context`: após restaurar, a imagem é equivalente à anterior.

**Nomes fixados entre as Ondas 2 e 7:** botões `Lançar o dado`, `Pausar`, `Continuar`, `Reiniciar`, `Sair`, `Jogar de novo`, `Menu` e `Mover peão N: …`; diálogos `Partida pausada` e `Resultado da partida`.

### Área H — Loja e manual (Onda 8)

#### Item 17 — Material da loja e manual · `docs/loja/**`, `docs/manual.md`, `scripts/capturas-loja.mjs` (novos) · Confiança: alta
**Before:** os arquivos não existem.
**After:**
- `docs/loja/ficha.md`: título de até 30 caracteres, descrição curta de até 80 e completa de até 4.000, categoria e respostas de segurança dos dados (nada coletado nem compartilhado).
- `docs/loja/privacidade.md`: o app não tem internet, anúncios nem contas; nomes, ajustes e partida ficam no aparelho e somem ao desinstalar. Titular, contato e endereço público entram após a decisão do usuário.
- `docs/loja/roteiro.md`: envio à Play e teste fechado. As exigências anotadas na versão anterior (alvo 36; 12 testadores por 14 dias em conta pessoal nova) são reconferidas na página oficial no dia do envio.
- `scripts/capturas-loja.mjs`: destaque de 1024×500, quatro capturas de telefone e quatro de tablet, com medidas conferidas pelo script.
- `docs/manual.md`: gerar, instalar, atualizar e recuperar. Sobre a chave: `storeFile` com `/`, porque `\` é escape em `.properties`; senhas digitadas no `keytool`, nunca na linha de comando; o caminho real não é publicado.

---

## Ondas

**Regras para todas:**
- **Trabalho pesado, um por vez na máquina:** suíte completa, Gradle, capturas e E2E formam uma fila única.
- **Na onda:** `tsc --noEmit` e só os testes da própria pasta, com `--maxWorkers=2`. A suíte completa roda na integração.
- **Primeiro plano**, sem `sleep` nem consulta repetida. Servidores com `port: 0`.
- **Android:** `ANDROID_HOME` apontando para `%LOCALAPPDATA%\Android\Sdk`, só no processo.
- **Worktree:** `npm ci` ao criar; Android também exige `npm run build` e `npx cap sync android`.
- **Fora do próprio escopo:** não editar; registrar em `DÚVIDAS:`.
- **Registro:** cada onda grava `planos/001-LUDO-3D/agentes/onda-N.md`. A Onda 9 consolida em `docs/`.

```mermaid
flowchart LR
    V["Commit do botão voltar"] --> O1["1 Base"]
    O1 --> O2["2 Partida"]
    O1 --> O3["3 Cena"]
    O1 --> O4["4 Telas"]
    O5["5 Música"] --> O9["9 Integração"]
    O6["6 Android"] --> O9
    O7["7 CI e E2E"] --> O9
    O8["8 Loja"] --> O9
    O2 --> O9
    O3 --> O9
    O4 --> O9
    O9 --> O10["10 Tablet e 1.0"]
```

### Onda 1 — Base — Estado: passou · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda1-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda1-t1.basetree`
- **Objetivo:** dependência, cor e contrato da plataforma prontos.
- **Arquivos:** `package.json`, `package-lock.json`, `.gitignore`, `src/shared/tokens.css`, `src/plataforma/aparelho.ts`, `tests/plataforma/aparelho.test.ts`, `android/app/capacitor.build.gradle`, `android/capacitor.settings.gradle`.
- **Passos:** Itens 1 a 4.
- **Critérios de teste:** `npm ci`, testes de `tests/plataforma`, `npm run build` e `npx cap sync android`.
- **Concluída quando:** os dois plugins aparecem nos arquivos gerados e nenhum comportamento mudou.
- **Depende de:** commit do botão voltar. **Paralelizável com:** 5, 6, 7 e 8.
- **Precisa de servidor/infra:** não. **Worktree viável:** sim.

### Onda 2 — Partida — Estado: em execução · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda2-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda2-t1.basetree`
- **Objetivo:** pausa, resultado, segundo plano, tela acesa e botões de peão.
- **Arquivos:** `jogo.html`, `src/partida/**`, `src/ui/componentes/{pausa,resultado}.ts`, `src/ui/componentes/pausa-resultado.css`, `tests/partida/**` (exceto `geometria.test.ts`), `tests/regras/conducao.test.ts`, `scripts/capturas-jogo.mjs`, `docs/piloto/**`, `docs/piloto.md`.
- **Passos:** Itens 5 a 12.
- **Critérios de teste:** `npx vitest run tests/partida tests/regras/conducao.test.ts`; capturas de início, pausa, meio e fim nas quatro telas, sem erro no console; diálogo centralizado; tabuleiro do mesmo tamanho com dado ou botões; ajuste feito na pausa aparece no controle de som.
- **Concluída quando:** nenhuma referência a `#janela`, `janela-` ou `#sair` resta em `src/partida`, `jogo.html` e `scripts`.
- **Depende de:** 1. **Paralelizável com:** 3 a 8.
- **Precisa de servidor/infra:** Vite local e Chrome. **Worktree viável:** sim.

### Onda 3 — Cena — Estado: em execução · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda3-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda3-t1.basetree`
- **Objetivo:** cor legível por símbolo, moldura igual e proteção para aparelho lento.
- **Arquivos:** `src/scene/**`, `tests/scene/**`, `tests/partida/geometria.test.ts`.
- **Passos:** Item 13. Assinaturas públicas da `Cena` não mudam.
- **Critérios de teste:** `npx vitest run tests/scene tests/partida/geometria.test.ts`; conferência visual nas medidas do Redmi; símbolo do peão com pelo menos 12 px CSS nelas.
- **Concluída quando:** as quatro cores se distinguem em uma captura em tons de cinza.
- **Depende de:** 1. **Paralelizável com:** 2 e 4 a 8.
- **Precisa de servidor/infra:** Vite local e Chrome. **Worktree viável:** sim; imagens de conferência ficam na pasta temporária.

### Onda 4 — Telas — Estado: em execução · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda4-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda4-t1.basetree`
- **Objetivo:** moldura pela cor comum e medidas do tablet cobertas.
- **Arquivos:** `src/ui/fundo/cena.ts`, `src/ui/main.ts`, `scripts/capturas-telas.mjs`, `docs/telas/**`, `tests/ui/**`.
- **Passos:** Item 14a.
- **Critérios de teste:** `npx vitest run tests/ui` e `node scripts/capturas-telas.mjs` sem problemas nas seis medidas completas.
- **Concluída quando:** o início mantém a cor e o script passa.
- **Depende de:** 1. **Paralelizável com:** 2, 3 e 5 a 8.
- **Precisa de servidor/infra:** Vite local e Chrome. **Worktree viável:** sim.

### Onda 5 — Música — Estado: passou · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda5-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda5-t1.basetree`
- **Objetivo:** menos tempo com duas faixas na memória.
- **Arquivos:** `src/musica/tocador.ts`, `tests/musica/tocador.test.ts`.
- **Passos:** Item 14b.
- **Critérios de teste:** `npx vitest run tests/musica`.
- **Concluída quando:** a segunda faixa só carrega a 18 s do fim (15 s antes da mistura).
- **Depende de:** nenhuma. **Paralelizável com:** 1 a 4 e 6 a 8.
- **Precisa de servidor/infra:** não. **Worktree viável:** sim.

### Onda 6 — Android nativo — Estado: passou · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda6-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda6-t1.basetree`
- **Objetivo:** ícone, abertura e release assinável.
- **Arquivos:** `android/app/build.gradle`, `android/app/src/main/**`, `recursos/**`, `scripts/gerar-icones.mjs`, `docs/loja/icone-512.png`.
- **Passos:** Itens 14c e 15. Não editar nem incluir no commit os Gradle gerados pelo `cap sync`.
- **Critérios de teste:** `assembleDebug assembleRelease` numa só chamada, sem chave e depois com chave descartável criada na pasta temporária.
- **Concluída quando:** os dois casos geram APK, `apksigner` valida o segundo e nenhum `splash.png` resta.
- **Depende de:** nenhuma. **Paralelizável com:** 1 a 5, 7 e 8.
- **Precisa de servidor/infra:** Gradle, na fila. **Worktree viável:** sim.

### Onda 7 — CI e E2E — Estado: em verificação · Confiança: alta no desenho
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda7-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda7-t1.basetree`
- **Objetivo:** verificação automática do jogo e do APK.
- **Arquivos:** `.github/**`, `scripts/verificar-apk.mjs`, `tests/e2e/**`.
- **Passos:** Item 16.
- **Critérios de teste:** o verificador reprova um APK de depuração; o cenário 7 e a parte de telas do 4 passam já nesta onda.
- **Concluída quando:** todos os cenários estão escritos. Os que dependem da Onda 2 passam na Onda 9.
- **Depende de:** nenhuma para começar; o cenário 4 só é conferido depois do commit do botão voltar. **Paralelizável com:** 1 a 6 e 8.
- **Precisa de servidor/infra:** Vite local, Chrome e um APK. **Worktree viável:** sim.

### Onda 8 — Loja e manual — Estado: passou · Confiança: alta
- **Faixa:** paralela · **Tentativa:** 1 · **Worktree:** `.claude/worktrees/onda8-t1` · **Basetree:** `planos/001-LUDO-3D/estado/onda8-t1.basetree`
- **Objetivo:** textos, roteiro e script de imagens prontos.
- **Arquivos:** `docs/loja/**` (exceto `icone-512.png`), `docs/manual.md`, `scripts/capturas-loja.mjs`.
- **Passos:** Item 17.
- **Critérios de teste:** o script confere limites de texto e medidas das imagens.
- **Concluída quando:** só restam os dados que dependem do usuário.
- **Depende de:** nenhuma. **Paralelizável com:** 1 a 7.
- **Precisa de servidor/infra:** Vite local e Chrome. **Worktree viável:** sim.

### Onda 9 — Integração e release — Estado: pendente · Confiança: alta
- **Objetivo:** provar o conjunto e gerar APK e AAB assinados.
- **Arquivos:** correções pontuais em qualquer pasta, `README.md`, `docs/**`.
- **Passos, em série:**
  1. juntar 1, 2, 3, 4, 5, 6, 7 e 8, nessa ordem;
  2. `npm ci`, suíte completa, E2E e capturas;
  3. `npm run build`, `npx cap sync android` e Gradle;
  4. CI verde no GitHub;
  5. telefone no emulador API 35 que já existe (`D:/emuladores/iniciar-telefone.ps1`), sem apagar dados de outros apps;
  6. após a decisão da chave, o usuário digita as senhas no `keytool`, e então `assembleRelease bundleRelease`;
  7. gerar as imagens da loja e atualizar os documentos.
- **Critérios de teste:** cenários da tabela; recorte de câmera simulado; fonte do sistema em 1,3x e 2x; processo encerrado no meio da partida; release instalado por cima de release, mantendo a partida.
- **Concluída quando:** o CI está verde e `verificar-apk.mjs --assinado` aprova.
- **Depende de:** 1 a 8; o passo 6 depende da decisão da chave. **Paralelizável com:** nenhuma.
- **Precisa de servidor/infra:** emulador, Gradle e GitHub. **Worktree viável:** não (emulador e chave únicos).

### Onda 10 — Tablet e 1.0 — Estado: pendente · Confiança: alta no roteiro; o resultado depende do aparelho
- **Objetivo:** aceite no Redmi Pad 2.
- **Arquivos:** limites em `src/scene/qualidade.ts`, `docs/piloto.md`, `docs/diario.md`.
- **Passos:**
  1. combinar o horário, porque o tablet está em uso;
  2. avisar que a versão de depuração precisa ser desinstalada uma vez, o que **apaga jogadores, ajustes e partida salva**, e só seguir com o aceite do usuário;
  3. instalar o release e medir 30 s em pé e 30 s deitado;
  4. testar voltar, pausa, minimizar, tela acesa além do tempo de bloqueio, som, vibração, giro e TalkBack;
  5. medir a memória no "Variar" antes, durante e depois de uma troca de faixa;
  6. jogar uma partida Rápida completa e deixar 20 minutos contínuos, para calor e memória.
- **Critérios de teste:** mediana até 16 ms e p95 até 33 ms; menu em até 3 s; memória sem crescimento contínuo entre trocas; qualidade não cai no tablet.
- **Concluída quando:** o usuário aprova; depois, etiqueta `v1.0.0`.
- **Depende de:** 9. **Paralelizável com:** nenhuma.
- **Precisa de servidor/infra:** tablet por USB. **Worktree viável:** não.

## Pontos de validação
- **Felizes:** 1 pessoa contra 3 robôs; 4 pessoas; Clássico e Rápido; jogar de novo mantendo a música.
- **Regressão:** os 344 testes atuais; `?config=`, `semente` e `?pular=`; toque no peão e no dado; pinça; vista padrão; save antigo.
- **Atenção:** pausar durante o confete não faz nada; minimizar com a pausa aberta; desligar a música na pausa e religar no tabuleiro; girar com os números visíveis; dois toques rápidos em botões de peão.

## Riscos
- **`appStateChange` se comportar diferente do esperado** → o teste no emulador vem antes do tablet; o plano B é usar a página também no app, trocando uma condição em `aparelho.ts`.
- **Símbolos custarem quadros** (até quatro desenhos a mais) → medir na Onda 10; a queda automática protege.
- **Troca de assinatura apagar dados do tablet** → aviso e aceite antes; depois disso, atualizações entram por cima.
- **Perda da chave** → cópia de segurança conferida antes de instalar a 1.0.
- **CI sem placa de vídeo** → WebGL por software e telas pequenas; se ficar instável, o E2E continua obrigatório na máquina local.
- **Visual atrair crianças** → a Play pode aplicar a política Famílias; sem coleta nem anúncios, o impacto é menor.
- **Conflito com o commit do botão voltar** → Ondas 2 e 4 partem dele.

## Premissas críticas
1. Toda animação e espera da partida passa pelo `Relogio` da `Cena`; por isso pausar a cena congela tudo.
2. No app, só o plugin informa o segundo plano; no navegador, só a página.
3. Os ouvintes nativos somem na troca de página, mas o sinal de tela acesa permanece.
4. Nenhuma chave, senha ou caminho de chave entra no repositório público.
5. Nenhuma onda de 1 a 8 altera arquivo de outra.
6. O formato da partida salva não muda, e saves atuais continuam válidos.

## Pendências
- **Chave de assinatura** — [decisão do usuário] local e cópia. Bloqueia o passo 6 da Onda 9 e a Onda 10.
- **Público-alvo na Play** — [decisão do usuário] recomendação: 13 anos ou mais, conteúdo livre. Bloqueia só o envio à loja.
- **Página de privacidade** — [decisão do usuário] titular, contato e endereço público. Bloqueia só o envio à loja.
- **Botão voltar** — [lacuna técnica] falta o commit do orquestrador. Bloqueia a Onda 1 e, por ela, as Ondas 2, 3 e 4.
- **Imagem do runner do GitHub** — [lacuna técnica] a presença do SDK 36 só se confirma na primeira execução. Não bloqueia as outras ondas.
