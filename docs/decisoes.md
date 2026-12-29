# Decisões

Registradas em 29/12/2026, na conversa inicial.

- **Tecnologia:** Three.js + TypeScript + Vite, empacotado com Capacitor.
- **Visual:** brinquedo moderno (plástico brilhante, cores vivas, cantos arredondados).
- **Partida:** todos no mesmo aparelho, sem internet. O motor de regras não conhece tela nem 3D, para poder rodar num servidor quando houver modo online.
- **Participantes:** de 2 a 4, em qualquer combinação de humanos e máquinas, com pelo menos 1 humano. Até 4 jogadores cadastrados.
- **Orientação:** em pé e deitado, com layout adaptável.
- **Destino:** APK instalado direto agora; Google Play depois.
- **Aparelho inicial de teste:** tablet Redmi Pad 2 (25040RP0AG).

## Regras

- **Clássico:** peões começam na base e só o 6 tira. O 6 repete a jogada; o terceiro 6 seguido perde a vez sem mover. Captura devolve à base. Estrelas e casas de saída são seguras. A chegada ao centro é exata. Vence quem levar os 4 peões.
- **Rápido:** igual, mas cada um começa com 2 peões já na casa de saída, e capturar ou chegar ao centro dá nova jogada. **Vence quem levar 2 peões ao centro** (decisão do usuário em 29/12/2026, com base em simulação).
- **Opções liga/desliga:** sair também com 1, bloqueio (dois peões da mesma cor) e bônus.
- **Fora desta versão:** relâmpago, por tempo e dois dados.

## Tabuleiro

- Grade 15 x 15, pista de 52 casas, saídas em 0, 13, 26 e 39; estrelas 8 casas depois de cada saída.
- Progresso do peão: -1 = base; 0 a 50 = pista; 51 a 55 = reta final; 56 = centro.

## Convidados

- O nome do convidado pode ser digitado em Nova partida, sem cadastro (até 14 caracteres). Vazio continua "Convidado". Pedido do usuário em 29/12/2026.
- O nome digitado direto é o caminho principal para as pessoas. O cadastro de jogadores fica como está e será revisto depois (usuário, 29/12/2026).

## Vista do tabuleiro

- Zoom por pinça e volta à vista padrão (botão e toque duplo), para escolher peões encostados ou na mesma casa. Pedido do usuário em 29/12/2026.

## Detalhes de regra (auditoria de 29/12/2026)

Aprovados pelo usuário em 29/12/2026.

- **Bloqueio:** vale só contra adversários, inclusive em casa segura e na saída. O dono passa pelo próprio par e pode juntar 3 ou 4 peões.
- **6 com captura ou chegada (bônus):** um único lançamento extra, e a contagem de 6 continua.
- **Quem começa:** sorteado a cada partida (decisão do usuário em 29/12/2026).
- **Dois jogadores em cores vizinhas:** quem está 13 casas atrás vence cerca de 55%. A tela sugere cantos opostos.
- **Uma só jogada possível:** o peão anda sozinho.

## Som e música

Pedido do usuário em 29/12/2026:

- Música de fundo relaxante, escolhida pelo jogador no início do jogo.
- No tabuleiro, um botão simples para os efeitos e outro para a música, cada um ligando e desligando o seu.
- Dois volumes independentes, efeitos e música, fáceis de ajustar.
- Só faixas com licença que permita uso comercial e redistribuição, porque ficam no app e no repositório público.
- **Faixas escolhidas pelo usuário (29/12/2026), todas CC0:** A Small Fire Will Do, Etirwer, Relax Background 1, Snow Theme (versão normal), Cute Tune, Happy Polka, Childhood Friends, Peaceful Days, Sand Castles, Summer Memories e Innocence. Recusadas: Calm Track, Ambient Relaxing Loop, Snow Theme lenta e A Place I Call Home.

Como ficou (29/12/2026):

- 11 faixas CC0 escolhidas pelo usuário, em `public/musicas` (cerca de 10,7 MB); lista em `src/musica/faixas.ts`, créditos em `public/musicas/CREDITOS.md`.
- Além das faixas: "Sem música" e "Variar" (todas em ordem embaralhada, com mistura de 3 s).
- Padrões: efeitos 80% (o mesmo volume de antes), música 40%. Curva quadrática.
- "Jogar de novo" recarrega a página: a faixa e o ponto passam pelo `sessionStorage`.
