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
