# Onda 8 (Loja e manual) - tentativa 1, ciclo 1 - implementer

WORKTREE: D:/projetos/jogo_ludo/.claude/worktrees/onda8-t1
STATUS: concluída (restam só os dados que dependem do usuário)

### Onda implementada: 8 - Loja e manual (Item 17)

### Mudanças feitas (arquivos novos, nenhum existente alterado)
- `docs/loja/ficha.md` - título (26/30), descrição curta (<= 80), completa (<= 4000), categoria, segurança dos dados (nada coletado nem compartilhado), demais declarações e medidas das imagens. Quadro único "Dados a definir".
- `docs/loja/privacidade.md` - sem internet, anúncios ou contas; o que fica no aparelho e como apagar. Quadro único "Dados a definir" (titular, contato, endereço público, vigência).
- `docs/loja/roteiro.md` - envio à Play e teste fechado; exigências anotadas (alvo 36; 12 testadores por 14 dias) com a página oficial para reconferir no dia. Não foram reconferidas agora.
- `docs/manual.md` - gerar, instalar, atualizar, recuperar; chave com `storeFile` usando `/`, senhas só digitadas no `keytool`, sem caminho real.
- `tests/loja/capturas-loja.test.ts` - limites de texto, ficha do repositório e medidas das imagens.
- `scripts/capturas-loja.mjs` - destaque 1024x500, 4 capturas de telefone (1080x1920) e 4 de tablet (2560x1440). Confere limites de texto, medidas, ausência de canal alfa, proporção máxima 2:1, peso de 8 MB e console. Opções `--saida <pasta>` e `--so-textos`. Sem opção, grava em `docs/loja/imagens/` (nada foi gravado no repositório).

### TDD
Teste versionado em `tests/loja/capturas-loja.test.ts` (Vitest, sem abrir o Chrome; decisão do orquestrador). Para o vermelho, o script foi trocado por um stub, depois restaurado (conferido com `cmp`).

VERMELHO (`npx vitest run tests/loja --maxWorkers=2`, stub):
```
× textos da ficha > lê os três blocos, também com quebra de linha do Windows
  AssertionError: expected { titulo: '', curta: '', completa: '' } to deeply equal { Object (titulo, curta, ...) }
✓ textos da ficha > aceita no limite, contando caracteres completos   (o stub devolve [], que é o esperado aqui)
× textos da ficha > reprova acima do limite e texto ausente
  AssertionError: expected [] to deeply equal [ …(3) ]
× textos da ficha > a ficha do repositório respeita os limites
  AssertionError: expected '' to contain 'Ludo 3D'
× medidas das imagens > mede o PNG pelo cabeçalho e recusa outro formato
  AssertionError: expected { Object (largura, altura, ...) } to deeply equal { largura: 1024, altura: 500, …(1) }
× medidas das imagens > reprova medida errada e transparência
  AssertionError: expected [] to deeply equal [ Array(1) ]
× medidas das imagens > reprova captura acima de 2:1 e arquivo acima de 8 MB
  AssertionError: expected [] to deeply equal [ Array(1) ]
Tests  6 failed | 1 passed (7)
```

VERDE:
```
✓ tests/loja/capturas-loja.test.ts (7 tests) 38ms
Test Files  1 passed (1)
     Tests  7 passed (7)
```

### Testes executados
- `npx vitest run tests/loja --maxWorkers=2` -> 7 passaram, 0 falharam (2,4 s).
- `npx tsc --noEmit` -> saiu com 0.
- `node scripts/capturas-loja.mjs --so-textos` -> sem problemas.
- `node scripts/capturas-loja.mjs --saida <temporária>` -> 9 imagens nas medidas certas, sem erros no console (cerca de 22 s). Destaque e amostra das capturas conferidos visualmente.

### Como verificar
No worktree: `npm ci` e `node scripts/capturas-loja.mjs --saida <pasta temporária>`.

### E2E
Nenhuma tela criada ou alterada; não se aplica.

### Pendências e desvios
- Pendentes do usuário: titular, contato, endereço público, idade do público (e tipo de conta no roteiro).
- Imagens finais: Onda 9, depois das mudanças visuais. O script usa `.palco[data-pronta="sim"]`, o link "Jogar", o botão "Começar partida", `jogo.html?pular=260|fim`, `#mensagem` com "escolha" (ou botão "Mover peão ...") e um `dialog` visível no fim; se as Ondas 2 a 4 mudarem isso, ajustar aqui.
- O manual e a privacidade descrevem o estado após a integração: assinatura por `LUDO_KEYSTORE_PROPERTIES` e versão (Item 14c), `allowBackup="false"` (Item 15; hoje está `true`), `scripts/verificar-apk.mjs` (Item 16) e `scripts/gerar-icones.mjs` (Item 15). Conferir na Onda 9.
- A ficha não cita pausa, botões numerados por peão nem símbolos no tabuleiro (ainda não existem nesta base); acrescentar na Onda 9, se desejado.
- Desvio: `tests/loja/capturas-loja.test.ts` fica fora da lista de arquivos da onda, por decisão do orquestrador. O import do `.mjs` usa `@ts-expect-error`, porque o script não tem declaração de tipos.

FALHA-FORA-DO-ESCOPO: nenhuma.

### Dúvidas
- A ficha usa `docs/loja/imagens/` como destino; versionar ou não as imagens fica para a Onda 9.
