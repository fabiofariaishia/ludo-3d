import { defineConfig } from 'vitest/config';

// index.html = telas (menu, jogadores, nova partida); jogo.html = partida 3D
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { index: 'index.html', jogo: 'jogo.html' } } },
  test: { include: ['tests/**/*.test.ts'] },
});
