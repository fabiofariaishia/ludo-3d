**VEREDITO: CORRIGIR** (um item)

**O que verifiquei** (37 arquivos, todos dentro dos Itens 14c e 15)
- Release sem chave: rodei `assembleRelease` → `BUILD SUCCESSFUL in 1m 16s`, com `app-release-unsigned.apk`, versão 1.0.0 e `apksigner` "DOES NOT VERIFY". A 1ª chamada falhou por faltar `ANDROID_HOME` no meu terminal; por isso foram duas.
- Release com chave: não repeti. O código é igual ao do plano; a prova de assinatura v2 é a do relatório do executor.
- Segredos: nenhuma chave ou senha no diff; nenhum `.jks`, `.keystore`, `.p12` ou arquivo de propriedades da chave na pasta.
- PNGs: os 17 têm o tamanho do plano; o de 512 px não tem transparência e os demais têm.
- Ícone: nada é cortado nas máscaras redonda e arredondada; legível em 48 px; o monocromático fica em raio 30,8.
- Abertura: por leitura, sem tela branca ou preta. O `BridgeActivity` troca o tema antes do `setContentView`; janela, abertura e WebView usam `#17375E`. O desvio do `postSplashScreenTheme` é inofensivo. Falta ver em aparelho.
- TDD: vermelho com 21 falhas e verde registrados no relatório; é uma conferência temporária, aceitável para recursos sem lógica.

### Correções necessárias (bloqueiam)
1. **`android/app/src/main/AndroidManifest.xml:5`: falta `android:dataExtractionRules` (privacidade, média).** O APK gerado só tem `allowBackup=false`, e o alvo é 36. No Android 12+, em aparelhos de alguns fabricantes, isso corta o Google Drive, mas não a transferência direta entre aparelhos.
   - **Cenário:** ao trocar de tablet, os nomes dos jogadores e a partida salva podem ir junto. Isso contraria `docs/loja/privacidade.md:36` (Onda 8): "não passam para outro aparelho". O verificador da Onda 8 apontou o mesmo.
   - **Correção:** criar `res/xml/data_extraction_rules.xml` com `<cloud-backup>` e `<device-transfer>`, cada um com `<exclude path="."/>` para `root`, `file`, `database`, `sharedpref` e `external`. Referenciar no `<application>` e conferir com `aapt2` no APK. O plano não previa isso; vale incluir no Item 15.

### Acabamento (não bloqueia)
- `recursos/icone.svg:10`: os cantos de baixo do tabuleiro chegam a raio 34,6, e não 33 como dizem o comentário e o relatório. A máscara redonda corta em 36.
- `res/drawable-v24/ic_launcher_foreground.xml` e `res/drawable/ic_launcher_background.xml`: sobras do modelo, sem uso.

FALHA-FORA-DO-ESCOPO: nenhuma

### Conhecimento durável candidato
- `allowBackup="false"` não garante o bloqueio da transferência direta entre aparelhos no Android 12+; é preciso `dataExtractionRules` — evidência `D:/projetos/jogo_ludo/.claude/worktrees/onda6-t1/android/app/src/main/AndroidManifest.xml:5`. A regra vem do meu conhecimento da documentação do Android, que não consegui consultar agora.
- O `BridgeActivity` do Capacitor não chama `installSplashScreen`; ele aplica `AppTheme.NoActionBar` direto. Por isso, a cor entre a abertura e o jogo vem do `windowBackground` desse tema e do `backgroundColor` do Capacitor — evidência `D:/projetos/jogo_ludo/.claude/worktrees/onda6-t1/node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeActivity.java` (`onCreate`) e `D:/projetos/jogo_ludo/.claude/worktrees/onda6-t1/android/app/src/main/res/values/styles.xml:16`.
- O Gradle no worktree precisa de `ANDROID_HOME`, porque `local.properties` não é versionado — evidência: erro "SDK location not found" na minha 1ª chamada.

---
Decisão do orquestrador: a única correção (dataExtractionRules) foi dispensada. A transferência direta entre aparelhos continua permitida, por ser útil a quem troca de aparelho, e a política de privacidade passa a dizer isso (Onda 8, ciclo 2). Onda aceita.
