# Diário

## 29/12/2026
- Repositório criado, com o contrato comum em `src/shared/`.
- Em paralelo: piloto 3D (`jogo.html`, `src/engine`, `src/scene`), telas (`index.html`, `src/ui`) e plano (`planos/001-LUDO-3D.md`).
- Node da máquina: 22.2.0. O Vite fica na versão 6, porque as mais novas pedem Node 22.12 ou superior.
- Worktrees: `../jogo_ludo-piloto` (branch `piloto-3d`) e `../jogo_ludo-telas` (branch `telas`), criados à mão. Só o agente do piloto altera `package.json`.
- Próximo passo: juntar os dois branches no `main`, completar os before do plano, passar pela verificação e apresentar ao usuário.
- Planner terminou: rascunho em `planos/001-LUDO-3D.md` (11 ondas; da 2 à 9 em paralelo). Os before dependem da junção.
- Capacitor fixado na linha 8 (8.7.2), porque o CLI 9 exige Node 24. `keystore.properties` já está no `.gitignore`.
- Decisões abertas para o usuário: cópia da chave de assinatura, público-alvo e dados da página de privacidade.
- Telas prontas e juntadas no `main` (23 testes). Em ajuste: corte do tabuleiro no início, acentos em texto pequeno e posição das estrelas. Imagens em `docs/telas/`.
- Posição das cores com a câmera padrão: vermelho em cima à esquerda, verde em cima à direita, amarelo embaixo à direita, azul embaixo à esquerda.
- Partida 3D jogável juntada no `main` (75 testes, build ok). Falta do piloto: APK, instalação e medição no Redmi Pad 2, já conectado e autorizado.
- Telas vistas no Chrome do Redmi Pad 2 em pé: nítidas e inteiras. Ajuste pendente: "Começar partida" cobre parte da última regra.
- Planner completando os before do plano; depois, verificação pelo checker.
- Regra do usuário: comandos lentos divididos em partes simultâneas, sem cortar verificações; scripts de medição em cerca de 1 minuto quando der resultado confiável.
- Pedido do usuário: sons e animações do tabuleiro 3D logo após os testes do piloto, sem esperar o resto do plano. Sons em construção em `../jogo_ludo-efeitos` (branch `efeitos`, só `src/efeitos` e `tests/efeitos`); a ligação na partida e as animações extras vêm depois dos testes no tablet.
- Em ajuste em `../jogo_ludo-telas`: nome digitável para convidados e espaço para o botão "Começar partida".
- Sons prontos e juntados (`src/efeitos`); falta ligar na partida e o usuário ouvir. Demonstração em `/src/efeitos/demo.html`.
- Plano 001 completo com before real; em verificação pelo checker.
- APK de depuração gerado e instalado no Redmi Pad 2; medição em andamento. Onda 0 (sons e animações ligados) em `../jogo_ludo-efeitos`.
- Onda 0 inclui também salvar e retomar a partida (pedido do usuário). Auditoria das regras em `../jogo_ludo-regras` (branch `regras`): oráculo independente contra o motor.
- Cuidado: `npm ci` falha com EPERM se o Vite estiver aberto na mesma pasta; parar o servidor antes.
- Zoom por pinça e "Vista padrão" incluídos na Onda 0 (`../jogo_ludo-efeitos`), a pedido do usuário.
- Nome digitado direto no cartão das pessoas juntado no `main` (125 testes). Em ajuste em `../jogo_ludo-telas`: lembrar a última montagem da partida.
- Checker devolveu o plano com 13 correções de coerência. Ordem: juntar Onda 0, última montagem, piloto e auditoria das regras; depois o planner aplica as correções e o checker reconfere só elas.
- Tela cheia: o piloto escondeu as barras do sistema na partida. Adotado, por ser um jogo; mostrar ao usuário no tablet para confirmar.
- Última montagem da partida lembrada (`ludo3d.montagem`), juntada no `main`.
- Simulação de partidas dividida por modo e combinação (mesmas 480 partidas): antes, um teste só chegava perto do limite de 5 s e falhou com a máquina ocupada.
