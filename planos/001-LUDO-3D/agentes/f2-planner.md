# Conhecimento durável candidato (planner)

- Capacitor: cada navegação remove os ouvintes dos plugins — `@capacitor/android` 8.7.2, `BridgeWebViewClient.java`, `onPageStarted`; `Bridge.java:634-639`
- Capacitor 9 exige Node 24; o projeto deve fixar a linha 8 — `docs/diario.md` (Node 22.2.0) e `engines` do `@capacitor/cli` 9.2.1
- O estado contém a semente dos próximos dados; no online, ela fica só no servidor — `D:\projetos\jogo_ludo-piloto\src\engine\tipos.ts`, campo `semente`
- Áreas seguras chegam por `--safe-area-inset-*`, não só por `env()` — `@capacitor/android` 8.7.2, `SystemBars.java:55` e `:284-287`
