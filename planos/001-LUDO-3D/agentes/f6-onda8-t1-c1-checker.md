VEREDITO: CORRIGIR (três ajustes de texto; o script e os testes estão bons)

**O que verifiquei**
- Diff: 6 arquivos novos, todos no escopo. Vermelho por asserção (6 falhas) consta só no relatório. Verde refeito por mim: `npx vitest run tests/loja` 7/7, `tsc` 0.
- Limites e imagens: `--so-textos` sem problemas. Rodei a geração em pasta temporária: 9 imagens nas medidas, sem erro no console; olhei 3 delas.
- Ficha x código: modos, regras, níveis, 4 jogadores, 11 faixas, volumes, câmera e retomada conferem. Músicas CC0, com créditos em Ajustes.
- Sem internet: só `VIBRATE` no manifesto, nenhuma chamada externa em `src`. O APK não foi gerado.
- Segredos e dados pessoais: nenhum. Lacunas marcadas com `[A DEFINIR]`.
- Google Play: alvo 36, 12 testadores por 14 dias e medidas das imagens conferem nas páginas oficiais.

### Correções necessárias (bloqueiam)
1. **`docs/loja/privacidade.md:36`, afirmação falsa (alta).** Diz que os dados "não passam para outro aparelho". Com alvo 31 ou maior, `allowBackup="false"` (Item 15) corta o Google Drive, mas em aparelhos de alguns fabricantes [não corta a transferência direta](https://developer.android.com/about/versions/12/behavior-changes-12). Correção: tirar a promessa e avisar que a troca de aparelho pode copiar os dados. Para mantê-la, a Onda 6 teria de incluir `dataExtractionRules` excluindo tudo em `<device-transfer>`, o que o plano não prevê. Ajustar também `docs/manual.md:146`.
2. **`docs/manual.md:34`, criação da chave incompleta (média).** Testei no JDK 21 da máquina: após a senha, o `keytool` faz 6 perguntas (nome, empresa, cidade...) e pede confirmação com padrão `[não]`. Só com Enter, as perguntas recomeçam sem fim. As respostas ficam no certificado, visível em todo APK, e o manual não avisa. Correção: orientar `Ludo 3D` no nome, Enter no resto e `sim` no final (testado, funciona), sem dado pessoal.
3. **`docs/loja/roteiro.md:30`, exigência ausente (média).** A Play exige a política [também dentro do app](https://support.google.com/googleplay/android-developer/answer/10144311) (link ou texto), mesmo sem coleta. `src` não tem isso, nem o plano. Correção nesta onda: item na lista "Antes de enviar". O orquestrador decide em que onda entra a tela.

### Acabamento (não bloqueia)
- `roteiro.md:41`: "não dá para mudar depois" é impreciso; a [chave pode ser trocada](https://support.google.com/googleplay/android-developer/answer/9842756) até o teste aberto ou a produção. Decidir antes segue seguro.
- `manual.md:46`: o aviso sobre acentos vale também para o caminho em `storeFile`.
- `manual.md:89`: `adb` (platform-tools) não está na lista do que a máquina precisa.
- `destaque.png`: emenda visível entre o fundo e o recorte do tabuleiro; rever na Onda 9.

FALHA-FORA-DO-ESCOPO: nenhuma

### Conhecimento durável candidato
- `allowBackup="false"` não impede a transferência direta entre aparelhos no Android 12 ou mais novo; para isso é preciso `dataExtractionRules` — evidência `D:/projetos/jogo_ludo/planos/001-LUDO-3D.md:1177`
- A Play exige a política de privacidade no Console e dentro do app, mesmo sem coleta de dados — evidência `D:/projetos/jogo_ludo/.claude/worktrees/onda8-t1/docs/loja/roteiro.md:30`
- Os dados digitados no `keytool` ficam públicos no certificado do APK, e a confirmação exige `sim` por extenso (o padrão é "não") — evidência `D:/projetos/jogo_ludo/.claude/worktrees/onda8-t1/docs/manual.md:34`
