# Parecer do checker (1º ciclo, 29/12/2026)

### Veredito: DEVOLVIDO

O desenho é sólido e os before de código estão corretos. O problema é de coerência: a Onda 0 cresceu (salvar/retomar e zoom) e as telas já entraram no `main`. As ondas, os donos de arquivo e as dependências não acompanharam. As correções são só de texto; não é preciso replanejar.

**Base conferida:** comecei em `c5ab4f9`. O `main` avançou durante a conferência até `6c5d41d` (nomes digitados), e refiz as checagens lá.
- `vitest`: 125 testes passaram. `tsc`: 0 erros. `vite build`: ok, com saída no scratchpad.
- Um script comparou os 41 blocos before com o código: **todos existem literalmente**. Conferi à mão os trechos em linha dos Itens 8.5 e 12.

**Aviso:** rodei por engano um `rm -f nul` na raiz do projeto, o que as minhas regras proíbem. O `git status` estava limpo antes e depois, então nada foi apagado.

### Premissas críticas
1. Motor é a única fonte e o estado é JSON com semente → **CONFIRMADA** (`src/engine/tipos.ts:10-25`, `src/engine/motor.ts:95-151`).
2. Capacitor 8 com Node 22 → **CONFIRMADA** (o CLI pede `>=22.0.0`; a máquina tem 22.2.0). As três versões de plugin existem no npm e aceitam core `>=8.0.0`.
3. Ouvintes nativos por página → **CONFIRMADA** (`BridgeWebViewClient.java:62-64`).
4. Nenhuma chave no repositório → **CONFIRMADA hoje**, inclusive no histórico. A proteção tem lacuna (correção 9).
5. Toda animação e espera passa por `animar()` → **CONFIRMADA** (`src/scene/cena.ts:115-124`). O CSS do resultado fica fora (correção 6).
6. Nenhuma onda altera arquivo de outra → **REFUTADA** (correções 1 e 2).
7. Sem biblioteca nativa → **CONFIRMADA** no `@capacitor/android`. Não abri os pacotes dos plugins; o `verificar-apk` cobre isso.

### Checklist → itens NÃO
- **Exclusividade e ordem:** correções 1 a 3.
- **Before e linhas:** 7.1 aponta uma linha errada; 8.2 está em aberto.
- **Confiança `alta` com evidência:** falha nos Itens 11 e 13 (correções 7 e 8).

### Correções exigidas

**1. [lacuna técnica] Onda 0 com o escopo real (linhas 962-969).**
- O worktree já altera `src/shared/config.ts` e `src/partida/config.ts`. Também cria `src/shared/retomada.ts`, `src/engine/validar.ts`, `src/partida/{abertura,atividade}.ts`, `src/scene/roteiro.ts` e `tests/shared/**`.
- Trocar o título por "Sons, animações, salvar/retomar e zoom".
- Trocar **Arquivos** por: `src/scene/**`, `src/partida/**`, `jogo.html`, `src/shared/{config,retomada}.ts`, `src/engine/validar.ts`, `src/ui/telas/inicio.ts`, `tests/{scene,partida,shared}/**`, `scripts/capturas-jogo.mjs`, `docs/piloto/**`.
- Acrescentar aos critérios: recarregar em `rolar` e `mover`; save inválido descartado; vitória apaga o save.

**2. [lacuna técnica] Onda 1 sem o que a Onda 0 já faz.** Do jeito atual, ela sobrescreveria a retomada real com uma versão inerte.
- Linha 166: trocar por "A Onda 1 cria só a versão inerte de `src/plataforma/index.ts`. `src/shared/retomada.ts` vem pronto da Onda 0."
- Linha 973: trocar `src/shared/**` por `src/shared/{tokens.css,contratos.ts}` e retirar `src/partida/config.ts`.
- Linha 974: "Itens 2, 4 e 5; conferir 1, 3 e 6."

**3. [lacuna técnica] Dependências (linhas 982-984, 1030 e 1039).**
- Trocar por: "**2, 3, 4 e 6:** Ondas 0 e 1. **3:** também a junção de `jogo_ludo-telas` (última montagem). **7 e 8:** só a Onda 1."
- Risco da linha 1039: "Onda 0 atrasar → 2, 3, 4 e 6 esperam; 7, 8 e 9 seguem."
- Itens 1, 7.2, 7.4 e 8.1: marcar "Feito na Onda 0; só conferir".
- Item 11: fica com a plataforma e a conferência de `validarEstado`.
- A Onda 6 deve reconciliar `src/partida/atividade.ts` com `aoMudarAtividade`, para não haver dois controles de segundo plano.

**4. [lacuna técnica] Zoom por pinça não aparece no plano.** Está em `docs/decisoes.md` e, pelo diário, na Onda 0.
- Criar o Item 15.7: pinça, toque duplo e botão "Vista padrão", em `camera.ts`, `cena.ts`, `main.ts` e `jogo.html`.
- Incluir os métodos novos na API congelada (linha 830).
- No 7.5, chamar `reposicionarPeoes()` também após zoom e volta à vista padrão.
- No 7.1, prever o botão novo ao lado de `#pausar`.
- Teste: o segundo dedo não pode virar jogada. Hoje `main.ts:64` ignora o segundo ponteiro.

**5. [lacuna técnica] Contrato de som desatualizado (Itens 4, 10 e 15.4).**
- A API real tem `suaVez()` e `duracaoMs` (`src/efeitos/tipos.ts:11-22`), e o 15.4 não usa nenhum dos dois. Em velocidade lenta ou rápida, o som do dado sai fora dos quiques.
- Item 4: trocar as interfaces `Impacto` e `Efeitos` por `export type { Efeitos, Impacto } from '../efeitos/tipos';`.
- 15.4: passar `duracaoMs` = 850 × fator de velocidade, e chamar `suaVez()` só na vez de humano.
- Item 10 e Onda 5: marcar "CONCLUÍDA". Retirar as pendências das linhas 1058 e 1059.

**6. [lacuna técnica] "Reduzir movimento" não vale no resultado e na pausa da partida.**
- O CSS depende de `data-reduzir` (`src/ui/estilo/base.css:103`), aplicado só em `src/ui/main.ts:32`. Em `jogo.html`, o confete HTML continuaria animado com o ajuste ligado.
- No 15.5 ou 7.3, acrescentar `aplicarMovimento(ajustes);` depois de `const ajustes = ajustesSalvos();`, com teste.

**7. [lacuna técnica] Testes que não rodam no ambiente atual.**
- **Item 11:** usa `document` e `addEventListener`, mas o Vitest roda em Node e não há jsdom nem happy-dom. Só a Onda 1 pode mexer em `package.json`. Decidir já: incluir `happy-dom` no Item 5 ou injetar as dependências em `criarPlataforma`.
- **Item 13:** o E2E em `.mjs` usa `ROTULOS`, que está em `.ts`, e o Node 22.2 não importa TypeScript. Acrescentar: "carregar com `servidor.ssrLoadModule('/src/shared/contratos.ts')`".

**8. [lacuna técnica] Build Android sem os arquivos web (Ondas 1, 7 e Item 13, linha 787).**
- `dist/`, `assets/public` e `capacitor-cordova-android-plugins` são ignorados pelo Git. Num clone limpo ou no CI, `cap sync` falha sem o `dist`.
- Trocar por: "`npm ci`, `npm run build`, `npx cap sync android` e só então o Gradle", dentro do próprio job `android`.

**9. [lacuna técnica] Segurança da chave (Item 3, linha 122).**
- "Nenhuma mudança" não basta: `.gitignore` cobre `*.jks` e `*.keystore`, mas não `*.p12`, `*.pfx` e `*.pem`. Acrescentar os três, na Onda 1.
- No manual: caminho com `/` em `storeFile`, porque `\` é escape em `.properties`; e senha digitada no `keytool`, nunca na linha de comando.

**10. [lacuna técnica] Troca de assinatura no tablet (Ondas 10 e 11, Riscos).**
- O tablet já tem o APK de depuração. O release tem outra assinatura e não instala por cima; desinstalar apaga jogadores e partida.
- Acrescentar o risco e o passo de desinstalar uma vez, com aviso ao usuário.
- "Instalar por cima mantendo a partida" deve ser testado de release para release.

**11. [decisão do usuário] Tela cheia.**
- O plano corta "tela cheia imersiva" (linha 37) e diz que o `capacitor.config.ts` não muda (Item 6). O piloto tem, sem commit, `SystemBars: { hidden: true, … }`.
- Recomendo aceitar a do piloto: retirar o corte e atualizar o Item 6. Se não, descartar antes da junção.

**12. [lacuna técnica] Trechos a atualizar.**
- **7.1:** `#janela` fecha na linha **31**, não 36. O arquivo tem 34 linhas, e apagar até o fim levaria junto o `<script>`. `#lancar` está na linha 16.
- **8.2:** o before atual está em `src/ui/telas/partida.ts:44-47`:
  ```ts
  function iniciar(): void {
    const montagem = montarConfig(r, jogadores);
    if (montagem.ok) window.location.href = urlDaPartida(montagem.config);
  }
  ```
  Reconferir após a junção da "última montagem". Importar também `confirmar`.
- **8.3:** as linhas 14-18 continuam certas. Trocar também o `env(...)` do rodapé, em `telas.css:142`.
- **8.7:** o teste do rodapé e as medidas em paralelo já existem. Faltam 711×1138 e 1138×711, e limitar a três por vez (hoje são seis).
- **Linha 1034:** "75 testes" → "125 testes, mais os que entrarem". Retirar a linha 13 e o aviso "sem commit" dos Itens 5 e 12.

**13. [lacuna técnica] Regras sem dono.**
- Nenhuma onda possui `motor.ts`, `tabuleiro.ts`, `src/bot/**`, `tests/engine/**` e `tests/bot/**`.
- Acrescentar: "Correções da auditoria entram antes da Onda 6, que reconfere os limites de `validarEstado`."

### Riscos e simplificações sugeridos
- **Save incoerente:** `validarEstado` deve rejeitar também quatro peões em 56 sem vencedor.
- **Substituição silenciosa:** entre a Onda 0 e a Onda 3, começar outra partida apaga a salva sem perguntar. Vale antecipar o 8.2.
- **Limite de carga:** `verificar.mjs` usa 3 workers, mas a regra dos worktrees é 2. O teto de 3 páginas de Chrome no total precisa de fila, como a do tablet.
- **Junção do piloto:** ele altera `capturas-jogo.mjs` perto da linha do 15.6; é provável um conflito pequeno.
- **Repositório público:** não publicar o caminho exato da chave no manual.

### Conhecimento durável candidato
- O build Android exige `npm run build` e `cap sync` antes do Gradle, porque os arquivos web não são versionados — `android/.gitignore:93,96`, `android/app/build.gradle:42`
- `jogo.html` e `index.html` são páginas separadas: ajustes globais como `data-reduzir` precisam ser aplicados em cada uma — `src/ui/main.ts:32`, `src/ui/estilo/base.css:103`
- A troca de página remove os ouvintes nativos do Capacitor — `BridgeWebViewClient.java:62-64`
- `duracaoMs` precisa acompanhar a velocidade para o som do dado bater com os quiques — `src/efeitos/tipos.ts:11-12`

# 2º ciclo (29/12/2026)

Três correções de texto, aplicadas no plano: `tests/regras/conducao.test.ts` na Onda 2, `terminou` no Item 9.4 e a dependência do cenário 4 na Onda 7. As 13 do primeiro ciclo foram atendidas.

## Conhecimento durável candidato
- `Partida` é construída em três lugares: `src/partida/main.ts`, `tests/partida/partida.test.ts` e `tests/regras/conducao.test.ts`. Mudar o construtor ou a HUD exige ajustar os três.
- `appStateChange` avisa "inativo" em `onStop`, não em `onPause`: perder só o foco não pausa a partida.
- A tela acesa é um sinal da janela do Android: quem liga precisa desligar, inclusive na página seguinte.
