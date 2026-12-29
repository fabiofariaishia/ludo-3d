### Onda implementada: 5 — Música (Item 14b)

### Mudanças feitas
- `src/musica/tocador.ts` — constante `ANTECEDENCIA = 15`; variável `espera`; `parar()` cancela a espera; `agendarProxima` passa a esperar até 18 s do fim (confere de novo se o relógio do áudio estiver parado); a carga e o agendamento foram para `carregarProxima`, que mantém a tentativa com a faixa seguinte em caso de falha.
- `tests/musica/tocador.test.ts` — `describe('variar')` com relógio falso: começo com uma só faixa; entrada com mistura perto do fim e continuação da fila; minimizada não carrega; desligar cancela a espera; desligar cancela a agendada. `montar()` passou a devolver `alvo`.

Worktree: `D:/projetos/jogo_ludo/.claude/worktrees/onda5-t1`

### TDD
`npx vitest run tests/musica --maxWorkers=2`

VERMELHO (código de produção intacto; falhas por asserção):
```

 RUN  v3.2.7 D:/projetos/jogo_ludo/.claude/worktrees/onda5-t1

 ✓ tests/musica/ajustes-de-som.test.ts (13 tests) 16ms
 ❯ tests/musica/tocador.test.ts (18 tests | 4 failed) 260ms
   ✓ começo da música > só começa depois do primeiro toque, em repetição e com entrada suave 30ms
   ✓ começo da música > desligada, não cria áudio nem carrega o arquivo 11ms
   ✓ começo da música > falha ao carregar fica em silêncio, sem erro nem repetição a cada toque 30ms
   ✓ começo da música > sem AudioContext no aparelho não lança 2ms
   ✓ controles durante a música > desligar sai suave e religar volta do mesmo ponto 31ms
   ✓ controles durante a música > trocar de faixa para a anterior e começa a nova; o volume muda sem recomeçar 29ms
   ✓ controles durante a música > abaixa na vitória e volta depois 16ms
   ✓ controles durante a música > minimizar suspende o contexto e voltar retoma, sem recomeçar 31ms
   ✓ controles durante a música > encerrar para tudo e fecha o contexto 16ms
   ✓ controles durante a música > informa a posição dentro da faixa 15ms
   × variar > no começo há uma só faixa carregada 19ms
     → expected "spy" to be called 1 times, but got 2 times
   × variar > perto do fim a seguinte entra com mistura e a fila continua 12ms
     → expected [ NoFalso{ …(17) }, …(2) ] to have a length of 2 but got 3
   × variar > minimizada, não carrega a seguinte; ao voltar, carrega no tempo certo 2ms
     → expected "spy" to be called 1 times, but got 2 times
   × variar > desligar cancela a espera 2ms
     → expected "spy" to be called 1 times, but got 2 times
   ✓ variar > desligar cancela também a que estava agendada 2ms
   ✓ jogar de novo > a posição passa de uma página para a outra uma única vez 1ms
   ✓ jogar de novo > ignora dado corrompido e depósito bloqueado 1ms
   ✓ jogar de novo > a partida nova continua de onde a música estava, sem esperar toque 6ms
 ✓ tests/musica/arquivos.test.ts (2 tests) 15ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/musica/tocador.test.ts > variar > no começo há uma só faixa carregada
AssertionError: expected "spy" to be called 1 times, but got 2 times
 ❯ tests/musica/tocador.test.ts:175:22
    173|   it('no começo há uma só faixa carregada', async () => {
    174|     const { contexto, carregar, ate } = await variando();
    175|     expect(carregar).toHaveBeenCalledTimes(1);
       |                      ^
    176|     expect(contexto.musicas).toHaveLength(1);
    177|     expect(contexto.musicas[0]!.loop).toBeFalsy();

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/4]⎯

 FAIL  tests/musica/tocador.test.ts > variar > perto do fim a seguinte entra com mistura e a fila continua
AssertionError: expected [ NoFalso{ …(17) }, …(2) ] to have a length of 2 but got 3

- Expected
+ Received

- 2
+ 3

 ❯ tests/musica/tocador.test.ts:193:30
    191|     primeira!.onended!();
    192|     await vi.advanceTimersByTimeAsync(0);
    193|     expect(contexto.musicas).toHaveLength(2);
       |                              ^
    194|     await ate(179);
    195|     expect(contexto.musicas).toHaveLength(3);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/4]⎯

 FAIL  tests/musica/tocador.test.ts > variar > minimizada, não carrega a seguinte; ao voltar, carrega no tempo certo
AssertionError: expected "spy" to be called 1 times, but got 2 times
 ❯ tests/musica/tocador.test.ts:205:22
    203|     // o relógio do áudio fica parado, o da página segue
    204|     await vi.advanceTimersByTimeAsync(600_000);
    205|     expect(carregar).toHaveBeenCalledTimes(1);
       |                      ^
    206|     musica.retomar();
    207|     await ate(81);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/4]⎯

 FAIL  tests/musica/tocador.test.ts > variar > desligar cancela a espera
AssertionError: expected "spy" to be called 1 times, but got 2 times
 ❯ tests/musica/tocador.test.ts:219:22
    217|     expect(vi.getTimerCount()).toBe(0);
    218|     await ate(90);
    219|     expect(carregar).toHaveBeenCalledTimes(1);
       |                      ^
    220|     expect(contexto.musicas).toHaveLength(1);
    221|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/4]⎯


 Test Files  1 failed | 2 passed (3)
      Tests  4 failed | 29 passed (33)
   Start at  19:13:13
   Duration  1.95s (transform 338ms, setup 0ms, collect 536ms, tests 292ms, environment 1ms, prepare 1.04s)

```

VERDE:
```

 RUN  v3.2.7 D:/projetos/jogo_ludo/.claude/worktrees/onda5-t1

 ✓ tests/musica/ajustes-de-som.test.ts (13 tests) 19ms
 ✓ tests/musica/tocador.test.ts (18 tests) 197ms
 ✓ tests/musica/arquivos.test.ts (2 tests) 16ms

 Test Files  3 passed (3)
      Tests  33 passed (33)
   Start at  19:13:27
   Duration  1.86s (transform 335ms, setup 0ms, collect 578ms, tests 231ms, environment 1ms, prepare 1.06s)

```

### Testes executados
- `npx vitest run tests/musica --maxWorkers=2` → 3 arquivos, 33 testes, 0 falhas.
- `npx tsc --noEmit` → sem erros (código 0).
- E2E: não se aplica (nenhuma tela criada ou alterada).

### Como verificar
- Rodar os dois comandos acima no worktree. Com "Variar", só há uma faixa decodificada até 18 s do fim.

### Pendências/desvios do plano
- Desvio decidido pelo orquestrador: `clearTimeout(espera)` na troca de escolha, em `sincronizar()` (ver o complemento abaixo).
- Registro `agentes/onda-5.md` citado nas "Regras para todas" não foi criado: este relatório é o registro.

## Complemento: espera cancelada na troca de escolha

### Mudanças feitas
- `src/musica/tocador.ts` — `sincronizar()` cancela a espera ao começar a carga de outra escolha; `agendarProxima` não faz nada enquanto há carga (cobre a faixa que acaba durante a troca); `retomarEspera()` rearma quando o "Variar" continua tocando (voltou antes de a fixa carregar, ou a fixa falhou).
- `tests/musica/tocador.test.ts` — quatro testes novos em `describe('variar')`.

### TDD
VERMELHO 1 (antes da mudança):
```
   × variar > trocar por faixa fixa perto do fim não carrega faixa a mais nem retém a espera 17ms
     → expected 1 to be +0 // Object.is equality
   × variar > a faixa que acaba durante a troca não rearma a espera 3ms
     → expected 1 to be +0 // Object.is equality
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
      Tests  2 failed | 35 passed (37)
```
Os testes de "voltar ao Variar" e "a fixa falhar" passavam, pois são de regressão. VERMELHO 2 (só o `clearTimeout` e a guarda, sem rearmar):
```
   × variar > voltar ao "Variar" antes de a fixa carregar retoma a espera 32ms
     → expected [ NoFalso{ …(17) } ] to have a length of 2 but got 1
   × variar > se a fixa falhar, o "Variar" que segue tocando retoma a espera 9ms
     → expected [ NoFalso{ …(17) } ] to have a length of 2 but got 1
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
      Tests  2 failed | 35 passed (37)
```
VERDE:
```
RUN  v3.2.7 D:/projetos/jogo_ludo/.claude/worktrees/onda5-t1

 ✓ tests/musica/ajustes-de-som.test.ts (13 tests) 20ms
 ✓ tests/musica/tocador.test.ts (22 tests) 201ms
 ✓ tests/musica/arquivos.test.ts (2 tests) 18ms

 Test Files  3 passed (3)
      Tests  37 passed (37)
   Start at  19:15:21
   Duration  3.28s (transform 784ms, setup 0ms, collect 984ms, tests 239ms, environment 1ms, prepare 1.99s)
```

### Testes executados
- `npx vitest run tests/musica --maxWorkers=2` → 37 testes, 0 falhas.
- `npx tsc --noEmit` → sem erros (código 0).
