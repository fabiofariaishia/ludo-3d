VEREDITO: PASSOU

**O que verifiquei**
- Item 1, `docs/loja/privacidade.md:36-38` e fim de `docs/manual.md`: a promessa falsa saiu. O texto diz que a transferência direta pode copiar os dados, como informa o Android. A parte sobre o Google Drive só é verdade com `allowBackup="false"` (Onda 6).
- Item 2, `docs/manual.md`: as 6 perguntas, `Ludo 3D`, Enter e `sim` batem com o que testei no `keytool` do JDK 21. Avisa que as respostas ficam públicas.
- Item 3, `docs/loja/roteiro.md`: exigência na lista "Antes de enviar"; a tela está registrada em `estado/acabamento.md:14`.
- `docs/loja/ficha.md`: "o app não envia nomes, ajustes nem partida a lugar nenhum" é verdade no código.
- `destaque.png`: gerei de novo, 1024x500, sem emenda. Script sem erros nas 9 imagens; `tests/loja` 7/7.

### Correções necessárias (bloqueiam)
Nenhuma.
### Acabamento (não bloqueia)
No `destaque.png`, o "L" fica a cerca de 8 px da borda esquerda; convém dar folga na Onda 9.
FALHA-FORA-DO-ESCOPO: nenhuma

### Conhecimento durável candidato
- Nada além dos três itens do ciclo 1.
