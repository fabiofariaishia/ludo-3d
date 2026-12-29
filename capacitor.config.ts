import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'br.com.ludo3d',
  appName: 'Ludo 3D',
  webDir: 'dist',
  backgroundColor: '#17375e',
  // jogo em tela cheia; um deslize da borda traz as barras de volta
  plugins: { SystemBars: { hidden: true, style: 'DARK', insetsHandling: 'css' } },
};

export default config;
