# Piloto jogável do Ludo 3D

## Como rodar

```
npm ci
npm run dev                          # abre index.html (telas) e jogo.html (partida)
npm test
node scripts/capturas-jogo.mjs       # capturas em docs/piloto/, com o Chrome instalado
npx vite-node tests/medicao/duracao.ts
```

APK de depuração (JDK 21 e `android/local.properties` apontando para o SDK):

```
npm run build && npx cap sync android && cd android && ./gradlew assembleDebug
```

Saída em `android/app/build/outputs/apk/debug/app-debug.apk` (não versionada).

## Como está montado

- `src/engine`: regras puras (sem DOM, Three.js, relógio ou `Math.random`). Estado em JSON; `aplicar(estado, ação)` devolve o novo estado e os eventos.
- `src/bot`: máquina em três níveis. Fácil sorteia; médio segue prioridades; difícil pesa ganho, captura e risco.
- `src/scene`: tabuleiro, peões, dado e câmera, tudo gerado por código. O dado recebe o valor do motor e só anima até ele.
- `src/partida`: validação do `?config=`, HUD e o fluxo de turnos.
- Só em desenvolvimento, `jogo.html?pular=N` (ou `fim`) adianta a partida para testes e capturas, e `window.__ludo` expõe a cena e a partida.
- Salvamento: a partida é gravada a cada ação, antes de animar (`src/shared/retomada.ts`); `jogo.html?retomar=1` continua. Save inválido é apagado.
- Segundo plano: só `src/partida/atividade.ts` trata `visibilitychange` (é o ponto para trocar pelo plugin).
- Vista: pinça e roda até 3x (`src/scene/vista.ts`, matemática pura), toque duplo ou botão "Vista padrão" restauram.

Desempenho: o tabuleiro é uma malha só, os 16 peões são uma malha instanciada, a tela só é redesenhada quando algo muda (30 qps enquanto pulsa o destaque) e o buffer é limitado a 2,6 milhões de pixels (razão máxima 2).

## Interpretações das regras

Valem as de `decisoes.md`, que já registra a aprovação dos detalhes (auditoria de 29/12/2026). O motor segue assim:

- Bloqueio: a dupla barra só os adversários; eles não passam nem param ali, inclusive na própria saída.
- Sem bloqueio, cair numa casa comum captura todos os adversários que estiverem nela.
- Todas as casas de saída e estrelas são seguras para qualquer cor.
- Um 6 sem jogada possível ainda dá novo lançamento.
- A partida termina no primeiro que levar ao centro os 4 peões (Clássico) ou 2 (Rápido); não há 2º e 3º lugares.

## Tamanho das partidas

1000 partidas por modo, nível e tamanho de mesa, todos os jogadores do mesmo nível, sementes fixas (20261229 em diante). "Lançamentos" são todos os do dado, somando os jogadores.

| Modo | Jogadores | Nível | Média | p10 | p50 | p90 | p99 |
|---|---|---|---|---|---|---|---|
| Clássico | 4 | fácil | 406 | 324 | 400 | 496 | 572 |
| Clássico | 4 | médio | 470 | 339 | 461 | 616 | 729 |
| Clássico | 4 | difícil | 464 | 339 | 462 | 587 | 709 |
| Clássico | 2 | fácil | 179 | 150 | 177 | 213 | 247 |
| Clássico | 2 | médio | 176 | 143 | 172 | 215 | 252 |
| Clássico | 2 | difícil | 173 | 144 | 172 | 206 | 236 |
| Rápido | 4 | fácil | 229 | 167 | 226 | 294 | 383 |
| Rápido | 4 | médio | 212 | 136 | 199 | 307 | 422 |
| Rápido | 4 | difícil | 210 | 146 | 202 | 282 | 368 |
| Rápido | 2 | fácil | 113 | 86 | 112 | 140 | 168 |
| Rápido | 2 | médio | 84 | 64 | 81 | 108 | 137 |
| Rápido | 2 | difícil | 84 | 65 | 82 | 106 | 132 |

No nível médio, o Rápido pede cerca de metade dos lançamentos do Clássico (55% a menos com 4 jogadores, 52% com 2). Com 4 jogadores são 414 movimentos no Clássico e 206 no Rápido.

**Tempo (estimativa, não medido com pessoas):** supondo 2 s por lançamento da máquina e 4 s por lançamento de uma pessoa, com 4 jogadores uma partida média leva cerca de 20 minutos no Clássico e 9 no Rápido com 1 pessoa e 3 máquinas, e cerca de 30 e 14 minutos com 4 pessoas.

## Força da máquina

Vitórias do primeiro nível contra o segundo, 8000 partidas por linha (margem de 95% de cerca de 1 ponto). Com 4 jogadores são 2 de cada nível, com os assentos alternados.

| Confronto | Clássico, 2 | Clássico, 4 | Rápido, 2 | Rápido, 4 |
|---|---|---|---|---|
| médio x fácil | 87% | 88% | 96% | 95% |
| difícil x fácil | 91% | 90% | 97% | 97% |
| difícil x médio | 57% | 54% | 56% | 63% |

O médio e o difícil fazem primeiro a jogada que vence. O difícil pontua avanço e risco só dos peões que ainda contam para a vitória (no Rápido, os 2 mais adiantados) e dá metade do peso ao perigo no destino. Antes desses ajustes, com a meta de 2 peões, ele vencia o médio só em 35% (2 jogadores) e 51% (4) no Rápido.

## No tablet-alvo (Redmi Pad 2)

Medido em 29/12/2026: Android 15, 2560 x 1600 a 360 dpi (1138 x 711 px CSS, razão 2,25), WebView 159, tela a 90 Hz. APK de depuração.

### Abertura (5 aberturas a frio)

| Medida | Mediana | Faixa |
|---|---|---|
| Atividade na tela (`am start -W`) | 1,32 s | 1,28 a 1,51 s |
| Menu visível (primeiro desenho da página) | 2,00 s | 1,91 a 2,22 s |

Da tela "Nova partida" para a partida, o `DOMContentLoaded` de `jogo.html` (cena já montada) levou de 0,52 a 0,56 s.

### Quadros durante as animações

Intervalo entre quadros desenhados em sequência (dado rolando e peões andando), 4 jogadores, 25 a 30 s por medida, sem mais nada rodando no aparelho. O pulso do destaque fica de fora, porque é limitado de propósito.

| Situação | Mediana | p95 | p99 | Média |
|---|---|---|---|---|
| Antes, em pé | 22,3 ms (45 qps) | 44,5 ms | 55,7 ms | 24,8 ms |
| Depois, em pé | 11,2 ms (90 qps) | 22,4 ms | 33,5 ms | 16,5 ms |
| Depois, deitado | 11,2 ms (90 qps) | 22,3 ms | 22,4 ms | 14,0 ms |

O gargalo era o preenchimento de pixels. A correção foi trocar o material do tabuleiro (que cobre quase toda a tela) de `MeshStandardMaterial` para `MeshLambertMaterial`, mantendo a resolução (razão 1,79). Se for preciso mais folga, o próximo passo é baixar `PIXELS_MAXIMOS` em `src/scene/cena.ts`. São 5 chamadas de desenho por quadro. Memória após uma partida (antes da troca de material): cerca de 340 MB (PSS).

Com sons, partículas, contorno da vez e zoom (29/12/2026, Rápido com 4 jogadores, 30 s por orientação, sem os quadros da escolha de peão):

| Situação | Mediana | p95 | p99 | Média |
|---|---|---|---|---|
| Em pé | 11,2 ms | 22,4 ms | 33,5 ms | 15,1 ms |
| Deitado | 11,2 ms | 22,4 ms | 22,5 ms | 14,0 ms |

No mesmo dia: sons criados sem erro, partida parada e áudio suspenso ao minimizar, "Continuar partida" igual ao estado salvo depois de encerrar o processo, pinça e botão "Vista padrão", teclado em pé e deitado. O som não foi ouvido por uma pessoa. No console aparece `Error injecting safe area CSS`, do script nativo do `SystemBars` do Capacitor.

### Partida por toque

Uma partida completa (rápido, 1 pessoa contra 1 robô) foi montada nas telas e jogada só com toques (`adb input tap`), com o giro para deitado no meio; o robô venceu. Os toques vieram de um script, então o conforto do toque com o dedo ainda precisa ser avaliado por uma pessoa. A rotação do aparelho foi devolvida ao estado original.

Capturas: `piloto/aparelho-em-pe.png` e `piloto/aparelho-deitado.png`.

## Aplicativo Android

- Capacitor 8.7.2, `br.com.ludo3d`, "Ludo 3D", `targetSdk` 36, `minSdk` 24.
- Sem permissão de sistema (a de internet, que vem no modelo, foi retirada; o app abre normalmente sem ela).
- Tela cheia (barras do sistema escondidas; um deslize da borda as traz de volta).
- Ícone e tela de abertura ainda são os padrões do Capacitor.

## Pendências

- Pausa e resultado das telas (`criarPausa`, `criarResultado`): hoje a partida usa janelas próprias.
- Ícone próprio.
