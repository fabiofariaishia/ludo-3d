# Manual: gerar, instalar, atualizar e recuperar

Comandos a partir da raiz do repositório, salvo indicação. O repositório é público: **chave, senhas, caminho real da chave e número de série de aparelho nunca entram nele.** Os exemplos usam `<...>` no lugar dos valores reais.

## 1. Gerar

### O que a máquina precisa

- Node 22.2 ou mais novo da linha 22.
- JDK 21.
- Android SDK com a plataforma API 36 e as build-tools 35.0.0.
- Para instalar pelo computador, as platform-tools do SDK (trazem o `adb`), na pasta `platform-tools`, de preferência no `PATH`.
- Caminho do SDK na variável `ANDROID_HOME` ou em `android/local.properties` (`sdk.dir=...`, arquivo não versionado).

### Versão de depuração

```
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

No PowerShell ou no Prompt de Comando, o último comando é `.\gradlew.bat assembleDebug`. Saída em `android/app/build/outputs/apk/debug/app-debug.apk`.

### Versão final, assinada

**Criar a chave (uma única vez na vida do app).** Numa pasta particular, fora do repositório:

```
keytool -genkeypair -v -keystore <pasta-particular>/ludo3d.jks -alias <apelido> -keyalg RSA -keysize 4096 -validity 10000
```

As senhas são **digitadas quando o `keytool` perguntar**. Nunca usar `-storepass` ou `-keypass` na linha de comando, porque ficam no histórico do terminal. No formato padrão do JDK 21 (PKCS12), a senha da chave é a mesma do arquivo.

Depois da senha, o `keytool` faz **6 perguntas** (nome, unidade, empresa, cidade, estado e código do país). As respostas ficam **públicas no certificado**, dentro de todo APK: não informar dado pessoal.

1. Na primeira (nome e sobrenome), responder `Ludo 3D`.
2. Nas outras cinco, só apertar Enter.
3. Na confirmação, cujo padrão é `[não]`, escrever `sim` por extenso (`yes`, se o `keytool` estiver em inglês). Só apertar Enter faz as perguntas recomeçarem.

**Criar o arquivo de propriedades**, também fora do repositório, num editor de texto:

```properties
storeFile=<caminho completo>/ludo3d.jks
storePassword=<senha>
keyAlias=<apelido>
keyPassword=<mesma senha>
```

- `storeFile` usa `/`, mesmo no Windows: em `.properties`, `\` é caractere de escape.
- Pelo mesmo motivo, evitar `\` na senha.
- Evitar acentos na senha **e no caminho do `storeFile`**: o arquivo é lido como ISO-8859-1, e um caminho com acento salvo em UTF-8 não é encontrado.

**Gerar**, apontando para o arquivo pela variável de ambiente, válida só naquele terminal:

```
# Git Bash
export LUDO_KEYSTORE_PROPERTIES="<caminho completo do arquivo de propriedades>"
# PowerShell
$env:LUDO_KEYSTORE_PROPERTIES = "<caminho completo do arquivo de propriedades>"
```

```
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleRelease bundleRelease
```

| Saída | Uso |
|---|---|
| `android/app/build/outputs/apk/release/app-release.apk` | instalar direto no aparelho |
| `android/app/build/outputs/bundle/release/app-release.aab` | enviar à Play |

Sem a variável, o release sai **sem assinatura** (`app-release-unsigned.apk`) e não instala.

**Conferir antes de distribuir** (precisa de `ANDROID_HOME`):

```
node scripts/verificar-apk.mjs android/app/build/outputs/apk/release/app-release.apk --assinado
```

### Número da versão

Em `android/app/build.gradle`: `versionName` é o que aparece para a pessoa; `versionCode` é um inteiro que **aumenta a cada versão distribuída**. Ajustar também `version` no `package.json`.

## 2. Instalar

Instalar não usa internet.

**Pelo computador:** ativar no aparelho as opções do desenvolvedor e a depuração USB, conectar o cabo, aceitar o aviso na tela e rodar:

```
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Com mais de um aparelho conectado, usar `adb devices` e `adb -s <aparelho> install -r ...`.

**Sem computador:** copiar o APK para o aparelho, abrir pelo gerenciador de arquivos e permitir "instalar apps desconhecidos" para esse gerenciador. Depois de instalar, a permissão pode ser desligada.

## 3. Atualizar

Instalar a versão nova **por cima** (os mesmos passos acima). Jogadores, ajustes e partida salva continuam. Para isso:

- mesma chave de assinatura;
- `versionCode` igual ou maior que o instalado.

| Mensagem do `adb` | Causa | O que fazer |
|---|---|---|
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Assinatura diferente (ex.: depuração para final) | Desinstalar e instalar de novo. **Apaga jogadores, ajustes e partida salva**: avisar quem usa o aparelho antes |
| `INSTALL_FAILED_VERSION_DOWNGRADE` | `versionCode` menor que o instalado | Gerar com um `versionCode` maior |

A troca da versão de depuração pela final acontece uma única vez.

## 4. Recuperar

### Cópias da chave

Sem a chave não se atualiza o app instalado. Manter **duas cópias** do `.jks` e do arquivo de propriedades: a pasta particular e uma pasta privada em outro lugar (nuvem pessoal ou outro disco). Guardar as senhas num gerenciador de senhas.

Depois de copiar, e antes de instalar a primeira versão final, conferir que a cópia abre e é a mesma chave:

```
keytool -list -v -keystore <cópia>/ludo3d.jks
```

A senha é digitada quando pedida. A impressão digital SHA-256 deve ser igual à do original.

### Computador novo ou formatado

1. Instalar o que está em "O que a máquina precisa" e clonar o repositório.
2. Trazer da cópia o `.jks` e o arquivo de propriedades para uma pasta particular, fora do repositório.
3. Ajustar o `storeFile` para o novo caminho.
4. Gerar a versão final e conferir o certificado do APK com `apksigner verify --print-certs <apk>` (nas build-tools): o SHA-256 deve ser o de sempre.

### Chave perdida ou senha esquecida

- **APK instalado direto:** não há como recuperar. Criar uma chave nova, desinstalar o app de cada aparelho e instalar de novo, perdendo os dados salvos.
- **Pela Play, com assinatura de apps da Play:** pedir a troca da chave de envio no Play Console. As instalações feitas pela loja continuam atualizando.

### Chave vazada

Parar de distribuir com ela. Na Play, pedir a troca da chave de envio. Na instalação direta, criar outra chave e reinstalar.

### App com problema no aparelho

1. Fechar pela lista de apps recentes e abrir de novo. Uma partida salva que não passe na conferência é apagada sozinha.
2. Se continuar, em **Configurações > Apps > Ludo 3D > Armazenamento > Limpar dados** (apaga jogadores, ajustes e partida).
3. Se continuar, desinstalar e instalar a versão atual.

Os dados do jogo não entram na cópia de segurança do Android no Google Drive: depois de limpar ou desinstalar, não voltam. Na troca de aparelho, a transferência direta do Android (cabo ou Wi-Fi) pode copiá-los, mas isso não é garantido.
