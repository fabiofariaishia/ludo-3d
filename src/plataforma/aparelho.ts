/** Tela acesa e segundo plano: no app, pelos plugins; no navegador, pela própria página. */
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { KeepAwake } from '@capacitor-community/keep-awake';

/** Uma única fonte por ambiente. Informa também o estado atual, logo ao ligar. */
export function ouvirAtividade(
  tratar: (ativo: boolean) => void,
  nativo = Capacitor.isNativePlatform(),
  app: Pick<typeof App, 'addListener' | 'getState'> = App,
  doc: Pick<Document, 'hidden' | 'addEventListener'> = document,
): void {
  if (nativo) {
    void app.addListener('appStateChange', ({ isActive }) => tratar(isActive));
    void app.getState().then(({ isActive }) => tratar(isActive));
    return;
  }
  doc.addEventListener('visibilitychange', () => tratar(!doc.hidden));
  tratar(!doc.hidden);
}

/** O sinal fica na janela do Android e sobrevive à troca de página: quem liga precisa desligar. */
export function manterTelaAcesa(acesa: boolean): void {
  if (!Capacitor.isNativePlatform()) return;
  void (acesa ? KeepAwake.keepAwake() : KeepAwake.allowSleep()).catch(() => {});
}
