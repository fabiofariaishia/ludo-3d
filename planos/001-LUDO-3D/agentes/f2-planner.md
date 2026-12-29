# Conhecimento durável candidato (planner)

- Pausa e velocidade são controladas só no relógio da `Cena`, porque toda espera passa por `animar()` — `src/scene/cena.ts:114-124`, `:133-157`
- O reinício global de margens da partida descentraliza `<dialog>` — `src/partida/estilo.css:1-3`; `src/ui/componentes/dialogo.ts:6`
- A partida é guiada pela `fase` do estado, por isso retomar não exige fluxo próprio — `src/partida/partida.ts:43-50`
- Capacitor: cada navegação remove os ouvintes dos plugins — `@capacitor/android` 8.7.2, `BridgeWebViewClient.onPageStarted`; `Bridge.java:634-639`
- O estado contém a semente dos próximos dados; no online, ela fica só no servidor — `src/engine/tipos.ts:22`
- O nome do participante é cortado em 14 caracteres também na partida; o nome digitado do convidado deve respeitar `MAX_NOME` — `src/partida/config.ts:44`; `src/ui/armazenamento.ts:21`

## Reescrita de 29/12/2026

- O sinal de tela acesa fica na janela do Android e sobrevive à troca entre `jogo.html` e `index.html`, então o início precisa desligá-lo — `KeepAwakePlugin.java`, método `keepAwake` (pacote 8.0.1); `src/ui/main.ts:39`
- O Capacitor avisa "ativo" em `onResume` e "inativo" só em `onStop` — `BridgeActivity.java:97` e `:118`
- O `SystemBars` faz o `env(safe-area-inset-*)` funcionar em WebViews novos e antigos, sem variáveis extras — `SystemBars.java`, `initWindowInsetsListener`
- Uma faixa decodificada ocupa cerca de 23 MB por minuto, e o "Variar" mantém duas — `src/musica/tocador.ts:128-131`, `:183-199`
- `som-controles.ts` guarda uma cópia própria dos ajustes; quem os muda em outro lugar precisa avisá-lo — `src/partida/som-controles.ts:17`
- O reinício de margens da partida tira a centralização do `<dialog>` — `src/partida/estilo.css:1-5`
- O build Android exige `npm run build` e `cap sync` antes do Gradle — `android/.gitignore:93-96`
