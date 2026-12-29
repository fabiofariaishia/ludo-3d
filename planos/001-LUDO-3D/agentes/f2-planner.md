# Conhecimento durável candidato (planner)

- Pausa e velocidade são controladas só no relógio da `Cena`, porque toda espera passa por `animar()` — `src/scene/cena.ts:114-124`, `:133-157`
- O reinício global de margens da partida descentraliza `<dialog>` — `src/partida/estilo.css:1-3`; `src/ui/componentes/dialogo.ts:6`
- A partida é guiada pela `fase` do estado, por isso retomar não exige fluxo próprio — `src/partida/partida.ts:43-50`
- Capacitor: cada navegação remove os ouvintes dos plugins — `@capacitor/android` 8.7.2, `BridgeWebViewClient.onPageStarted`; `Bridge.java:634-639`
- O estado contém a semente dos próximos dados; no online, ela fica só no servidor — `src/engine/tipos.ts:22`
- O nome do participante é cortado em 14 caracteres também na partida; o nome digitado do convidado deve respeitar `MAX_NOME` — `src/partida/config.ts:44`; `src/ui/armazenamento.ts:21`
