# Diário

## 29/12/2026
- Repositório criado, com o contrato comum em `src/shared/`.
- Em paralelo: piloto 3D (`jogo.html`, `src/engine`, `src/scene`), telas (`index.html`, `src/ui`) e plano (`planos/001-LUDO-3D.md`).
- Node da máquina: 22.2.0. O Vite fica na versão 6, porque as mais novas pedem Node 22.12 ou superior.
- Worktrees: `../jogo_ludo-piloto` (branch `piloto-3d`) e `../jogo_ludo-telas` (branch `telas`), criados à mão. Só o agente do piloto altera `package.json`.
- Próximo passo: juntar os dois branches no `main`, completar os before do plano, passar pela verificação e apresentar ao usuário.
