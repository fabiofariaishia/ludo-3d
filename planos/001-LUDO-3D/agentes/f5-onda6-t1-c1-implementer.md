### Onda implementada: 6 — Android nativo (Itens 14c e 15)

Worktree: `D:/projetos/jogo_ludo/.claude/worktrees/onda6-t1`. Nenhum comando git que altere o repositório.

### Mudanças feitas
- `android/app/build.gradle`: assinatura do release lida de `LUDO_KEYSTORE_PROPERTIES` (sem a variável, sai sem assinatura) e `versionName "1.0.0"`, como no Item 14c.
- `android/app/src/main/AndroidManifest.xml`: `android:allowBackup="false"`.
- `res/values/styles.xml`: abertura pelo tema nativo (`windowSplashScreenBackground`, `windowSplashScreenAnimatedIcon`, `postSplashScreenTheme`) e `android:windowBackground` no tema sem barra.
- `res/values/ic_launcher_background.xml`: `#17375E`.
- `res/mipmap-anydpi-v26/ic_launcher.xml` e `ic_launcher_round.xml`: camada `<monochrome>`.
- `res/drawable/ic_launcher_monochrome.xml` (novo): peão e dado, com os pontos vazados.
- `res/mipmap-*/ic_launcher*.png` (15 arquivos) e `res/drawable-xxhdpi/splash_icone.png` (novo): gerados.
- 11 `res/drawable*/splash.png`: removidos.
- `recursos/icone.svg` (novo): desenho do ícone.
- `scripts/gerar-icones.mjs` (novo): `node scripts/gerar-icones.mjs` gera todos os PNG no Chrome instalado.
- `docs/loja/icone-512.png` (novo): 512 px, sem transparência.

### TDD
Não há backend nem teste de unidade para recursos Android. Usei uma conferência temporária, fora do repositório (`verifica-onda6.mjs`, na pasta temporária da sessão), que verifica versão, assinatura, backup, tema, cor, monocromático, ausência de `splash.png` e tamanho e tipo de cada PNG.

VERMELHO (antes das mudanças):
```
FALHOU (21):
- versionName 1.0.0
- assinatura por variável
- backup desligado
- abertura pelo tema
- cor de fundo
- monochrome em ic_launcher
- monochrome em ic_launcher_round
- vetor monocromático
- sobrou drawable/splash.png
- sobrou drawable-land-hdpi/splash.png
- sobrou drawable-land-mdpi/splash.png
- sobrou drawable-land-xhdpi/splash.png
- sobrou drawable-land-xxhdpi/splash.png
- sobrou drawable-land-xxxhdpi/splash.png
- sobrou drawable-port-hdpi/splash.png
- sobrou drawable-port-mdpi/splash.png
- sobrou drawable-port-xhdpi/splash.png
- sobrou drawable-port-xxhdpi/splash.png
- sobrou drawable-port-xxxhdpi/splash.png
- android/app/src/main/res/drawable-xxhdpi/splash_icone.png 864px tipo 6
- docs/loja/icone-512.png 512px tipo 2
```
VERDE (depois):
```
PASSOU
```

### Testes executados
- `npm ci`, `npm run build` (ok), `npx cap sync android` (ok; 1 plugin, `@capacitor/app`). `capacitor.build.gradle` e `capacitor.settings.gradle` ficaram sem diferença.
- Sem chave: `gradlew --no-daemon assembleDebug assembleRelease` → `BUILD SUCCESSFUL in 3m`; gerou `app-debug.apk` e `app-release-unsigned.apk`.
- Com chave descartável (pasta de `mktemp -d`, senha em arquivo de propriedades): mesma chamada → `BUILD SUCCESSFUL in 58s`; `app-release.apk`.
  - `apksigner verify`: `Verifies`, esquema v2 `true`, 1 assinante (`CN=Teste descartavel`).
  - `aapt2`: `versionName='1.0.0'`, `allowBackup=false`, só `VIBRATE` além da permissão interna do AndroidX, `drawable/ic_launcher_monochrome` e `drawable/splash_icone` presentes, nenhum `drawable/splash`.
  - Pasta da chave e APK assinado com ela apagados. A chave definitiva não foi criada.
- Ícones abertos e conferidos: 512 px, 48 px (quadrado, redondo, máscara redonda e squircle), monocromático claro e escuro e abertura dentro do círculo de 192 dp.
- Vitest não rodou: nenhum arquivo de `src/**` mudou.

### Como verificar
- `node scripts/gerar-icones.mjs` e abrir `docs/loja/icone-512.png`.
- Na integração: instalar e olhar o ícone no lançador, o ícone temático (Android 13+) e a abertura. Não usei emulador nem tablet.

### Pendências/desvios do plano
- Desenho melhorado em relação ao SVG do plano (autorizado): tabuleiro inclinado com as quatro cores e moldura azul, peão vermelho maior e dado em 3D no ar. O primeiro rascunho escondia duas cores e foi refeito. Tudo dentro do círculo de raio 33.
- O monocromático passou a ter o dado, além do peão do plano.
- Ícones legados e o de 512 px usam o recorte central de 72 (o que o lançador mostra), para o desenho não ficar pequeno em 48 px. No 512 e nos legados o fundo é o `ic_launcher_background`.
- `BridgeActivity` não chama `installSplashScreen`; ela mesma troca o tema por `AppTheme.NoActionBar`, então `postSplashScreenTheme` é inofensivo e sem efeito. A abertura em funcionamento (Android 12+ e anteriores) fica para a integração.
- Sobras do modelo do Capacitor, sem referência e fora do plano, mantidas: `res/drawable-v24/ic_launcher_foreground.xml` e `res/drawable/ic_launcher_background.xml`.
