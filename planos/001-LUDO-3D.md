# 001 - Ludo 3D: do piloto à versão 1.0
**Status:** PLANEJANDO
**Modo:** LEVE

## Histórico
- 29/12/2026: rascunho gravado.
- 29/12/2026: piloto e telas no `main` (75 testes, build ok). Before completados com código real.
- 29/12/2026: o usuário antecipou sons e animações. Criados o Item 15 e a Onda 0; Ondas 2, 4 e 5 reduzidas.
- Falta: commit do Capacitor pelo piloto e gate do checker.

## TL;DR
- Ordem: **piloto testado → (0, 1 e 9) → (2, 3, 4, 6, 7 e 8) → 10 → 11**. A Onda 5 já está em execução.
- A **Onda 0** entrega sons e animações e congela a API da `Cena`. Por isso partida (2) e cena (4) seguem em paralelo depois.
- A Onda 1 instala os plugins e cria os contratos que faltam. São três plugins: App, Haptics e Keep Awake.
- Acabamento incluído: Fredoka na partida, molduras iguais, símbolos em bases e peões, botão de pausa e rodapé que não cobre regras.
- O tablet tem fila própria: a medição começa já, e nada sem aparelho espera por ela.

## Decisões
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Paralelismo | fatias por funcionalidade; contratos primeiro e dono por pasta | **Dono por pasta.** Em fatias, som, pausa e salvamento disputariam `partida.ts`. |
| Sons e animações | dentro das Ondas 2 e 4; onda antecipada | **Antecipada**, a pedido do usuário. Ela mexe em `partida.ts`, `main.ts` e `cena.ts`, por isso vem antes da 2 e da 4. |
| Pausa e velocidade | controlar em `Partida`; controlar no relógio da `Cena` | **Relógio da `Cena`.** Toda animação e espera já passa por `animar()`. |
| Símbolos | novo `SIMBOLOS`; `SIMBOLO_COR` existente | **`SIMBOLO_COR`**, de `src/ui/cores.ts`. Remove a cópia `FORMAS` da HUD. |
| Navegação | página única; duas páginas | **Duas.** É o contrato atual e libera a memória 3D ao sair. |
| Salvamento | Preferences; `localStorage` | **`localStorage`.** Já é usado e é síncrono. A semente vai junto: perder a última gravação repete os mesmos dados. |
| Som | arquivos; síntese WebAudio | **Síntese.** Sem licenças nem peso. |
| Qualidade gráfica | opção manual; automática | **Automática**, com `?qualidade=` só para teste. |
| Assinatura | segredo no GitHub; local | **Local.** O repositório é público. |
| Splash | plugin; tema nativo | **Tema nativo.** O 3D da partida não carrega na abertura. |
| Backup do Android | ligado; desligado | **Desligado.** Os nomes não vão para o Google Drive. |

**Cortado da 1.0:** online, música, estatísticas, conquistas, outros idiomas, modos relâmpago/tempo/dois dados, tela cheia imersiva, trava de orientação, anúncios, telemetria e publicação automática.

## Descobertas que zeraram ambiguidade
Fontes do Capacitor lidas nos pacotes 8.x baixados do npm:
- **Botão voltar:** `AppPlugin.java` usa `OnBackPressedCallback`, compatível com o target 36, em que `onBackPressed` não é mais chamado. Sem ouvinte, ele executa `webView.goBack()`.
- **Troca de página:** `BridgeWebViewClient.onPageStarted` chama `bridge.reset()`, que remove todos os ouvintes. Cada página precisa registrar os seus.
- **Áreas seguras:** `SystemBars` já vem no core e, por padrão, injeta `--safe-area-inset-*`. No Android 16 não há como recusar edge-to-edge.
- **Áudio:** `Bridge.java:650` libera áudio sem gesto do usuário.
- **Vibração:** o plugin Haptics já declara `VIBRATE`.
- **Template Capacitor 8:** min 24, compile/target 36, AGP 8.13.0, Gradle 8.14.3 e Java 21. SDK 36 e build-tools 35.0.0 estão instalados.
- **16 KB:** não há `.so` no `@capacitor/android` nem nos plugins escolhidos. App só Java/Kotlin já atende. A página oficial cita hoje 01/02/2027 para atualizações; tratamos como obrigatório desde já.
- **Telas ≥600dp com target 36:** bloqueio de orientação é ignorado (jogos podem ser exceção), coerente com o layout adaptável.
- **Google Play:** target 36 para apps novos desde 31/08/2026. Conta pessoal criada após 13/11/2023 precisa de teste fechado com 12 pessoas por 14 dias seguidos.
- **Verificação de desenvolvedor:** já vale no Brasil para lojas participantes. Instalação direta ainda não é afetada, a expansão global vem em 2027, e adb continua livre.
- **Motor:** `Evento` em `src/engine/tipos.ts:36-46` confirma o Item 4. O estado é JSON e inclui `semente`, que no online fica só no servidor.
- **Retomada:** `Partida.jogar()` decide pela `fase` do estado (`partida.ts:44-50`). Recomeçar em `rolar` ou `mover` já funciona sem outro fluxo.
- **Bateria:** a `Cena` para o `requestAnimationFrame` quando não há animação nem destaque (`cena.ts:155`). O limite de 30 qps parado foi descartado.
- **Resolução:** já há teto de 2,6 milhões de pixels (`cena.ts:25`). No tablet, a proporção cai de 2,25 para cerca de 1,79.
- **Diálogos na partida:** `* { margin: 0 }` (`estilo.css:1-3`) anula a centralização nativa do `<dialog>`. O Item 7 corrige.
- **Permissões:** o piloto removeu `INTERNET`. Falta comprovar no tablet que o app abre assim.

## Cenários
| Cenário | Situação |
|---|---|
| Abrir `jogo.html?config=` ⭐ | referência; passa a salvar e trocar a URL por `?retomar=1` |
| Recarregar ou app encerrado pelo sistema 🆕 | restaura a partida, em vez de criar outra |
| Voltar na partida 🆕 | abre pausa; na pausa, fecha; no resultado, vai ao início |
| Voltar nas telas 🆕 | tela anterior; no início, minimiza |
| Save inválido ou antigo 🆕 | descartado sem erro; "Continuar" não aparece |

---

## Itens de mudança


### Item 1 — Contrato de retomada e validação · `src/shared/config.ts:41-44`, `src/partida/config.ts:62,81` · Confiança: alta
`SIMBOLOS` saiu deste item: o símbolo oficial é `SIMBOLO_COR` (`src/ui/cores.ts:5`).

**Before (`src/shared/config.ts`):**
```ts
/** As telas abrem a partida em `jogo.html?config=<JSON codificado>`. */
export function urlDaPartida(config: ConfigPartida): string {
  return `jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
}
```
**After:** o mesmo trecho, seguido de:
```ts

/** Continua a partida salva. A partida nova troca a própria URL por esta depois do primeiro salvamento. */
export const URL_RETOMAR = 'jogo.html?retomar=1';
```
**Before (`src/partida/config.ts:62` e `:81`):**
```ts
function validar(v: unknown): ConfigPartida | null {
```
```ts
      const config = validar(JSON.parse(texto));
```
**After:**
```ts
export function validarConfig(v: unknown): ConfigPartida | null {
```
```ts
      const config = validarConfig(JSON.parse(texto));
```

### Item 2 — Áreas seguras e moldura · `src/shared/tokens.css:12-13` · Confiança: alta
**Before:**
```css
  --toque-min: 48px;
}
```
**After:**
```css
  --toque-min: 48px;
  /* Borda do tabuleiro, igual no início e na partida. */
  --moldura: #0f6fd1;
  --margem-topo: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  --margem-direita: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
  --margem-base: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
  --margem-esquerda: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
}
```

### Item 3 — Proteger a chave · `.gitignore:12` · Confiança: alta
**Já aplicado:** `keystore.properties` está na linha 12. Nenhuma mudança.

### Item 4 — Contratos entre frentes · `src/shared/contratos.ts` · Confiança: alta
Conferido contra `src/engine/tipos.ts:36-46`. A interface `Efeitos` não muda e pertence à Onda 5. `ControleCena` e `NivelGrafico` saíram: qualidade é assunto interno da cena. `FATOR_VELOCIDADE` foi para o Item 15.

```ts
import type { Evento } from '../engine/tipos';

export type Impacto = 'leve' | 'media' | 'forte';

export interface Plataforma {
  /** O último registrado atende primeiro. Devolve a função que remove. Sem ninguém: minimiza. */
  aoVoltar(tratar: () => void): () => void;
  aoMudarAtividade(tratar: (ativo: boolean) => void): () => void;
  manterTelaAcesa(acesa: boolean): Promise<void>;
  vibrar(impacto: Impacto): Promise<void>;
}

export interface Efeitos {
  definir(ajustes: { som: boolean; vibracao: boolean }): void;
  /** Vibra só quando `humano` for verdadeiro. */
  evento(evento: Evento, contexto: { humano: boolean }): void;
  /** Uma chamada por casa percorrida na animação. */
  passo(): void;
  toque(): void;
  suspender(): void;
  retomar(): void;
}

/** Nomes acessíveis fixos: interface, TalkBack e testes E2E. Iguais aos textos já existentes. */
export const ROTULOS = {
  lancarDado: 'Lançar o dado',
  moverPeao: (n: number) => `Mover peão ${n}`,
  pausar: 'Pausar',
  continuar: 'Continuar',
  reiniciar: 'Reiniciar',
  sair: 'Sair',
  continuarPartida: 'Continuar partida',
  jogarDeNovo: 'Jogar de novo',
  menu: 'Menu',
} as const;
```
- **Dono de `Efeitos`:** se a Onda 5 declarar a interface em `src/efeitos/`, a Onda 1 não a repete: `contratos.ts` só reexporta o tipo. Se a Onda 5 já criar `contratos.ts`, a Onda 1 completa o arquivo.
- `criarEfeitos` recebe só `Pick<Plataforma, 'vibrar'>`, para funcionar antes dos plugins.
- A Onda 1 cria versões inertes de `src/plataforma/index.ts` (`criarPlataforma(): Plataforma`) e de `src/shared/retomada.ts`:
```ts
export interface PartidaSalva { versao: 1; salvaEm: number; config: ConfigPartida; estado: EstadoJogo }
export type DepositoPartida = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const CHAVE_PARTIDA = 'ludo3d.partida';
/** Acesso tardio ao localStorage, como em src/ui/contexto.ts. */
export const depositoPadrao: DepositoPartida;
export function lerPartida(d?: DepositoPartida): PartidaSalva | null;
export function salvarPartida(config: ConfigPartida, estado: EstadoJogo, d?: DepositoPartida): boolean;
export function apagarPartida(d?: DepositoPartida): void;
```

### Item 5 — Dependências e scripts · `package.json:3-26` · Confiança: alta
Before lido em `jogo_ludo-piloto`. O arquivo ainda não tem commit: reconferir na junção.

**Before:**
```json
  "version": "0.1.0",
```
```json
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "@capacitor/android": "8.7.2",
    "@capacitor/core": "8.7.2",
    "three": "^0.188.0"
  },
```
**After:**
```json
  "version": "1.0.0",
```
```json
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "verificar": "node scripts/verificar.mjs",
    "e2e": "node tests/e2e/rodar.mjs",
    "apk:verificar": "node scripts/verificar-apk.mjs"
  },
  "dependencies": {
    "@capacitor-community/keep-awake": "8.0.1",
    "@capacitor/android": "8.7.2",
    "@capacitor/app": "8.1.3",
    "@capacitor/core": "8.7.2",
    "@capacitor/haptics": "8.0.3",
    "three": "^0.188.0"
  },
```
- `scripts/verificar.mjs` (novo) roda ao mesmo tempo `tsc --noEmit`, `vitest run --maxWorkers=3` e `vite build`. Mostra a saída de cada parte e falha se qualquer uma falhar.
- Depois, `npx cap sync android` e commit de `android/app/capacitor.build.gradle` e `android/capacitor.settings.gradle`.

### Item 6 — Fundo nativo · `capacitor.config.ts:3-8` · Confiança: alta
**Já atendido pelo piloto.** Conteúdo lido:
```ts
const config: CapacitorConfig = {
  appId: 'br.com.ludo3d',
  appName: 'Ludo 3D',
  webDir: 'dist',
  backgroundColor: '#17375e',
};
```
Nenhuma mudança. A Onda 1 só confere que o arquivo chegou ao `main`.

### Item 7 — Partida ligada · `src/partida/**`, `jogo.html`, componentes de pausa/resultado · Confiança: alta
Pré-requisito: Onda 0 integrada. Ela altera `main.ts` e `partida.ts`; localizar os trechos pelo texto, pois as linhas mudam.

**7.1 Botão de pausa e fim da janela antiga · `jogo.html:21-36`**
**Before:**
```html
      <button id="sair" type="button" aria-label="Sair da partida">✕</button>
    </div>
    <div id="janela" class="veu" hidden>
```
*(segue até o `</div>` que fecha `#janela`, na linha 36)*
**After:** o bloco `#janela` inteiro sai.
```html
      <button id="pausar" type="button" aria-label="Pausar">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" /></svg>
      </button>
    </div>
```
Em `#controle`, depois de `#lancar` (linha 18), entra `<div id="peoes" hidden></div>`.

**7.2 Início, retomada e salvamento · `src/partida/main.ts:9-19`**
**Before:**
```ts
async function iniciar(): Promise<void> {
  const { config, recusada } = lerConfig(location.search);
  const { participantes, regras } = config;
  // a semente nasce aqui fora: o motor não usa relógio nem Math.random
  const semente = config.semente ?? crypto.getRandomValues(new Uint32Array(1))[0]!;
  let estado = criarPartida(participantes.map((p) => p.cor), regras, semente);
```
**After:**
```ts
async function iniciar(): Promise<void> {
  const retomar = new URLSearchParams(location.search).has('retomar');
  const salva = retomar ? lerPartida() : null;
  if (retomar && !salva) return location.replace('index.html');
  const { config, recusada } = salva ? { config: salva.config, recusada: false } : lerConfig(location.search);
  const { participantes, regras } = config;
  // a semente nasce aqui fora: o motor não usa relógio nem Math.random
  const semente = config.semente ?? crypto.getRandomValues(new Uint32Array(1))[0]!;
  let estado = salva?.estado ?? criarPartida(participantes.map((p) => p.cor), regras, semente);
```
Depois do bloco `import.meta.env.DEV` (linhas 16-19):
```ts
  // recarregar continua esta partida, em vez de criar outra
  if (!salva && estado.fase !== 'fim' && salvarPartida(config, estado)) history.replaceState(null, '', URL_RETOMAR);
```

**7.3 Pausa, resultado e saída · `src/partida/main.ts:39-59` e `:88`**
**Before:**
```ts
  const sairParaMenu = () => location.assign('index.html');
  const partida = new Partida(estado, emOrdem, cena, hud, (vencedor) =>
    hud.abrirJanela({
```
```ts
  hud.botaoSair.addEventListener('click', () =>
    hud.abrirJanela({
      titulo: 'Sair da partida?',
      texto: 'O andamento será perdido.',
      principal: ['Continuar jogando', () => hud.fecharJanela()],
      outro: ['Sair', sairParaMenu],
    }),
  );
```
```ts
void iniciar();
```
**After:**
```ts
  const plataforma = criarPlataforma();
  const camadaHud = document.getElementById('hud')!;
  const sairParaMenu = () => location.replace('index.html');
  const recomecar = () => location.replace(urlDaPartida({ ...config, semente: undefined }));
  let terminou = false;
  let fecharPausa: (() => void) | null = null;

  const pausar = () => {
    if (fecharPausa || terminou) return;
    cena.pausar();
    efeitos.suspender();
    void plataforma.manterTelaAcesa(false);
    camadaHud.inert = true;
    const continuar = () => fecharPausa?.();
    const camada = criarPausa({
      ajustes: ajustesSalvos(),
      aoMudarAjustes: (a) => {
        guardarAjustes(a);
        efeitos.definir(a);
      },
      aoContinuar: continuar,
      aoReiniciar: recomecar,
      aoSair: sairParaMenu,
    });
    const largar = plataforma.aoVoltar(continuar);
    fecharPausa = () => {
      fecharPausa = null;
      largar();
      camada.remove();
      camadaHud.inert = false;
      efeitos.retomar();
      void plataforma.manterTelaAcesa(true);
      cena.continuar();
      hud.botaoPausa.focus();
    };
    document.body.append(camada);
    camada.querySelector('button')?.focus();
  };

  const partida = new Partida(
    estado, emOrdem, cena, hud, efeitos,
    (e) => (e.fase === 'fim' ? apagarPartida() : salvarPartida(config, e)),
    (final) => {
      terminou = true;
      void plataforma.manterTelaAcesa(false);
      camadaHud.inert = true;
      plataforma.aoVoltar(sairParaMenu);
      document.body.append(
        criarResultado({ classificacao: classificar(final, emOrdem), aoJogarDeNovo: recomecar, aoMenu: sairParaMenu }),
      );
    },
  );

  hud.botaoPausa.addEventListener('click', pausar);
  plataforma.aoVoltar(pausar);
  plataforma.aoMudarAtividade((ativo) => {
    if (!ativo) {
      pausar();
      efeitos.suspender();
    } else if (!fecharPausa) efeitos.retomar();
  });
  void plataforma.manterTelaAcesa(true);
  // a Fredoka muda a altura da HUD quando termina de carregar
  void document.fonts.ready.then(ajustar);
```
```ts
iniciar().catch((erro: unknown) => {
  console.error(erro);
  mostrarFalhaGrafica();
});
```
- `mostrarFalhaGrafica()` mostra "Não foi possível abrir o tabuleiro 3D neste aparelho" e o botão Menu.
- `src/partida/classificacao.ts` (novo): `classificar(estado, participantes): Colocado[]`. Vencedor primeiro; depois, mais peões no centro; empate pela soma do progresso. `detalhe` = `N no centro`.

**7.4 Salvar antes de animar · `src/partida/partida.ts:50-55`, `:67-68`, `:104-105`**
**Before:**
```ts
    this.estado = estado;
```
*(duas ocorrências, logo após cada `aplicar`)*
**After, nas duas:**
```ts
    this.estado = estado;
    this.aoMudar(estado);
```
O construtor recebe `aoMudar: (estado: EstadoJogo) => void` depois de `efeitos`. `aoVencer` passa a receber o `EstadoJogo` final.

**7.5 Peões por botão · `src/partida/partida.ts:94-98`**
**Before:**
```ts
      this.hud.mensagem(`Tirou ${valor}: escolha um peão`);
      this.cena.destacar(vez.cor, jogadas);
      peao = await new Promise<number>((escolher) => (this.esperandoPeao = { jogadas, escolher }));
      this.esperandoPeao = null;
      this.cena.apagarDestaques();
```
**After:**
```ts
      this.hud.mensagem(`Tirou ${valor}: escolha um peão`);
      this.cena.destacar(vez.cor, jogadas);
      peao = await new Promise<number>((escolher) => {
        this.esperandoPeao = { jogadas, escolher };
        this.hud.oferecerPeoes(jogadas, (n) => this.cena.pontoDoPeao(vez.cor, n), escolher);
      });
      this.esperandoPeao = null;
      this.hud.recolherPeoes();
      this.cena.apagarDestaques();
```
- `#peoes` ocupa o lugar do dado: grade 2×2, botões de 48 px, 104 px no total. O tabuleiro não muda de tamanho.
- Cada botão mostra o número. O mesmo número aparece sobre o peão, sem capturar toque. Peões na mesma casa geram um botão só.
- Nome acessível: `ROTULOS.moverPeao(n)`. O destino vai na descrição.
- `hud.reposicionarPeoes()` é chamado em `ajustar` e após `cena.orbitar`.

**7.6 HUD · `src/partida/hud.ts:16-17`, `:26-38`, `:95-117`**
**Before:**
```ts
/** Forma de cada cor, para quem não distingue as cores. */
const FORMAS: Readonly<Record<Cor, string>> = { vermelho: '●', verde: '▲', amarelo: '■', azul: '◆' };
```
```ts
  readonly botaoSair = obter<HTMLButtonElement>('sair');
```
**After:** `FORMAS` sai e entra `import { SIMBOLO_COR } from '../ui/cores';`. `Janela`, `abrirJanela` e `fecharJanela` saem.
```ts
  readonly botaoPausa = obter<HTMLButtonElement>('pausar');
```

**7.7 Estilo · `src/partida/main.ts:1-2`, `src/partida/estilo.css`**
**Before (`estilo.css:16`, `:30-31`, `:204-207`):**
```css
  font-family: ui-rounded, 'Nunito', 'Segoe UI', Roboto, system-ui, sans-serif;
```
```css
  padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
    max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
```
```css
#sair {
  position: absolute;
  top: max(12px, env(safe-area-inset-top));
  right: max(10px, env(safe-area-inset-right));
```
**After:**
```css
  font-family: var(--fonte);
```
```css
  padding: max(10px, var(--margem-topo)) max(10px, var(--margem-direita))
    max(10px, var(--margem-base)) max(10px, var(--margem-esquerda));
```
```css
/* o reinício de margens acima tira a centralização nativa */
dialog {
  margin: auto;
}
#pausar {
  display: grid;
  place-items: center;
  position: absolute;
  top: max(12px, var(--margem-topo));
  right: max(10px, var(--margem-direita));
```
- `main.ts` importa `'../ui/estilo/base.css'` antes de `'./estilo.css'`; é ele que define `--fonte`.
- `#sair` em `:234-239` vira `#pausar`, com `--margem-base` e `--margem-esquerda`.
- As regras `#janela*`, `.veu`, `.cartao` e `.botoes` (`:86-88` parcial, `:105-109`, `:251-311`) saem.
- `pausa-resultado.css:4` troca os quatro `env(...)` por `--margem-*`.

**7.8 Texto de saída · `src/ui/componentes/pausa.ts:39`**
**Before:**
```ts
        h('button', { type: 'button', class: 'botao vermelho', onclick: () => confirmar('Sair da partida?', 'O andamento atual será perdido.', 'Sair', o.aoSair) }, 'Sair'),
```
**After:**
```ts
        h('button', { type: 'button', class: 'botao vermelho', onclick: () => confirmar('Sair da partida?', 'Ela fica salva para você continuar depois.', 'Sair', o.aoSair) }, 'Sair'),
```

**7.9** `scripts/capturas-jogo.mjs` troca `#janela:not([hidden])` por `.camada.resultado` e ganha a captura da pausa.

### Item 8 — Telas ligadas · `src/ui/**` (exceto pausa/resultado), `index.html` · Confiança: alta
**8.1 Continuar partida · `src/ui/telas/inicio.ts:18-19`**
**Before:**
```ts
    h('nav', { class: 'menu', 'aria-label': 'Menu principal' },
      item('#/partida', 'amarelo grande', ICONES.jogar, 'Jogar'),
```
**After:**
```ts
    h('nav', { class: 'menu', 'aria-label': 'Menu principal' },
      lerPartida() ? item(URL_RETOMAR, 'verde', ICONES.jogar, ROTULOS.continuarPartida) : null,
      item('#/partida', 'amarelo grande', ICONES.jogar, 'Jogar'),
```

**8.2 Não perder a partida salva · `src/ui/telas/partida.ts:42-45`**
**Before:**
```ts
  function iniciar(): void {
    const montagem = montarConfig(r, jogadores);
    if (montagem.ok) window.location.href = urlDaPartida(montagem.config);
  }
```
**After:**
```ts
  function iniciar(): void {
    const montagem = montarConfig(r, jogadores);
    if (!montagem.ok) return;
    const abrir = () => {
      window.location.href = urlDaPartida(montagem.config);
    };
    if (lerPartida()) confirmar('Começar outra partida?', 'A partida salva será substituída.', 'Começar', abrir);
    else abrir();
  }
```

**8.3 Rodapé que não cobre as regras · `src/ui/telas/partida.ts:177-179`**
**Before:**
```ts
        h('section', { class: 'painel regras-painel' }, h('h2', {}, 'Regras opcionais'), opcionais),
        h('footer', { class: 'rodape' }, erro, comecar),
      ),
```
**After:**
```ts
        h('section', { class: 'painel regras-painel' }, h('h2', {}, 'Regras opcionais'), opcionais),
      ),
      h('footer', { class: 'rodape' }, erro, comecar),
```
**Before (`src/ui/estilo/telas.css:96`, `:129-135`, `:143-144`):**
```css
.partida .corpo { flex: 1; }
```
```css
.rodape {
  position: sticky; bottom: 0; z-index: 2;
  margin: auto calc(var(--margem) * -1) -20px;
  padding: 14px var(--margem) max(16px, env(safe-area-inset-bottom));
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  background: linear-gradient(transparent, var(--fundo) 35%);
}
```
```css
  .quem-painel, .lugares, .rodape { grid-column: 1 / -1; }
  .rodape { align-self: end; }
```
**After:**
```css
/* Só o corpo rola; o rodapé fica fora dele e nunca cobre conteúdo. */
.partida { height: 100dvh; }
.partida .corpo { flex: 1; min-height: 0; overflow-y: auto; padding-bottom: 20px; }
```
```css
.rodape {
  flex: none; padding-top: 12px;
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}
```
```css
  .quem-painel, .lugares { grid-column: 1 / -1; }
```
**Before (tablet deitado, `:150-157`):**
```css
  .partida .topo { margin-bottom: 10px; }
  .partida .corpo { grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); grid-template-rows: auto auto 1fr; gap: 16px; }
  .quem-painel, .lugares { grid-column: 1; }
  .quem-painel { padding-block: 10px; }
  .lugares { grid-row: 2 / span 2; }
  .modo-painel { grid-column: 2; grid-row: 1 / span 2; }
  .regras-painel { grid-column: 2; grid-row: 3; align-self: start; }
  .rodape { position: static; grid-column: 2; grid-row: 4; margin: 0; padding: 0; background: none; }
```
**After (mesmas posições, uma linha abaixo por causa do topo):**
```css
  .partida {
    height: auto; display: grid; gap: 16px;
    grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
    grid-template-rows: auto auto auto 1fr auto;
    padding-inline: max(var(--margem), (100% - 1200px) / 2);
  }
  .partida .topo { grid-column: 1 / -1; margin-bottom: 0; }
  .partida .corpo { display: contents; }
  .quem-painel, .lugares { grid-column: 1; }
  .quem-painel { grid-row: 2; padding-block: 10px; }
  .lugares { grid-row: 3 / span 2; }
  .modo-painel { grid-column: 2; grid-row: 2 / span 2; }
  .regras-painel { grid-column: 2; grid-row: 4; align-self: start; }
  .rodape { grid-column: 2; grid-row: 5; padding: 0; }
```
Em `.tela` (`:15-18`), os `env(...)` viram `--margem-*`.

**8.4 Voltar do Android · `src/ui/main.ts:24-30`**
**Before:**
```ts
function navegar(): void {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  atual?.destruir?.();
  atual = (ROTAS[window.location.hash] ?? telaInicio)();
```
**After:**
```ts
let largarVoltar: (() => void) | undefined;

function navegar(): void {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  atual?.destruir?.();
  largarVoltar?.();
  const criar = ROTAS[window.location.hash] ?? telaInicio;
  // no início ninguém atende: a plataforma minimiza o app
  largarVoltar = criar === telaInicio ? undefined : plataforma.aoVoltar(() => (window.location.hash = '#/'));
  atual = criar();
```
`plataforma` vem de `src/ui/plataforma.ts` (novo): `export const plataforma = criarPlataforma();`.

**8.5 Vibração de teste · `src/ui/telas/ajustes.ts:23`**
**Before:** `            if (v) navigator.vibrate?.(40);`
**After:** `            if (v) void plataforma.vibrar('media');`

**8.6 Moldura igual · `src/ui/fundo/cena.ts:51`**
**Before:**
```ts
  const base = solido(new RoundedBoxGeometry(10.8, 0.7, 10.8, 4, 0.3), plastico('#0f6fd1'));
```
**After:**
```ts
  // mesma cor e proporção da partida: 16,1 casas de borda para 15 de tabuleiro
  const corDaMoldura = getComputedStyle(document.documentElement).getPropertyValue('--moldura').trim();
  const base = solido(new RoundedBoxGeometry(10.73, 0.7, 10.73, 4, 0.3), plastico(corDaMoldura));
```

**8.7** `scripts/capturas-telas.mjs`:
- medidas novas 711×1138 e 1138×711;
- captura inteira passa a somar a rolagem de `.corpo`;
- com `.corpo` rolado até o fim, a última regra termina acima do rodapé;
- medidas em paralelo, três por vez.

### Item 9 — Cena adaptativa e símbolos · `src/scene/**` · Confiança: alta
Pré-requisito: Onda 0 integrada. Este item não acrescenta animações.

**9.1 Moldura e símbolos no tabuleiro · `src/scene/tabuleiro3d.ts:43-44`, `:53`, `:78`**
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
  por(retanguloArredondado(15.2, 15.2, 0.3), 0, 0, -0.1, 0.01, papel, 0.02);
```
```ts
    disco(0.85, c.x, c.z, 0.185, clara);
    por(formaDaCor(cor, 0.55), c.x, c.z, 0.18, 0.2, tinta, 0);
```
```ts
    if (saida >= 0) por(formaDaCor(CORES[saida]!, 0.3), casa.x, casa.z, ALTURA_CASA - 0.01, ALTURA_CASA + 0.012, branco, 0);
```
`src/scene/simbolos.ts` (novo): `formaDaCor(cor, raio): Shape`, com círculo, triângulo, quadrado e losango, na ordem de `SIMBOLO_COR`. É geometria, não texto, para não depender de fonte.

**9.2 Símbolo nos peões · `src/scene/cena.ts:81-83`, `src/scene/pecas.ts:25-28`, `:44-69`**
**Before (`cena.ts`):**
```ts
    const coresDosPeoes: Color[] = this.cores.flatMap((cor) => Array.from({ length: 4 }, () => corDoJogador(cor)));
    this.peoes = new Peoes(coresDosPeoes);
    this.cena.add(criarTabuleiro(), this.peoes.malha, this.destaques.malha, this.dado);
```
**After:**
```ts
    this.peoes = new Peoes(this.cores);
    this.cena.add(criarTabuleiro(), this.peoes.malha, ...this.peoes.simbolos, this.destaques.malha, this.dado);
```
**Before (`pecas.ts`):**
```ts
  constructor(cores: Color[]) {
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
  /** Uma malha por cor: a placa branca com o símbolo no alto da cabeça. */
  readonly simbolos: InstancedMesh[];

  constructor(assentos: readonly Cor[]) {
    const cores = assentos.flatMap((cor) => Array.from({ length: 4 }, () => corDoJogador(cor)));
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
- A cabeça termina em tampo plano, para a placa assentar.
- Critério: símbolo com pelo menos 12 px CSS e reconhecível nas capturas `redmi-em-pe` e `redmi-deitado`.

**9.3 Níveis de qualidade · `src/scene/cena.ts:25`, `:97`**
**Before:**
```ts
const PIXELS_MAXIMOS = 2_600_000;
```
```ts
    const limite = Math.sqrt(PIXELS_MAXIMOS / (largura * altura));
```
**After:**
```ts
const PIXELS_POR_NIVEL: Readonly<Record<Nivel3D, number>> = { alta: 2_600_000, media: 1_600_000, baixa: 1_000_000 };
```
```ts
    const limite = Math.sqrt(PIXELS_POR_NIVEL[this.nivel] / (largura * altura));
```
- `src/scene/qualidade.ts` (novo): `Medidor.registrar(deltaMs): boolean`. Desce um nível quando a mediana de 90 quadros **animados** passa de 22 ms.
- O nível fica em `ludo3d.qualidade`. Depois de três partidas estáveis, tenta subir um, só no início de uma partida.
- `media` mantém a sombra; `baixa` desliga sombra e partículas.
- Os limites são recalibrados com a medição do tablet (Onda 11, parte A).

**9.4 Contexto WebGL · `src/scene/cena.ts:91`**
**Before:**
```ts
    canvas.addEventListener('webglcontextrestored', () => this.redesenhar());
```
**After:**
```ts
    canvas.addEventListener('webglcontextrestored', () => {
      this.criarAmbiente(); // o mapa de ambiente foi desenhado na GPU e se perde
      this.redesenhar();
    });
```
As linhas 63-66 viram o método `criarAmbiente()`. Teste: `WEBGL_lose_context` e comparação de imagem antes e depois.

### Item 10 — Som e vibração · `src/efeitos/**`, `tests/efeitos/**` · Confiança: alta
**Em execução em `D:\projetos\jogo_ludo-efeitos`.** Entrega só o módulo; a ligação é do Item 15.
- `criarEfeitos(p: Pick<Plataforma, 'vibrar'>): Efeitos`, com um `AudioContext` sob demanda e ganho mestre com limitador.
- `rolou` = chocalho; `passo` = clique; `capturou` = queda e vibração média; `chegou` = duas notas; `venceu` = arpejo e vibração forte.
- No navegador, o áudio só abre após um toque: tentar retomar no primeiro `pointerdown`.
- Falha de áudio nunca interrompe a partida.

### Item 11 — Plataforma e retomada · `src/plataforma/**`, `src/shared/retomada.ts`, `src/engine/validar.ts` · Confiança: alta
```ts
// núcleo de criarPlataforma()
const pilha: (() => void)[] = [];
const voltar = () => {
  const dialogo = document.querySelector<HTMLDialogElement>('dialog[open]');
  if (dialogo) return dialogo.close();
  const topo = pilha.at(-1);
  if (topo) topo();
  else if (nativo) void App.minimizeApp();
};
if (nativo) void App.addListener('backButton', voltar);
else addEventListener('keydown', (e) => {
  // com diálogo aberto, o próprio navegador fecha no Esc
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) voltar();
});
```
`lerPartida` usa `validarConfig` (Item 1) e `validarEstado(config, estado)`, que é puro e exige:
- cores iguais às da config, na ordem de `CORES`, e regras iguais;
- 4 peões inteiros de -1 a 56; `vez` válida; `seisSeguidos` de 0 a 2; `semente` uint32; `lancamentos` inteiro ≥ 0;
- fase `rolar` com dado nulo, ou `mover` com dado de 1 a 6 **e ao menos uma jogada legal**;
- `vencedor` nulo.

Testes de prontidão online: ida e volta em JSON no meio da partida dá sequência idêntica; mesma semente e ações dão o mesmo fim; `src/engine` não importa tela, Three nem relógio.

### Item 12 — Android nativo · `android/**`, `recursos/**` · Confiança: alta
Before lido em `jogo_ludo-piloto`, sem commit ainda: reconferir na junção. Todos os arquivos existem.

**`android/app/build.gradle:1-3`, `:10-11`, `buildTypes`**
**Before:**
```groovy
apply plugin: 'com.android.application'

android {
```
```groovy
        versionCode 1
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

// Fora do repositório; sem a variável, o release sai sem assinatura.
def arquivoChave = System.getenv('LUDO_KEYSTORE_PROPERTIES')
def chave = new Properties()
if (arquivoChave) { file(arquivoChave).withInputStream { chave.load(it) } }

android {
```
```groovy
        versionCode 1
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
**`android/app/src/main/AndroidManifest.xml:5` e comentário final**
**Before:** `        android:allowBackup="true"` e `    <!-- Sem permissões: o jogo roda inteiro no aparelho, sem internet. -->`
**After:** `        android:allowBackup="false"` e `    <!-- Sem internet. A única permissão, VIBRATE, vem do plugin Haptics. -->`

**`android/app/src/main/res/values/styles.xml:19-21`**
**Before:**
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
```
**After:**
```xml
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
```
**`values/ic_launcher_background.xml`:** `#FFFFFF` → `#17375e`.
**`mipmap-anydpi-v26/ic_launcher.xml` e `_round.xml`:** acrescentar `<monochrome android:drawable="@drawable/ic_launcher_monochrome"/>`.

As 11 imagens `drawable*/splash.png` saem. Os PNGs do ícone vêm de `recursos/gerar-icones.mjs`, com o Playwright já instalado.

### Item 13 — CI e verificação · `.github/workflows/ci.yml`, `scripts/verificar-apk.mjs`, `tests/e2e/**` (novos) · Confiança: alta
- CI em `pull_request` e push no `main`, `permissions: contents: read`, actions fixadas por SHA, Node 22 e JDK 21. Jobs **simultâneos**:
  - `testes`: `vitest` em 2 partes (`--shard=1/2` e `2/2`);
  - `build`: `tsc` e `vite build`;
  - `e2e`: matriz telefone e tablet;
  - `android`: `cap sync`, `assembleDebug assembleRelease` numa chamada só e `apk:verificar`.
- `verificar-apk.mjs`: pacote `br.com.ludo3d`, min 24, target 36, release não depurável, sem `lib/*.so`. Permissões só `VIBRATE` e a interna do AndroidX. Se o tablet provar que `INTERNET` é necessária, ela entra na lista e no manifesto. Com assinatura, `apksigner verify`.
- E2E usa `ROTULOS`, porta livre (`port: 0`) e o Vite de desenvolvimento, por causa do `?pular=`. Cenários em contextos isolados, três por vez.

### Item 14 — Google Play e manual · `docs/loja/**`, `docs/manual.md` (novos) · Confiança: alta
Textos, respostas de segurança dos dados (nada coletado), política de privacidade, classificação e roteiro. Imagens: ícone 512×512, destaque 1024×500, 2 a 8 capturas de telefone e no mínimo 4 de tablet. O manual cobre geração, instalação, atualização e local da chave, sem senhas.

---

### Item 15 — Sons e animações ligados 🆕 · `src/partida/{main,partida}.ts`, `src/scene/cena.ts`, `src/scene/particulas.ts` (novo), `src/scene/ritmo.ts` (novo) · Confiança: alta
**15.1 Relógio com pausa, velocidade e partículas · `src/scene/cena.ts:134`, `:139`, `:147`, `:155`**
**Before:**
```ts
    const delta = Math.min(100, Math.max(0, agora - this.anterior));
```
```ts
      a.tempo += delta;
```
```ts
    if (this.destaques.ativo && agora - this.ultimoDesenho >= 32) desenhar = true;
```
```ts
    this.quadro = this.animacoes.length || this.destaques.ativo ? requestAnimationFrame(this.rodar) : 0;
```
**After:**
```ts
    const delta = this.parada ? 0 : Math.min(100, Math.max(0, agora - this.anterior));
```
```ts
      // esperas de leitura aceleram menos que os movimentos
      a.tempo += delta / (a.desenha ? this.fator : Math.max(this.fator, 0.6));
```
```ts
    if (this.destaques.ativo && agora - this.ultimoDesenho >= 32) desenhar = true;
    if (this.particulas.ativas) {
      this.particulas.avancar(delta);
      desenhar = true;
    }
```
```ts
    const ativo = this.animacoes.length > 0 || this.destaques.ativo || this.particulas.ativas;
    this.quadro = ativo && !this.parada ? requestAnimationFrame(this.rodar) : 0;
```
**API nova da `Cena`, congelada para as Ondas 2 e 4:**
```ts
  pausar(): void;      // congela animações e esperas; redimensionar ainda desenha
  continuar(): void;
  definirRitmo(a: { velocidade: Ajustes['velocidade']; reduzirMovimento: boolean }): void;
  comemorar(cor: Cor): Promise<void>;
  /** Alto do peão em px CSS da página, para rótulos em HTML. */
  pontoDoPeao(cor: Cor, peao: number): { x: number; y: number };
```
`ritmo.ts`: `export const FATOR_VELOCIDADE = { lenta: 1.5, normal: 1, rapida: 0.45 } as const;`

**15.2 Eventos no tempo da animação · `src/scene/cena.ts:202-223`**
**Before:**
```ts
  async animarJogada(eventos: Evento[], estado: EstadoJogo): Promise<void> {
    for (const evento of eventos) {
      if (evento.tipo === 'moveu') {
```
```ts
            saindo ? 420 : 170,
          );
        }
      } else if (evento.tipo === 'capturou') {
        const l = lugarDoPeao(evento.vitima, BASE, evento.peao);
        await this.saltar(this.indice(evento.vitima, evento.peao), new Vector3(l.x, ALTURA_BASE, l.z), 1, 4, 620);
      }
```
**After:**
```ts
  async animarJogada(
    eventos: Evento[],
    estado: EstadoJogo,
    aviso: { evento: (e: Evento) => void; passo: () => void },
  ): Promise<void> {
    for (const evento of eventos) {
      aviso.evento(evento);
      if (evento.tipo === 'moveu') {
```
```ts
            saindo ? 420 : 170,
          );
          aviso.passo();
          this.particulas.emitir('poeira', destino, token('papel'));
        }
      } else if (evento.tipo === 'capturou') {
        const indice = this.indice(evento.vitima, evento.peao);
        const l = lugarDoPeao(evento.vitima, BASE, evento.peao);
        this.particulas.emitir('captura', this.peoes.visuais[indice]!.posicao, corDoJogador(evento.vitima));
        await this.saltar(indice, new Vector3(l.x, ALTURA_BASE, l.z), 1, 4, 620);
      } else if (evento.tipo === 'chegou') {
        this.particulas.emitir('chegada', this.peoes.visuais[this.indice(evento.cor, evento.peao)]!.posicao, corDoJogador(evento.cor));
      }
```

**15.3 Impacto do dado e destaque da vez**
- Em `rolarDado` (`:256-262`), os toques no chão são em `t = 0,4` e `t = 0,8`. Cada um solta partículas `impacto` uma única vez; o primeiro soma um tremor de câmera de até 0,06 casa por 120 ms.
- Em `levarDado` (`:236-245`), um contorno claro na base passa para a cor da vez em 320 ms e **fica parado**, para não gastar bateria.
- `particulas.ts`: uma malha instanciada com 160 peças reaproveitadas. API: `emitir(receita, posicao, cor)`, `avancar(ms)`, `ativas`, `limpar()`.
- `comemorar(cor)`: confete e pulo dos quatro peões, cerca de 1,2 s. O confete em HTML do resultado continua.
- **Reduzir movimento:** sem partículas, tremor nem confete; salto com 30% da altura; dado com um giro.

**15.4 Ligação do som · `src/partida/partida.ts:13-19`, `:36-41`, `:54`, `:67-72`, `:104-106`**
**Before:**
```ts
    private hud: Hud,
    private aoVencer: (vencedor: Participante) => void,
```
```ts
    await this.cena.esperar(500);
    this.aoVencer(vencedor);
```
```ts
    await this.cena.rolarDado(rolou.valor);
    this.hud.dado(rolou.valor);
```
```ts
    await this.cena.animarJogada(eventos, estado);
```
**After:**
```ts
    private hud: Hud,
    private efeitos: Efeitos,
    private aoVencer: (vencedor: Participante) => void,
```
```ts
    await this.cena.comemorar(vencedor.cor);
    this.aoVencer(vencedor);
```
```ts
    const contexto = { humano: vez.tipo === 'humano' };
    this.efeitos.evento(rolou, contexto);
    await this.cena.rolarDado(rolou.valor);
    this.hud.dado(rolou.valor);
    for (const e of eventos) if (e !== rolou) this.efeitos.evento(e, contexto);
```
```ts
    await this.cena.animarJogada(eventos, estado, {
      evento: (e) => this.efeitos.evento(e, { humano: vez.tipo === 'humano' }),
      passo: () => this.efeitos.passo(),
    });
```
`lancar()` chama `this.efeitos.toque()` quando havia dado esperando.

**15.5 `src/partida/main.ts:29`**
**Before:**
```ts
  const cena = new Cena(canvas, estado);
```
**After:**
```ts
  const cena = new Cena(canvas, estado);
  const ajustes = ajustesSalvos();
  const efeitos = criarEfeitos({
    // provisório até a Onda 2 usar a plataforma nativa
    vibrar: async (i) => void navigator.vibrate?.({ leve: 15, media: 35, forte: 70 }[i]),
  });
  efeitos.definir(ajustes);
  cena.definirRitmo(ajustes);
```
`efeitos` entra na criação da `Partida`. Na Onda 2, `criarEfeitos` passa a receber `plataforma`. Até lá, a vibração não funciona no APK, por falta da permissão.

**15.6 `scripts/capturas-jogo.mjs:38` e `:68`:** `port: 5199` → `port: 0`, e as quatro telas rodam duas por vez.

## Ondas
**Regras de execução (valem para todas):**
- **Dividir o que é lento:** testes, tipos, build e E2E rodam ao mesmo tempo, em partes independentes. Nenhuma verificação é cortada.
- **Medição em cerca de 1 minuto.** Passa disso só quando a confiança exigir, com o motivo no relatório.
- **Sem sobrecarga (8 núcleos lógicos):** no máximo 1 Gradle, 1 emulador e 3 páginas de Chrome por vez no total; `vitest --maxWorkers=2` nos worktrees. Vários tempos esgotados = reduzir a simultaneidade.
- **Durante a onda**, só os testes da parte alterada. A suíte completa roda na integração.
- **Porta livre** em todo servidor (`port: 0`).
- **Tablet:** um agente por vez. Quem não precisa dele não espera.

### Onda 0 — Sons e animações 🆕 · Confiança: alta
- **Objetivo:** ouvir e ver o tabuleiro vivo antes do resto do plano.
- **Arquivos:** `src/scene/{cena,particulas,ritmo}.ts`, `src/partida/{main,partida}.ts`, `tests/scene/**`, `scripts/capturas-jogo.mjs`, `docs/piloto/**`.
- **Passos:** 15.1 a 15.3 e 15.6 começam sem esperar o som; 15.4 e 15.5 entram quando a Onda 5 for integrada.
- **Critérios de teste:** pausa congela e retoma sem perder nem repetir passo; velocidade altera a duração; cada captura, chegada e vitória gera um efeito; reduzir movimento zera partículas; sem animação, o desenho para.
- **Concluída quando:** testes e capturas passam, e o usuário vê e ouve no tablet.
- **Depende de:** piloto testado e juntado; Onda 5 só para a ligação do som. **Paralelizável com:** 1, 5 e 9
- **Precisa de servidor/infra:** tablet, só na conferência final. **Worktree viável:** sim

### Onda 1 — Base e contratos · Confiança: alta
- **Objetivo:** plugins instalados e contratos prontos para as frentes.
- **Arquivos:** `package.json`, lock, Gradle gerado pelo sync, `src/shared/**`, `src/plataforma/index.ts` inerte, `src/partida/config.ts` (só a exportação), `scripts/verificar.mjs`.
- **Passos:** Itens 1, 2, 4 e 5; conferir 3 e 6.
- **Critérios de teste:** `npm ci`; `npm run verificar`; `assembleDebug`.
- **Concluída quando:** tudo passa e nenhum comportamento mudou.
- **Depende de:** Capacitor do piloto no `main`. **Paralelizável com:** 0, 5 e 9
- **Precisa de servidor/infra:** não. **Worktree viável:** sim

### Ondas 2 a 9 — simultâneas
A 5 já está em execução e a 9 pode começar já. A **2 e a 4 dependem de 0 e 1**; a **3, 6, 7 e 8 dependem só da 1** e não esperam a 0. Depois de liberadas, são todas paralelizáveis entre si, com worktree viável após `npm ci`.

| Onda | Itens | Arquivos exclusivos | Critérios de teste e conclusão | Confiança |
|---|---|---|---|---|
| **2 — Partida ligada** | 7 | `src/partida/**`, `jogo.html`, `src/ui/componentes/{pausa,resultado}.ts` e `pausa-resultado.css`, `tests/partida/**` (exceto `geometria.test.ts`), `scripts/capturas-jogo.mjs`, `docs/piloto/**` | pausar no meio do salto, do dado e da máquina; recarregar em `rolar` e `mover`; resultado com 2, 3 e 4; diálogo centralizado; Fredoka aplicada | alta |
| **3 — Telas ligadas** | 8 | `index.html`, resto de `src/ui/**`, `tests/ui/**`, `scripts/capturas-telas.mjs`, `docs/telas/**` | última regra livre do rodapé em todas as medidas; voltar em cada tela; save válido, inválido e ausente; fonte 1,3x e 2x | alta |
| **4 — Cena: qualidade e símbolos** | 9 | `src/scene/**`, `tests/scene/**`, `tests/partida/geometria.test.ts` | níveis com tempos simulados; contexto recuperado com a mesma imagem; símbolos legíveis; moldura igual à do início | alta |
| **5 — Som e vibração (em execução)** | 10 | `src/efeitos/**`, `tests/efeitos/**` | cada evento gera o efeito certo; desligado = silêncio; máquina não vibra | alta |
| **6 — Plataforma e retomada** | 11 | `src/plataforma/**`, `src/shared/retomada.ts`, `src/engine/validar.ts`, `tests/plataforma/**`, `tests/retomada/**` | diálogo fecha antes da pilha; cada corrupção rejeitada; continuação idêntica | alta |
| **7 — Android nativo** | 12 | `android/**`, `recursos/**` | uma chamada `assembleDebug assembleRelease`, com e sem chave descartável | alta |
| **8 — CI, E2E e emulador** | 13 | `.github/**`, `scripts/verificar-apk.mjs`, `scripts/android/**`, `tests/e2e/**` | verificador aprova APK bom e reprova alterado; cenários carregam; AVD de tablet API 36 inicia | alta |
| **9 — Loja e manual** | 14 | `docs/loja/**`, `docs/manual.md`, `scripts/capturas-loja.mjs` | textos nos limites; medidas conferidas pelo script | alta |

- **Sem repetição:** a 2 não mexe em som nem animação, só troca a vibração provisória pela plataforma. A 4 não cria efeitos, só os desliga no nível `baixa`.
- **API congelada:** a 2 usa a `Cena` da Onda 0; a 4 não muda assinaturas públicas.
- **Moldura:** a 3 e a 4 usam o mesmo token, criado na 1.
- **Onda 7:** `ANDROID_HOME` só no processo; não editar os Gradle gerados pelo `cap sync`.
- **Onda 8:** o AVD novo fica em `D:/emuladores`, com o README de lá atualizado. Os E2E completos só passam na Onda 10.
- **Pedido fora do próprio dono:** não editar; registrar em `DÚVIDAS:`.

### Onda 10 — Integração e release candidata · Confiança: alta
- **Objetivo:** provar o conjunto e gerar o APK assinado.
- **Arquivos:** correções pontuais em qualquer pasta, `docs/diario.md`, imagens da loja.
- **Passos:** ao mesmo tempo, `npm run verificar`, E2E em partes e Gradle; depois, emulador API 35 (telefone) e em seguida API 36 (tablet). Criar a chave definitiva fora do repo; gerar APK e AAB assinados; capturas da loja.
- **Critérios de teste:** cenários da tabela; encerrar o processo no meio da partida; girar; fonte 2x; TalkBack; instalar por cima mantendo a partida.
- **Concluída quando:** o CI está verde e o APK assinado passa no verificador.
- **Depende de:** 0 a 9. **Paralelizável com:** a parte A da 11, se ela ainda estiver aberta
- **Precisa de servidor/infra:** sim. **Worktree viável:** não (emulador e chave únicos)

### Onda 11 — Tablet real e 1.0 · Confiança: alta no roteiro; resultado depende do aparelho
Aparelho: WebView 159, 2560×1600, 360 dpi, cerca de 1138×711 px CSS.
- **Parte A — medição antecipada (agora, com o APK do piloto):**
  - cerca de 1 minuto: 20 s deitado, 20 s em pé e 20 s com muitos peões se movendo;
  - registrar mediana, p95, tempo de abertura e se o app abre sem `INTERNET`;
  - repetir depois da Onda 0, para saber quanto os efeitos custam. O resultado calibra o Item 9.3.
- **Parte B — aceite (depois da Onda 10):**
  - mediana ≤ 20 ms e p95 ≤ 33 ms; abertura até o menu ≤ 3 s;
  - som, vibração, voltar, rotação e retomada; uma partida Rápida completa com 4 participantes;
  - 10 minutos contínuos para calor e memória. É a exceção ao limite de 1 minuto: aquecimento não aparece antes disso.
- **Arquivos:** `src/scene/qualidade.ts` e volumes em `src/efeitos/**` (só na parte B), `docs/diario.md`.
- **Concluída quando:** o usuário joga e aprova; depois, etiqueta `v1.0.0`.
- **Depende de:** A: APK do piloto. B: Onda 10. **Paralelizável com:** A: todas. B: nenhuma
- **Precisa de servidor/infra:** sim, tablet por USB. **Worktree viável:** não

**Obrigatoriamente em série:** junção do Capacitor; `package.json`, lock e `cap sync` (só Onda 1); `cena.ts`, `partida.ts` e `main.ts` da Onda 0 antes das Ondas 2 e 4; aplicação dos patches; criação da chave; Gradle; emulador; tablet.

## Pontos de validação
- **Felizes:** 1 humano × 3 máquinas; 4 humanos; mistura; Clássico e Rápido; revanche.
- **Regressão:** os 75 testes atuais; `?config=`, `semente` e `?pular=`; toque no peão e no dado; girar a câmera.
- **Atenção:** app em segundo plano na vez da máquina; dois toques rápidos no dado; voltar com confirmação aberta; save na fase `mover`; retomar com som desligado; pausa durante o confete.

## Riscos
- **Efeitos pesarem no tablet** → medir antes e depois da Onda 0; no nível `baixa` eles somem.
- **Onda 0 atrasar** → só a 2 e a 4 esperam; 3, 6, 7, 8 e 9 seguem.
- **Capacitor do piloto mudar antes do commit** → reconferir os before dos Itens 5 e 12 na junção.
- **App não abrir sem `INTERNET`** → conferido na Onda 11, parte A; se falhar, a permissão volta.
- **Perda da chave** → cópia de segurança antes de instalar a 1.0; sem ela, não há atualização por cima.
- **Assinatura diferente na Play** → fornecer a mesma chave ao configurar o Play App Signing.
- **WebView antigo** → testar no emulador API 35 e mostrar mensagem quando o 3D falhar.
- **Visual atrai crianças** → a Play pode aplicar a política Famílias mesmo declarando 13+; sem coleta nem anúncios, o impacto é menor.

## Premissas críticas
1. O motor é a única fonte do estado, e o estado é JSON completo, com semente.
2. Capacitor permanece na linha 8 com Node 22.
3. Cada página registra os próprios ouvintes nativos.
4. Nenhuma chave ou senha entra no repositório público.
5. Toda animação e espera da partida passa por `Cena.animar()`; é isso que torna a pausa completa.
6. A Onda 0 integra antes da 2 e da 4, e nenhuma onda de 2 a 9 altera arquivo de outra.
7. O APK final não contém biblioteca nativa.

## Pendências
- **Capacitor** — [lacuna técnica] falta o commit do piloto. O APK ainda não existia na leitura.
- **Módulo de som** — [lacuna técnica] nada gravado ainda; conferir a assinatura de `criarEfeitos` antes do passo 15.5.
- **Chave de assinatura** — [decisão do usuário] local e cópia. Recomendo `D:/chaves/ludo-3d/` e cópia em pasta privada do Drive. Bloqueia só o fim da Onda 10.
- **Público-alvo** — [decisão do usuário] recomendo 13+ com conteúdo livre. Não bloqueia a 1.0.
- **Privacidade** — [decisão do usuário] titular, contato e endereço público; confirmar se valem os dados da rede Utilzi. Não bloqueia a 1.0.
