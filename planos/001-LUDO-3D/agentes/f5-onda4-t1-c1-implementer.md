### Onda implementada: 4 (Telas), Item 14a
Worktree: D:/projetos/jogo_ludo/.claude/worktrees/onda4-t1 · Basetree d36cdbc60ac0d63e6d315bd4dfb572708fdec0b3
STATUS: concluída (sem commit)

### Mudanças feitas
- src/ui/fundo/cena.ts: moldura do início lê `--moldura` (antes `#0f6fd1` fixo).
- src/ui/main.ts: `manterTelaAcesa(false)` na entrada das telas.
- scripts/capturas-telas.mjs: medidas 711x1138 e 1138x711 (teclado 420 e 330).
- tests/ui/cena.test.ts e tests/ui/main.test.ts: novos.
- docs/telas: 24 capturas novas do tablet; 4 regravadas (06-partida-915x412, 10-como-jogar-1280x800, -412x915, -915x412), que mudaram de tamanho/layout em relação à base. As demais foram restauradas da base (diferença só de fase da animação ou antialiasing de emoji, conferida visualmente por amostra: início, jogadores, editor, resultado). Compactadas com scripts/compactar-capturas.py.

### TDD
VERMELHO (`npx vitest run tests/ui/cena.test.ts tests/ui/main.test.ts --maxWorkers=2`):
```
tests/ui/cena.test.ts > cena do início > pinta a moldura com a cor --moldura, a mesma da partida
AssertionError: expected [ '0f6fd1' ] to deeply equal [ '123456' ]
tests/ui/main.test.ts > entrada das telas > solta a tela que a partida deixou acesa
AssertionError: expected "spy" to be called once with arguments: [ false ]   Number of calls: 0
Test Files  2 failed (2)   Tests  2 failed (2)
```
VERDE (`npx vitest run tests/ui --maxWorkers=2`):
```
montagem-salva 12, partida-config 19, armazenamento 11, cena 1, desenhos 2, main 1
Test Files  6 passed (6)   Tests  46 passed (46)
```

### Testes executados
- `npx vitest run tests/ui --maxWorkers=2`: 46/46.
- `npx tsc --noEmit`: saída 0.
- `node scripts/capturas-telas.mjs`: "Fluxo completo sem erros no console, sem rolagem horizontal e com alvos de 48 px." (8 medidas; o script usa até 3 páginas simultâneas, fila não alterada conforme o plano, embora os critérios falem em 2 por agente).

### Como verificar
Os dois comandos acima; abrir docs/telas/*-711x1138.png e *-1138x711.png.

### Pendências/desvios do plano
- Nenhum desvio de código.

### DÚVIDAS (defeitos vistos, em arquivos fora da lista da onda; não alterados)
1. 04-jogadores-711x1138: o nome "Carolina Maria" aparece cortado ("Carolin...") e "prefere azul" quebra em duas linhas (cartões em 2 colunas; src/ui/estilo/telas.css ou src/ui/telas/jogadores.ts). O script não detecta porque só mede button/h1/h2/h3.
2. 06-partida-na-tela-1138x711: "Começar partida" fica abaixo da dobra (só aparece a borda superior); é preciso rolar (src/ui/estilo/telas.css).
3. Capturas 13-pausa e 14-resultado refletem os componentes da base; a Onda 2 altera pausa.ts/resultado.ts em paralelo, então convém regravá-las na integração.

### E2E
Nenhum cenário e2e criado (sem tela nova; a verificação é o script de capturas).
