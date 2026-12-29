### Onda implementada: 7 - CI e E2E (tentativa 1)

Worktree: `D:/projetos/jogo_ludo/.claude/worktrees/onda7-t1` (arvore-base `5bc10764d4106ebed19ec4d33808b7aab9a9b734`). Nenhum comando git que altere o repositório.

### Mudanças feitas
- `.github/workflows/ci.yml` - novo, igual ao texto do Item 16 (testes em 2 partes, E2E, Android com verificador). Os SHAs de checkout v7.0.1, setup-node v7.2.0 e setup-java v6.3.0 foram conferidos com `gh api`.
- `scripts/verificar-apk.mjs` - novo: `aapt2 dump badging` das build-tools mais novas em `ANDROID_HOME`; pacote, versão 1.0.0, mínimo 24, alvo 36, sem depuração, sem native-code, permissões exatas; `--assinado` usa `apksigner.jar`. Saída 0 aprovado, 1 reprovado, 2 erro de uso ou ambiente.
- `tests/e2e/rodar.mjs` - Vite em `port: 0`, Chrome instalado, 412x915 e 1138x711, 2 páginas por vez, reprova com erro de console ou exceção. WebGL por software com `CI` ou `E2E_SOFTWARE=1`; no Windows, `d3d11`.
- `tests/e2e/cenarios.mjs` - os 8 cenários (o 4 dividido em `4-telas` e `4-partida`), com o campo `onda` nos dependentes. Sem espera por tempo; a pausa é provada com `page.clock.runFor`.
- `tests/e2e/filtro.mjs` - `--so` (ex.: `--so 3`, `--so 4`, `--so 4-telas,7`); filtro vazio ou argumento desconhecido é erro.
- `tests/e2e/verificar-apk.test.ts` - 14 testes do verificador e do filtro. Entram no `vitest run` do CI.

### TDD
`npx vitest run tests/e2e --maxWorkers=2`, com stubs que devolviam vazio.

VERMELHO (trecho):
```
 ❯ tests/e2e/verificar-apk.test.ts (14 tests | 13 failed)
   ✓ conferirBadging > aprova o APK esperado, também com a saída antiga do aapt2 (sdkVersion)
   × conferirBadging > reprova por pacote
     → expected [] to have a length of 1 but got +0
   × conferirBadging > reprova por depuração
     → expected [] to have a length of 1 but got +0
   × escolherBuildTools > pega a versão mais nova por número, não por ordem de texto
     → expected undefined to be '35.0.0' // Object.is equality
   × selecionar (--so) > filtra por número, parte ou lista
     → expected [] to deeply equal [ '3' ]
```
VERDE:
```
 ✓ tests/e2e/verificar-apk.test.ts (14 tests) 49ms
 Test Files  1 passed (1)
      Tests  14 passed (14)
```
Os cenários E2E testam código que já existe (1, 4-telas, 7) ou que ainda não existe (os demais). O vermelho dos dependentes está abaixo; não há vermelho para 1, 4-telas e 7.

### Testes executados
- `npx tsc --noEmit` - sem erros.
- YAML lido com `yaml.safe_load` do Python - jobs `testes`, `e2e`, `android` (4, 4 e 8 passos). O workflow não foi executado.
- Verificador no APK de depuração (só leitura), com e sem `--assinado`:
```
APK REPROVADO:
- versão: esperado 1.0.0, veio 1.0
- depuração: o APK é depurável (application-debuggable)
saida=1
```
- Cópia sem assinatura do APK (em pasta temporária, apagada depois) com `--assinado`: acrescentou `assinatura: apksigner reprovou (DOES NOT VERIFY)`.
- `node tests/e2e/rodar.mjs --so 1,4-telas,7` (antes de fixar `d3d11`): 6 de 6.
- `--so 1,7` com `d3d11`: 4 de 4 (cenário 1: ~20 s; 7: ~4 s).
- `E2E_SOFTWARE=1 ... --so 1,4-telas,7`: 6 de 6, bem mais lento (16 a 59 s por execução).
- `--so 2,3,4-partida,5,6,8`: 0 de 12, como esperado:
  - 2 e 3: não há botão `Pausar` (Onda 2).
  - 4-partida: não há diálogo `Partida pausada` (Onda 2).
  - 5: não há grupo `Escolha o peão` (Onda 2).
  - 6: não há diálogo `Resultado da partida` (Onda 2).
  - 8: `imagem diferente: média 21.18, 35.4% dos pontos` (Onda 3). Controle: duas capturas sem perda de contexto são idênticas; depois da restauração o tabuleiro escurece (mapa de ambiente perdido).
- A suíte completa do projeto e o E2E completo não foram rodados.

### Como verificar
Na raiz do worktree:
```
npx vitest run tests/e2e --maxWorkers=2
node tests/e2e/rodar.mjs --so 7
node tests/e2e/rodar.mjs --so 4-telas
# com ANDROID_HOME definido só no processo:
node scripts/verificar-apk.mjs <apk>
```

### Pendências/desvios do plano
- Cenário 8 depende da Onda 3, não da Onda 2. O plano só citava dependência da Onda 2; ele está marcado com `onda: 3`.
- Na Onda 9: rodar 2, 3, 4-partida, 5 e 6 depois da Onda 2 e o 8 depois da Onda 3. O trecho desses cenários posterior ao ponto de falha ainda não foi exercitado.
- O `rodar.mjs` roda todos por padrão, sem pular os dependentes; o job `e2e` só fica verde com as Ondas 2 e 3 integradas.
- Tempo no runner não confirmado. Pela medição por software, a estimativa é de alguns minutos, dentro dos 15 do job; o total local com placa de vídeo deve passar pouco da faixa de 70 a 160 s, também não medido.
- Arquivos além dos citados no Item 16, todos em `tests/e2e/`: `cenarios.mjs`, `filtro.mjs` e o teste unitário.
- Sem script `e2e` no `package.json` (fora do escopo da onda).
