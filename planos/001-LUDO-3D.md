# 001 - Ludo 3D: do piloto à versão 1.0

**Status:** PLANEJANDO
**Modo:** LEVE

## Histórico
- 29/12/2026: rascunho do planner gravado. Falta juntar piloto e telas, completar os itens "before após junção" e passar pelo checker.

## TL;DR
- 11 ondas em 4 níveis: **1 → (2 a 9 em paralelo) → 10 → 11**. A 9 pode começar já.
- A Onda 1 instala todas as dependências e cria contratos com implementações inertes. Assim cada frente troca só os próprios arquivos.
- São três plugins novos: App, Haptics e Keep Awake. Splash, Preferences, StatusBar e Orientation foram cortados.
- O APK release é assinado localmente, com a chave fora do repositório. O CI não recebe segredo.
- Os itens sobre código ainda não juntado estão marcados **before após junção**. O plano só fica `PRONTO` depois disso.

## Decisões
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Paralelismo | (A) fatias por funcionalidade; (B) contratos primeiro e dono por pasta | **B.** Em A, som, pausa e salvamento disputariam o mesmo arquivo da partida. |
| Navegação | página única; manter `index.html` e `jogo.html` | **Manter as duas.** É o contrato atual e libera a memória 3D ao sair. |
| Salvamento | Preferences; `localStorage` | **`localStorage`.** Já é usado nas telas e é síncrono. O estado inclui a semente: perder a última gravação repete os mesmos dados, sem corromper. |
| Som | arquivos; síntese WebAudio | **Síntese.** Sem licenças nem peso, e coerente com o 3D procedural. |
| Qualidade gráfica | opção manual; adaptação automática | **Automática**, com `?qualidade=` só para teste. |
| Assinatura | segredo no GitHub; local | **Local.** Repositório público, e a 1.0 não precisa de release pelo CI. |
| Splash | plugin; tema nativo do template | **Tema nativo.** O 3D não carrega na abertura; basta fundo na mesma cor. |
| Backup do Android | ligado; desligado | **Desligado** (`allowBackup=false`). Os nomes não vão para o Google Drive. |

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
- **Motor (`jogo_ludo-piloto`, em andamento):** `src/engine/tipos.ts` já traz estado em JSON, com `semente`, e eventos. Num modo online, a semente não pode ir aos clientes, pois revelaria os próximos dados.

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

### Item 1 — Contrato de retomada e símbolos · `src/shared/config.ts:41-44` · Confiança: alta
**Before:**
```ts
/** As telas abrem a partida em `jogo.html?config=<JSON codificado>`. */
export function urlDaPartida(config: ConfigPartida): string {
  return `jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
}
```
**After:**
```ts
/** As telas abrem a partida em `jogo.html?config=<JSON codificado>`. */
export function urlDaPartida(config: ConfigPartida): string {
  return `jogo.html?config=${encodeURIComponent(JSON.stringify(config))}`;
}

/** Continua a partida salva. A partida nova troca a própria URL por esta depois do primeiro salvamento. */
export const URL_RETOMAR = 'jogo.html?retomar=1';

/** A cor nunca é a única pista: vale no peão, na base e no placar. */
export const SIMBOLOS: Readonly<Record<Cor, string>> = {
  vermelho: '●', verde: '▲', amarelo: '■', azul: '◆',
};
```

### Item 2 — Áreas seguras · `src/shared/tokens.css:12-13` · Confiança: alta
**Before:**
```css
  --toque-min: 48px;
}
```
**After:**
```css
  --toque-min: 48px;
  --margem-topo: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  --margem-direita: var(--safe-area-inset-right, env(safe-area-inset-right, 0px));
  --margem-base: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
  --margem-esquerda: var(--safe-area-inset-left, env(safe-area-inset-left, 0px));
}
```

### Item 3 — Proteger a chave · `.gitignore:10-12` · Confiança: alta
**Before:**
```
*.jks
*.keystore
.env*
```
**After:**
```
*.jks
*.keystore
keystore.properties
.env*
```

### Item 4 — Contratos entre frentes · `src/shared/contratos.ts` (novo) · Confiança: alta após conferir `src/engine/tipos.ts`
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

export type NivelGrafico = 'alta' | 'media' | 'baixa';
export interface ControleCena {
  /** Chamar a cada requestAnimationFrame; `false` = pular o desenho deste quadro. */
  quadro(dtMs: number, animando: boolean): boolean;
  nivel(): NivelGrafico;
  suspender(): void;
  retomar(): void;
}

export const FATOR_VELOCIDADE = { lenta: 1.5, normal: 1, rapida: 0.45 } as const;

/** Nomes acessíveis fixos: usados pela interface, pelo TalkBack e pelos testes E2E. */
export const ROTULOS = {
  jogarDado: 'Jogar dado',
  moverPeao: (n: number) => `Mover peão ${n}`,
  pausar: 'Pausar',
  continuar: 'Continuar',
  continuarPartida: 'Continuar partida',
  jogarDeNovo: 'Jogar de novo',
  inicio: 'Voltar ao início',
} as const;
```
A Onda 1 também cria implementações inertes, com assinaturas congeladas:
- `src/plataforma/index.ts` → `criarPlataforma(): Plataforma`
- `src/efeitos/index.ts` → `criarEfeitos(p: Plataforma): Efeitos`
- `src/scene/controle.ts` → `criarControleCena(o: { renderer: WebGLRenderer; cena: Scene }): ControleCena`
- `src/shared/retomada.ts`:
```ts
export interface PartidaSalva { versao: 1; salvaEm: number; config: ConfigPartida; estado: EstadoJogo }
export type DepositoPartida = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const CHAVE_PARTIDA = 'ludo3d.partida';
export function lerPartida(d: DepositoPartida): PartidaSalva | null;
export function salvarPartida(d: DepositoPartida, config: ConfigPartida, estado: EstadoJogo): boolean;
export function apagarPartida(d: DepositoPartida): void;
```

### Item 5 — Dependências e scripts · `package.json` · **before após junção**
**After (acréscimos):**
- `@capacitor/app` 8.1.3, `@capacitor/haptics` 8.0.3 e `@capacitor-community/keep-awake` 8.0.1, com `--save-exact`; core, android e cli na linha 8.
- Scripts `e2e` (`node tests/e2e/rodar.mjs`) e `apk:verificar` (`node scripts/verificar-apk.mjs`); versão `1.0.0`.
- Depois, `npx cap sync android` e versionar os Gradle que ele gera.

### Item 6 — Fundo nativo · `capacitor.config.*` · **before após junção**
**After:** `backgroundColor: '#17375e'`, sem depuração de WebView fixada no release.

### Item 7 — Partida ligada · `src/partida/**`, `jogo.html` e componentes de pausa/resultado · **before após junção**
**After (comportamento):**
- `?config=`: valida, cria, salva e faz `history.replaceState(null, '', URL_RETOMAR)`. `?retomar=1`: usa `lerPartida`; se nulo, `location.replace('index.html')`.
- Salvar depois de cada `aplicar`, **antes** de animar; apagar em `fim`.
- Pausar congela animação, temporizadores e máquina. Perder o foco pausa e suspende o som. Retomar não perde nem duplica jogada.
- Ajustes aplicados na hora. Saídas usam `location.replace`, para o voltar não reabrir partida encerrada.
- Botões de `ROTULOS` e região `aria-live` para vez, dado, captura e vitória.
- Tela acesa só com partida ativa. Sem WebGL, mensagem clara com volta ao início.

### Item 8 — Telas ligadas · `src/ui/**` (exceto pausa/resultado), `index.html` · **before após junção**
**After:** "Continuar partida" só com save válido; confirmação antes de substituir partida salva; `aoVoltar` por tela; ajustes persistidos e com efeito imediato; foco, rótulos, contraste e margens seguras; layout íntegro com fonte do sistema em 1,3x e 2x.

### Item 9 — Cena adaptativa · `src/scene/**` · **before após junção**
**After:**
- Níveis: `alta` (pixelRatio até 2, sombra suave), `media` (até 1,5, sombra menor), `baixa` (1, sem sombra dinâmica).
- Cai de nível quando a mediana de 90 quadros **animados** passa de 22 ms; sobe só na próxima partida, para não oscilar.
- Parado, desenha no máximo a 30 qps; suspenso, não desenha.
- Símbolo por cor em peões e bases; recuperação de `webglcontextlost`; descarte de geometrias, materiais e texturas.

### Item 10 — Som e vibração · `src/efeitos/**` (novo) · Confiança: alta
Um `AudioContext` criado sob demanda, ganho mestre com limitador e receitas curtas por evento. `rolou` = chocalho; `passo` = clique de plástico; `capturou` = queda e vibração média; `chegou` = duas notas; `venceu` = arpejo e vibração forte. Falha de áudio nunca interrompe a partida.

### Item 11 — Plataforma e retomada · `src/plataforma/**`, `src/shared/retomada.ts`, `src/engine/validar.ts` · Confiança: alta
```ts
// núcleo de criarPlataforma()
const pilha: (() => void)[] = [];
const voltar = () => { const topo = pilha.at(-1); if (topo) topo(); else if (nativo) void App.minimizeApp(); };
if (nativo) void App.addListener('backButton', voltar);
else addEventListener('keydown', (e) => { if (e.key === 'Escape') voltar(); });
```
`validarEstado(config, estado)`, puro e reaproveitável no servidor, exige:
- cores do estado iguais às da config, na ordem de `CORES`, e regras iguais;
- 4 peões inteiros de -1 a 56; `vez` válida; `seisSeguidos` de 0 a 2; semente uint32;
- fase `rolar` com dado nulo, ou `mover` com dado de 1 a 6 **e ao menos uma jogada legal**.

Testes de prontidão online: ida e volta em JSON no meio da partida dá sequência idêntica; mesma semente e ações dão o mesmo fim; `src/engine` não importa tela, Three nem relógio.

### Item 12 — Android nativo · `android/**`, `recursos/**` · **before após junção**
**After em `android/app/build.gradle`:**
```groovy
def arquivoChave = System.getenv('LUDO_KEYSTORE_PROPERTIES')
def chave = new Properties()
if (arquivoChave) { file(arquivoChave).withInputStream { chave.load(it) } }

android {
    defaultConfig { versionCode 1; versionName "1.0.0" }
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
    buildTypes { release { if (arquivoChave) { signingConfig signingConfigs.release } } }
}
```
**After no resto:** `allowBackup="false"`; ícone adaptativo com camada monocromática; splash em `#17375e`. Os PNGs saem de `recursos/gerar-icones.mjs`, com o Playwright já instalado e sem dependência nova.

### Item 13 — CI e verificação · `.github/workflows/ci.yml`, `scripts/verificar-apk.mjs`, `tests/e2e/**` (novos) · Confiança: alta
- CI em `pull_request` e push no `main`, `permissions: contents: read`, actions fixadas por SHA, Node 22 e JDK 21.
  - Job web: `npm ci`, `test`, `build`, `e2e`.
  - Job android: `cap sync`, `assembleDebug`, `assembleRelease` sem assinatura, `apk:verificar`.
- `verificar-apk.mjs`: pacote `br.com.ludo3d`, min 24, target 36, release não depurável, sem `lib/*.so`. Permissões só `INTERNET`, `VIBRATE` e a interna do AndroidX. Com assinatura, `apksigner verify`.
- E2E usa apenas `ROTULOS`, por isso pode ser escrito em paralelo.

### Item 14 — Google Play e manual · `docs/loja/**`, `docs/manual.md` (novos) · Confiança: alta
Textos, respostas de segurança dos dados (nada coletado), política de privacidade, classificação e roteiro. Imagens: ícone 512×512, destaque 1024×500, 2 a 8 capturas de telefone e no mínimo 4 de tablet. O manual cobre geração, instalação, atualização e local da chave, sem senhas.

---

## Ondas

### Onda 1 — Base e contratos · Confiança: pendente da junção
- **Objetivo:** dar às frentes uma base que compila.
- **Arquivos:** `package.json`, lock, `capacitor.config.*`, Gradle gerado pelo sync, `.gitignore`, `src/shared/**` e os módulos inertes.
- **Passos:** Itens 1 a 6; registrar no plano as assinaturas reais de pausa, resultado e entrada da cena.
- **Critérios de teste:** `npm ci`, `npm test`, `npm run build`, `assembleDebug`.
- **Concluída quando:** tudo passa e nenhum comportamento mudou.
- **Depende de:** nenhuma onda (exige a junção no `main`). **Paralelizável com:** 9
- **Precisa de servidor/infra:** não. **Worktree viável:** sim

### Ondas 2 a 9 — simultâneas
Todas são paralelizáveis entre si, com worktree viável após `npm ci` e sem servidor compartilhado. Da 2 à 8, dependem da Onda 1; a 9 não depende de nenhuma.

| Onda | Itens | Arquivos exclusivos | Critérios de teste e conclusão | Confiança |
|---|---|---|---|---|
| **2 — Partida ligada** | 7 | `src/partida/**`, `jogo.html`, componentes de pausa/resultado, `tests/partida/**` | pausar no meio da animação ou da máquina não perde nem duplica jogada; recarregar mantém o estado | pendente da junção |
| **3 — Telas ligadas** | 8 | `index.html`, resto de `src/ui/**`, `tests/ui/**` | voltar em cada tela; continuar com save válido, inválido e ausente; em pé e deitado | pendente da junção |
| **4 — Cena** | 9 | `src/scene/**`, `tests/scene/**` | níveis com tempos simulados; perda de contexto recuperada; memória estável em 5 aberturas | pendente da junção |
| **5 — Som e vibração** | 10 | `src/efeitos/**`, `tests/efeitos/**` | cada evento gera o efeito certo; desligado = silêncio; máquina não vibra | alta |
| **6 — Plataforma e retomada** | 11 | `src/plataforma/**`, `src/shared/retomada.ts`, `src/engine/validar.ts`, `tests/plataforma/**`, `tests/retomada/**` | pilha do voltar; cada corrupção rejeitada; continuação idêntica | alta |
| **7 — Android nativo** | 12 | `android/**`, `recursos/**` | `assembleDebug`; release com chave descartável fora do repo e sem chave | pendente da junção |
| **8 — CI, E2E e emulador** | 13 | `.github/**`, `scripts/verificar-apk.mjs`, `scripts/android/**`, `tests/e2e/**` | verificador aprova APK bom e reprova alterado; E2E carrega e lista cenários; AVD de tablet API 36 inicia | alta |
| **9 — Loja e manual** | 14 | `docs/loja/**`, `docs/manual.md`, `scripts/capturas-loja.mjs` | textos nos limites; medidas conferidas pelo script | alta |

- **Onda 7:** `ANDROID_HOME` definido só no processo; não editar os Gradle gerados pelo `cap sync`.
- **Onda 8:** o AVD novo fica em `D:/emuladores`, com o README de lá atualizado. Hoje só existe um telefone API 35.
- **Pedido fora do próprio dono:** a onda não edita o arquivo alheio; registra em `DÚVIDAS:` para o orquestrador.

### Onda 10 — Integração e release candidata · Confiança: pendente da junção
- **Objetivo:** provar o conjunto e gerar o APK assinado.
- **Arquivos:** correções pontuais em qualquer pasta, `docs/diario.md`, imagens da loja.
- **Passos:** suíte completa e E2E; criar a chave definitiva fora do repo; APK e AAB assinados; emuladores API 35 (telefone) e 36 (tablet); capturas da loja.
- **Critérios de teste:** cenários da tabela, encerrar o processo no meio da partida, girar, fonte 2x, TalkBack, instalar por cima mantendo a partida.
- **Concluída quando:** o CI está verde e o APK assinado passa no verificador.
- **Depende de:** 2 a 9. **Paralelizável com:** nenhuma
- **Precisa de servidor/infra:** sim. **Worktree viável:** não (emulador e chave únicos)

### Onda 11 — Tablet real e 1.0 · Confiança: alta no roteiro; resultado depende do aparelho
- **Objetivo:** validar e calibrar no Redmi Pad 2.
- **Arquivos:** limites em `src/scene/controle.ts`, volumes em `src/efeitos/**`, `docs/diario.md`.
- **Critérios de teste:** partida Rápida completa com 4 participantes; animação com mediana ≤20 ms e p95 ≤33 ms; abertura até o menu ≤3 s; 20 min sem queda nem aquecimento incômodo; som, vibração, voltar, rotação e retomada.
- **Concluída quando:** o usuário joga e aprova; depois, etiqueta `v1.0.0`.
- **Depende de:** 10. **Paralelizável com:** nenhuma
- **Precisa de servidor/infra:** sim, tablet por USB. **Worktree viável:** não

**Obrigatoriamente em série:** junção dos branches; `package.json`, lock e `cap sync` (só Onda 1); aplicação dos patches; criação da chave; cada emulador; tablet. Durante as Ondas 2 a 9, só a 7 e a 8 usam Gradle ou emulador; as demais rodam testes leves.

## Pontos de validação
- **Felizes:** 1 humano × 3 máquinas; 4 humanos; mistura; Clássico e Rápido; revanche.
- **Regressão:** testes do motor e das telas intactos; `?config=` e `semente` continuam funcionando.
- **Atenção:** app em segundo plano durante a vez da máquina; dois toques rápidos no dado; voltar durante animação; save na fase `mover`; ajuste alterado na pausa.

## Riscos
- **Componentes diferentes do suposto** → completar os before e congelar assinaturas na Onda 1.
- **Tablet lento** → níveis adaptativos e calibração na Onda 11; emulador não mede desempenho real.
- **Perda da chave** → cópia de segurança antes de instalar a 1.0; sem ela, não há atualização por cima.
- **Assinatura diferente na Play** → ao configurar o Play App Signing, fornecer a mesma chave; senão, quem instalou o APK terá de reinstalar.
- **WebView antigo** → testar no emulador API 35 e mostrar mensagem quando faltar WebGL.
- **Visual atrai crianças** → a Play pode aplicar a política Famílias mesmo declarando 13+; sem coleta nem anúncios, o impacto é menor.

## Premissas críticas
1. O motor é a única fonte do estado, e o estado é JSON completo, com semente.
2. Capacitor permanece na linha 8 com Node 22.
3. Cada documento registra os próprios ouvintes nativos.
4. Nenhuma chave ou senha entra no repositório público.
5. Nenhuma onda de 2 a 9 altera arquivo de outra.
6. O APK final não contém biblioteca nativa.

## Pendências
- **Itens 5, 6, 7, 8, 9 e 12** — [lacuna técnica] before e nomes reais após a junção.
- **Chave de assinatura** — [decisão do usuário] local e cópia. Recomendo `D:/chaves/ludo-3d/` e cópia em pasta privada do Drive. Bloqueia só o fim da Onda 10.
- **Público-alvo** — [decisão do usuário] recomendo 13+ com conteúdo livre, revisando a política Famílias antes de publicar. Não bloqueia a 1.0.
- **Privacidade** — [decisão do usuário] titular, contato e endereço público. Confirmar se valem os dados da rede Utilzi. Não bloqueia a 1.0.
- **Tablet** — [decisão do usuário] conectar por USB e autorizar a depuração na Onda 11.
