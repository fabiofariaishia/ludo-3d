# Onda 8 (Loja e manual) - tentativa 1, ciclo 1 - implementer

WORKTREE: D:/projetos/jogo_ludo/.claude/worktrees/onda8-t1
STATUS: concluída (restam só os dados que dependem do usuário)

### Onda implementada: 8 - Loja e manual (Item 17)

### Mudanças feitas (arquivos novos, nenhum existente alterado)
- `docs/loja/ficha.md` - título (26/30), descrição curta (<= 80), completa (<= 4000), categoria, segurança dos dados (nada coletado nem compartilhado), demais declarações e medidas das imagens. Quadro único "Dados a definir".
- `docs/loja/privacidade.md` - sem internet, anúncios ou contas; o que fica no aparelho e como apagar. Quadro único "Dados a definir" (titular, contato, endereço público, vigência).
- `docs/loja/roteiro.md` - envio à Play e teste fechado; exigências anotadas (alvo 36; 12 testadores por 14 dias) com a página oficial para reconferir no dia. Não foram reconferidas agora.
- `docs/manual.md` - gerar, instalar, atualizar, recuperar; chave com `storeFile` usando `/`, senhas só digitadas no `keytool`, sem caminho real.
- `scripts/capturas-loja.mjs` - destaque 1024x500, 4 capturas de telefone (1080x1920) e 4 de tablet (2560x1440). Confere limites de texto, medidas, ausência de canal alfa, proporção máxima 2:1, peso de 8 MB e console. Opções `--saida <pasta>` e `--so-textos`. Sem opção, grava em `docs/loja/imagens/` (nada foi gravado no repositório).

### TDD
Teste temporário com `node --test`, fora do repositório (os arquivos da onda não incluem `tests/`):
`C:/Users/fabio/AppData/Local/Temp/claude/s/977229395877/scratchpad/onda8/capturas-loja.test.mjs`, rodado com `RAIZ=<worktree>`.

VERMELHO (script em stub; falhas por asserção, trecho):
```
not ok 1 - lê os três textos da ficha
  Expected values to be strictly deep-equal:  actual { completa: '', curta: '', titulo: '' }
not ok 2 - aceita textos no limite e reprova acima dele, contando caracteres completos
  + []
  - [ 'titulo: 31 caracteres (máximo 30)', 'curta: 81 caracteres (máximo 80)', 'completa: 4001 caracteres (máximo 4000)' ]
not ok 3 - reprova texto ausente
  + []
  - [ 'titulo: vazio ou ausente' ]
```
(a saída do vermelho foi cortada depois do 3º caso no terminal; os casos 4 a 6 usam as mesmas funções em stub.)

VERDE:
```
ok 1 - lê os três textos da ficha
ok 2 - aceita textos no limite e reprova acima dele, contando caracteres completos
ok 3 - reprova texto ausente
ok 4 - mede o PNG pelo cabeçalho
ok 5 - reprova medida errada, transparência, proporção acima de 2:1 e arquivo grande
ok 6 - a ficha do repositório respeita os limites
# pass 6
# fail 0
```

### Testes executados
- `node --test .../capturas-loja.test.mjs` -> 6 passaram, 0 falharam.
- `node scripts/capturas-loja.mjs --so-textos` -> sem problemas.
- `node scripts/capturas-loja.mjs --saida <temporária>` -> 9 imagens nas medidas certas, sem erros no console (cerca de 22 s). Destaque e amostra das capturas conferidos visualmente.
- `tsc` não rodado: nenhum arquivo de `src/` ou `tests/` mudou (o `.mjs` fica fora do `tsconfig`).

### Como verificar
No worktree: `npm ci` e `node scripts/capturas-loja.mjs --saida <pasta temporária>`.

### E2E
Nenhuma tela criada ou alterada; não se aplica.

### Pendências e desvios
- Pendentes do usuário: titular, contato, endereço público, idade do público (e tipo de conta no roteiro).
- Imagens finais: Onda 9, depois das mudanças visuais. O script usa `.palco[data-pronta="sim"]`, o link "Jogar", o botão "Começar partida", `jogo.html?pular=260|fim`, `#mensagem` com "escolha" (ou botão "Mover peão ...") e um `dialog` visível no fim; se as Ondas 2 a 4 mudarem isso, ajustar aqui.
- O manual e a privacidade descrevem o estado após a integração: assinatura por `LUDO_KEYSTORE_PROPERTIES` e versão (Item 14c), `allowBackup="false"` (Item 15; hoje está `true`), `scripts/verificar-apk.mjs` (Item 16) e `scripts/gerar-icones.mjs` (Item 15). Conferir na Onda 9.
- A ficha não cita pausa, botões numerados por peão nem símbolos no tabuleiro (ainda não existem nesta base); acrescentar na Onda 9, se desejado.
- Desvio: nenhum arquivo fora do escopo; teste do script não versionado.

FALHA-FORA-DO-ESCOPO: nenhuma.

### Dúvidas
- Guardar o teste do script em `tests/loja/`? Exigiria arquivo fora da lista da onda.
- A ficha usa `docs/loja/imagens/` como destino; versionar ou não as imagens fica para a Onda 9.
