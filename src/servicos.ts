/** Instâncias reais usadas pelo app (os testes passam as suas). */
import { banco } from './nucleo/banco/banco';
import { baixar, enviar, renovarAcesso, revogar } from './nucleo/sincronizacao/dropbox';
import { criarMotor, type PortaDropbox } from './nucleo/sincronizacao/motor';

/** Chave pública do app no Dropbox (veja o README). Vazia = sincronização não configurada. */
export const APP_KEY: string = import.meta.env.VITE_DROPBOX_APP_KEY ?? '';

const portaReal: PortaDropbox = {
  baixar: (token) => baixar(token),
  enviar: (token, texto, rev) => enviar(token, texto, rev),
  renovarAcesso: (appKey, cred) => renovarAcesso(appKey, cred),
  revogar: (token) => revogar(token),
};

/** O app de verdade, publicado. */
export const ENDERECO_DO_APP = 'https://thalitayna-crypto.github.io/meu-caderno/';
/** Cópia de teste rodando no computador (npm run dev): sem Dropbox e com dados separados do app de verdade. */
export const COPIA_DE_TESTE = import.meta.env.DEV && import.meta.env.MODE !== 'test';

export const motor = APP_KEY ? criarMotor(banco, portaReal, APP_KEY) : null;
