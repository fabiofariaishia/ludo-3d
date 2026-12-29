# Ficha da loja (Google Play)

Textos para colar no Play Console. Os três primeiros são conferidos por `node scripts/capturas-loja.mjs --so-textos` (limites de 30, 80 e 4.000 caracteres): manter os títulos das seções e os blocos `text`.

## Dados a definir

Este é o único lugar deste documento com dados pendentes. Nada vai para a loja enquanto houver `[A DEFINIR]`.

| Campo no Play Console | Valor |
|---|---|
| Nome do desenvolvedor (titular) | [A DEFINIR] |
| E-mail de contato exibido na loja | [A DEFINIR] |
| Endereço público da política de privacidade | [A DEFINIR] |
| Idade do público-alvo | [A DEFINIR] (recomendação do plano: 13 anos ou mais) |

## Título

```text
Ludo 3D: tabuleiro offline
```

## Descrição curta

```text
Ludo em 3D para 2 a 4: pessoas ou robôs, sem internet e sem anúncios.
```

## Descrição completa

```text
O Ludo de sempre, em 3D, com peças de brinquedo coloridas. Jogue com a família no mesmo telefone ou tablet, ou sozinho contra o computador.

QUEM JOGA
• De 2 a 4 participantes, em qualquer combinação de pessoas e robôs (pelo menos 1 pessoa)
• Todos no mesmo aparelho, passando a vez
• Robôs em três níveis: fácil, médio e difícil
• Digite o nome na hora ou cadastre até 4 jogadores, com avatar e cor preferida

DOIS MODOS
• Clássico: os 4 peões começam na base, só o 6 tira, e vence quem levar os 4 ao centro
• Rápido: cada um começa com 2 peões na saída, capturar ou chegar dá nova jogada, e vence quem levar 2 ao centro

REGRAS DO SEU JEITO
• Sair também com 1
• Bloqueio com dois peões juntos
• Bônus por capturar ou chegar ao centro
• Quem começa é sorteado, e a tela "Como jogar" explica tudo

NO TABULEIRO
• Tabuleiro, peões e dado em 3D, com animações e comemoração no fim
• Gire a câmera com um dedo e aproxime com dois
• Em pé ou deitado
• A partida fica salva: feche e continue depois

SOM E CONFORTO
• Música calma à sua escolha entre 11 faixas, com opção de variar ou jogar sem música
• Volumes separados para efeitos e música
• Vibração, velocidade da animação e opção de reduzir movimento

SIMPLES E TRANQUILO
• Funciona sem internet
• Sem anúncios, sem compras e sem cadastro de conta
• Nenhum dado é coletado: o app não envia nomes, ajustes nem partida a lugar nenhum
```

## Categoria e detalhes

| Campo | Resposta |
|---|---|
| Tipo | Jogo |
| Categoria | Tabuleiro |
| Preço | Grátis |
| Idioma padrão | Português (Brasil) |
| Contém anúncios | Não |
| Compras no app | Não |

## Segurança dos dados

| Pergunta | Resposta |
|---|---|
| O app coleta ou compartilha algum dos tipos de dados do usuário listados? | **Não** |
| Dados coletados | Nenhum |
| Dados compartilhados com terceiros | Nenhum |

Motivo: o app não pede permissão de internet e não usa anúncios, telemetria nem contas. O que o jogador digita fica no armazenamento interno do app (ver `privacidade.md`). Refazer esta resposta se algum dia entrar internet, anúncio ou biblioteca de terceiros que envie dados.

## Outras declarações do Play Console

| Declaração | Resposta |
|---|---|
| Acesso ao app | Todo o app funciona sem login nem restrição |
| Classificação de conteúdo (questionário) | Jogo de tabuleiro, sem violência, sexo, drogas, linguagem imprópria, apostas, compras, conversa entre usuários ou envio de localização. O dado só move os peões; nada é apostado. A classificação é a que o questionário devolver (esperada: livre) |
| App de notícias, saúde, finanças ou governo | Não |

## Imagens

Geradas por `node scripts/capturas-loja.mjs`, em `docs/loja/imagens/`:

| Imagem | Medida |
|---|---|
| Destaque (`destaque.png`) | 1024 x 500 |
| Telefone (`telefone-1.png` a `telefone-4.png`) | 1080 x 1920 |
| Tablet (`tablet-1.png` a `tablet-4.png`) | 2560 x 1440 |
| Ícone (`icone-512.png`, nesta pasta) | 512 x 512, gerado por `scripts/gerar-icones.mjs` |
