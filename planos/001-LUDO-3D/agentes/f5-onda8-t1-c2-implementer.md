# Onda 8 (Loja e manual) - tentativa 1, ciclo 2 - implementer

WORKTREE: D:/projetos/jogo_ludo/.claude/worktrees/onda8-t1
STATUS: concluída; restam só os dados que dependem do usuário (titular, contato, endereço público, idade do público, tipo de conta)

### Onda implementada: 8 - Loja e manual (Item 17), correções do Verificador

### Mudanças feitas no ciclo 2
1. `docs/loja/privacidade.md`: saiu a promessa de que os dados não passam para outro aparelho. Texto novo, em linguagem simples: o app não envia nada e não entra na cópia do Google Drive, mas a transferência direta do Android (cabo ou Wi-Fi) pode copiar os dados. A transferência não é bloqueada (decisão do orquestrador).
   `docs/manual.md` (fim da seção 4): mesma correção.
2. `docs/manual.md` (criação da chave): as 6 perguntas do `keytool` ficam públicas no certificado; `Ludo 3D` no nome, Enter no resto, `sim` por extenso na confirmação (padrão `[não]`), sem dado pessoal.
3. `docs/loja/roteiro.md` ("Antes de enviar"): política também dentro do app; a tela entra no acabamento da 1.0, em Ajustes.

Acabamento:
- `docs/loja/roteiro.md` (seção 3): a chave ainda pode ser trocada enquanto o app não for para teste aberto ou produção.
- `docs/manual.md`: evitar acentos também no caminho do `storeFile`; platform-tools (`adb`) na lista do que a máquina precisa.
- `scripts/capturas-loja.mjs`: a emenda do `destaque.png` sumiu. O tabuleiro agora é fotografado sem o fundo e sem o HUD (`omitBackground`, o canvas já é transparente) e colocado sobre o único fundo da arte; a máscara de borda foi retirada e o tabuleiro ganhou folga à direita.
- Fora da lista, por coerência com o item 1: `docs/loja/ficha.md` dizia "ficam só no seu aparelho"; passou a dizer que o app não envia nomes, ajustes nem partida a lugar nenhum.

Arquivos da onda (todos novos): `docs/loja/ficha.md`, `docs/loja/privacidade.md`, `docs/loja/roteiro.md`, `docs/manual.md`, `scripts/capturas-loja.mjs`, `tests/loja/capturas-loja.test.ts`.

As afirmações sobre as perguntas do `keytool`, a política dentro do app e a troca da chave seguem o apontado pelo Verificador e pelo orquestrador; não foram reconferidas nas páginas oficiais nem rodando o `keytool`.

### TDD
Nenhuma regra conferida pelo script mudou (só textos e a composição visual do destaque), então não há vermelho novo. O vermelho e o verde do teste estão no relatório do ciclo 1 (`f5-onda8-t1-c1-implementer.md`).

VERDE deste ciclo:
```
✓ tests/loja/capturas-loja.test.ts (7 tests)
Test Files  1 passed (1)
     Tests  7 passed (7)
```

### Testes executados
- `npx vitest run tests/loja --maxWorkers=2` -> 7 passaram, 0 falharam.
- `node scripts/capturas-loja.mjs --so-textos` -> "Ficha e imagens conferidas, sem problemas."
- `node scripts/capturas-loja.mjs --saida <temporária>` -> 9 imagens nas medidas, sem erros no console; `destaque.png` olhado, sem emenda.
- `tsc` não rodado neste ciclo (pedido: só `tests/loja` e `--so-textos`; nenhum `.ts` mudou desde o `tsc` limpo do ciclo 1).

### Como verificar
No worktree: `node scripts/capturas-loja.mjs --saida <pasta temporária>` e abrir `destaque.png`.
Imagem conferida: `C:/Users/fabio/AppData/Local/Temp/claude/s/977229395877/scratchpad/onda8/imagens-c2/destaque.png`.

### Pendências e desvios
- Onda 9: gerar as imagens finais e conferir os seletores do script; conferir `allowBackup="false"` (hoje `true`), assinatura, `verificar-apk.mjs` e `gerar-icones.mjs`, que o manual e a privacidade já descrevem.
- A tela de política de privacidade em Ajustes não existe ainda e está fora desta onda; precisa de dono no acabamento da 1.0.

FALHA-FORA-DO-ESCOPO: nenhuma.
