VEREDITO: PASSOU

**O que verifiquei**
- Escopo: só `src/musica/tocador.ts` e `tests/musica/tocador.test.ts` mudaram → OK
- Item 14b (`tocador.ts:47-48`, `:177`, `:186-213`): igual ao plano; a segunda faixa só carrega a 18 s do fim → OK
- Acréscimo aprovado (`:189`, `:215-217`, `:234`, `:240`, `:260`): cancela na troca; rearma se o jogador voltar ao "Variar" ou se a carga falhar → OK
- `npx vitest run tests/musica --maxWorkers=2`: 37 de 37 testes passam; `npx tsc --noEmit`: código 0
- TDD: o relatório traz vermelho por asserção (4 falhas; no complemento, 2 e 2) e verde. Conferi o texto, não refiz o vermelho → OK
- Corridas: simulei na pasta temporária 1.500 sequências aleatórias de trocar, desligar, minimizar e voltar, com cargas de até 12 s e, em um terço, falhas de carga. Nenhuma violação:
  - no máximo uma espera ativa, e nenhuma após encerrar;
  - nunca mais de 2 faixas, sobreposição de até 3 s e nenhuma carga antecipada;
  - nada tocando com a música desligada;
  - nenhum silêncio acima de 25 s (não avaliado nas sequências com falha de carga).
- A simulação acusa defeitos: plantei dois (antecedência de 40 s; sem cancelamento nem validação) e ela detectou ambos.
- "Jogar de novo" perto do fim: 1 em cada 4 sequências começou nos últimos 20 s da faixa → OK
- Critérios do usuário: textos em português, nenhum segredo no diff, testes rápidos → OK. Não há `CLAUDE.md` na raiz do worktree.

### Correções necessárias (bloqueiam)
Nenhuma.

### Acabamento (não bloqueia)
- `tocador.ts:230-236`: ao voltar ao "Variar" antes de a fixa carregar, `esquecer()` não é chamado. O áudio da fixa fica na memória até a faixa atual acabar, e perto do fim podem ser três decodificadas. Pela leitura do código, já era assim antes da onda. Sugestão: descartar a carga abandonada nesse ponto.
- Não há teste próprio para retomar perto do fim nem para a faixa acabar com a seguinte ainda carregando; só a simulação cobriu esses casos.

FALHA-FORA-DO-ESCOPO: nenhuma

### Conhecimento durável candidato
- Minimizado, o relógio do áudio para, mas o `setTimeout` pode continuar. Por isso a espera precisa conferir `currentTime` ao disparar, em vez de confiar no tempo decorrido — `src/musica/tocador.ts:190-193`
- Toda troca de escolha incrementa `geracao` e invalida a carga da seguinte. Quem cancela uma troca sem trocar a faixa precisa rearmar a espera, senão o "Variar" perde a mistura — `src/musica/tocador.ts:215-217`, `:232-234`, `:260`
