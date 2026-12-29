VEREDITO: **PASSOU**

O que verifiquei:
- **Diff:** só os 8 arquivos previstos na onda, sem mudança fora do plano. Não existe `CLAUDE.md` do projeto no worktree.
- **Item 1:** OK. Versão, scripts e keep-awake 8.0.1 fixo conferem com o plano e com o lock. `npm run build` passou. `npx cap ls android` acha os 2 plugins, e ambos estão nos dois `.gradle` gerados.
- **Item 2:** OK. `git check-ignore` confirma `*.p12`, `*.pfx` e `*.pem`; nenhuma chave está rastreada.
- **Item 3:** OK. `--moldura: #0f6fd1` está definida e ainda sem uso, então nada muda na tela.
- **Item 4:** OK. `aparelho.ts` é idêntico ao plano e ainda não tem chamador.
- **Testes:** `tests/plataforma` 7/7 e `tsc` sem erros.
- **TDD:** o relatório traz o vermelho por asserção (3 falhas) e o verde. O verde eu reproduzi; o vermelho, não.
- **Critérios do usuário:** OK. Textos em português com acentos, nenhum segredo no diff e nada carregado da internet.
- **Não executei:** `npm ci` real (só `--dry-run`, sem erro), `cap sync` (usei `cap ls`, que só lê) nem Gradle. A compilação Android com o plugin novo segue sem comprovação até as Ondas 6/9.

**`npm audit`:** os 3 pacotes são `vitest` e `tinypool` (críticas) e `@vitest/mocker` (moderada).
- **Alcance:** só desenvolvimento; `npm audit --omit=dev` dá 0, nada entra no app.
- **Correção mais simples:** `vitest` 4.1.12, fora das faixas vulneráveis, sem `tinypool` e compatível com o Vite 6 e o Node 22.2.0 daqui. Muda a versão principal (3 → 4), então pede rodar a suíte depois; não testei.
- **Evitar:** `npm audit fix --force`, que instala o 5.1.2 e exige Node 22.12 ou mais novo.

### Correções necessárias (bloqueiam)
Nenhuma.

### Acabamento (não bloqueia)
- `package.json:12-13`: `e2e` e `apk:verificar` falham até a Onda 7 criar os arquivos (previsto no plano).

FALHA-FORA-DO-ESCOPO: nenhuma

### Conhecimento durável candidato
- O sinal de tela acesa fica na janela do Android e sobrevive à troca de página: quem liga precisa desligar — evidência `D:/projetos/jogo_ludo/.claude/worktrees/onda1-t1/src/plataforma/aparelho.ts:22` (comentário do código; não testado em aparelho).
- O Node desta máquina (22.2.0) não atende ao Vitest 5 (`^22.12.0`); o limite atual é a linha 4.x — evidência: `npm view vitest@5.1.2 engines` e `node -v`.
