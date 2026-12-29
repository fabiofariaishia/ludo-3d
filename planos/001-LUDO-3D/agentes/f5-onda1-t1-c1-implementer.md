### Onda implementada: 1 — Base (tentativa 1)

Worktree: D:/projetos/jogo_ludo/.claude/worktrees/onda1-t1

### Mudanças feitas
- `package.json` — versão 1.0.0; scripts `e2e` e `apk:verificar` (os arquivos que eles chamam são da Onda 7); `@capacitor-community/keep-awake` 8.0.1 fixo.
- `package-lock.json` — atualizado pelo `npm install`.
- `.gitignore` — `*.p12`, `*.pfx`, `*.pem`.
- `src/shared/tokens.css` — variável `--moldura: #0f6fd1` (ainda sem uso; nada muda na tela).
- `src/plataforma/aparelho.ts` (novo) — `ouvirAtividade` e `manterTelaAcesa`, como no Item 4 (ainda sem chamador).
- `tests/plataforma/aparelho.test.ts` (novo) — 4 testes.
- `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle` — gerados pelo `cap sync`, com os DOIS plugins (keep-awake e app).

### TDD
- `tests/plataforma/aparelho.test.ts` (com stub vazio) — VERMELHO:
```
FAIL tests/plataforma/aparelho.test.ts > atividade do aparelho > no app, só o plugin é ouvido e o estado inicial chega
FAIL tests/plataforma/aparelho.test.ts > atividade do aparelho > no navegador, só a página é ouvida e o estado inicial chega
AssertionError: expected [] to deeply equal [ [ true ] ]
FAIL tests/plataforma/aparelho.test.ts > tela acesa > no app, liga e desliga pelo plugin
AssertionError: expected [ +0, +0 ] to deeply equal [ 1, +0 ]
 Test Files  1 failed | 1 passed (2)
      Tests  3 failed | 4 passed (7)
```
  VERDE:
```
 ✓ tests/plataforma/voltar.test.ts (3 tests) 11ms
 ✓ tests/plataforma/aparelho.test.ts (4 tests) 17ms
 Test Files  2 passed (2)
      Tests  7 passed (7)
```
  O 4º teste ("no navegador, não chama o plugin") é de ausência de chamada e por isso já passava com o stub.

### Testes executados
- `npm ci` → 153 pacotes instalados.
- `npx vitest run tests/plataforma --maxWorkers=2` → 7/7.
- `npx tsc --noEmit` → sem erros.
- `npm run build` → concluído (aviso de chunk > 500 kB em RoundedBoxGeometry).
- `npx cap sync android` → "Found 2 Capacitor plugins": keep-awake 8.0.1 e app 8.1.3.
- Gradle e E2E não rodados (pedido / não há tela alterada).

### Como verificar
`git diff` no worktree (mais os dois arquivos novos) e os comandos acima.

### Pendências/desvios do plano
- Desvio: além dos testes de `ouvirAtividade` pedidos no Item 4, há 2 testes de `manterTelaAcesa`.
- `npm` relata 3 vulnerabilidades (1 moderada, 2 críticas), já presentes no `npm ci` anterior à dependência nova; não investigadas (fora do escopo).
- Compilação Gradle com o plugin novo ainda não comprovada (fica para as Ondas 6/9).
