# Roteiro de envio à Google Play

## Dados a definir

Este é o único lugar deste documento com dados pendentes.

| Dado | Valor |
|---|---|
| Conta de desenvolvedor (tipo: pessoal ou organização, e titular) | [A DEFINIR] |
| E-mail de contato da loja | [A DEFINIR] |
| Endereço público da política de privacidade | [A DEFINIR] |
| Idade do público-alvo | [A DEFINIR] (recomendação do plano: 13 anos ou mais) |

## 1. Conferir as exigências no dia do envio

As regras da Play mudam. Antes de começar, abrir as páginas oficiais e confirmar o que foi anotado em 29/12/2026:

| Exigência anotada | Onde conferir |
|---|---|
| API alvo 36 | https://developer.android.com/google/play/requirements/target-sdk |
| Conta pessoal nova: teste fechado com pelo menos 12 testadores por 14 dias seguidos antes da produção | https://support.google.com/googleplay/android-developer/answer/14151465 |
| Medidas das imagens da ficha | https://support.google.com/googleplay/android-developer/answer/9866151 |
| Formulário de segurança dos dados | https://support.google.com/googleplay/android-developer/answer/10787469 |

Se algo mudou, anotar a data e o novo valor aqui antes de seguir.

## 2. Antes de enviar

- [ ] Quadro "Dados a definir" preenchido aqui, em `ficha.md` e em `privacidade.md`.
- [ ] Política de privacidade publicada no endereço público, abrindo sem login.
- [ ] Política de privacidade também dentro do app, como a Play exige (a tela entra no acabamento da 1.0, em **Ajustes**).
- [ ] Imagens geradas com a versão final: `node scripts/capturas-loja.mjs`, e olhadas uma a uma.
- [ ] `icone-512.png` presente nesta pasta.
- [ ] AAB assinado e APK aprovado pelo verificador (ver `../manual.md`).
- [ ] `versionCode` maior que o de qualquer envio anterior.
- [ ] Cópias da chave de assinatura conferidas.

## 3. Criar o app no Play Console

1. Criar a conta de desenvolvedor, pagar a taxa e concluir a verificação de identidade.
2. **Criar app:** nome da ficha, português (Brasil), Jogo, Grátis. Um app grátis não pode virar pago depois, e o nome de pacote `br.com.ludo3d` fica preso ao app no primeiro envio.
3. Ativar a assinatura de apps da Play: a Google guarda a chave do app, e a chave local passa a ser a **chave de envio**. O APK instalado direto continua assinado só com a chave local, então uma instalação direta e uma pela loja têm assinaturas diferentes, e trocar de uma para a outra exige desinstalar (apaga os dados). Para evitar isso, é possível enviar a própria chave à Play no cadastro; melhor decidir antes do primeiro envio. A chave ainda pode ser trocada enquanto o app não for para o teste aberto ou a produção; depois disso, não.
4. Preencher a ficha com os textos e as imagens de `ficha.md`.
5. Em **Conteúdo do app**: privacidade, anúncios (não), acesso ao app, classificação de conteúdo, público-alvo, segurança dos dados e demais declarações, conforme `ficha.md`.

## 4. Teste fechado

1. Criar a faixa de teste fechado e enviar o AAB.
2. Cadastrar os e-mails dos testadores numa lista (guardar fora do repositório) e enviar a eles o link de participação.
3. Cada testador aceita o convite, instala pela loja e usa o app. Quem tiver a versão instalada direto precisa desinstalar antes, se a assinatura for diferente.
4. Manter o número mínimo de testadores inscritos pelo período inteiro (ver item 1). Convidar alguns a mais para cobrir desistências.
5. Anotar o que os testadores relatarem e o que foi corrigido: o pedido de acesso à produção pergunta isso.

## 5. Produção

1. Pedir o acesso à produção, quando a conta exigir, e responder às perguntas sobre o teste.
2. Criar a versão de produção com o AAB aprovado no teste.
3. Escolher os países, revisar os avisos e enviar para análise.
4. Depois de publicado, instalar pela loja num aparelho e jogar uma partida.

## Ponto de atenção

O visual de brinquedo pode atrair crianças, e a Play pode aplicar a política Famílias mesmo com público-alvo de 13 anos ou mais. Como não há coleta de dados, anúncios nem compras, o ajuste esperado é pequeno.
