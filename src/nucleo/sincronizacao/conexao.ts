/** Ida e volta do login no Dropbox (PKCE): o app sai para dropbox.com e volta com ?code=. */
import type { Motor } from './motor';
import { desafioS256, gerarVerificador, trocarCodigo, urlDeAutorizacao } from './dropbox';

const CHAVE_VERIFICADOR = 'meu-caderno:dropbox-verificador';

/** Endereço para onde o Dropbox devolve: precisa estar cadastrado no App Console (veja o README). */
export function enderecoDeRetorno(): string {
  return location.origin + import.meta.env.BASE_URL;
}

export async function iniciarConexao(appKey: string): Promise<void> {
  const verificador = gerarVerificador();
  sessionStorage.setItem(CHAVE_VERIFICADOR, verificador);
  location.assign(urlDeAutorizacao(appKey, enderecoDeRetorno(), await desafioS256(verificador)));
}

/**
 * Se a página abriu na volta do Dropbox, troca o código pela credencial e conecta.
 * Limpa o endereço em qualquer caso. Devolve true se conectou.
 */
export async function concluirConexaoSeHouver(motor: Motor | null, appKey: string, http: typeof fetch = fetch): Promise<boolean> {
  const params = new URLSearchParams(location.search);
  const codigo = params.get('code');
  if (!codigo && !params.get('error')) return false;
  history.replaceState(null, '', `${location.pathname}#/configuracoes`);
  const verificador = sessionStorage.getItem(CHAVE_VERIFICADOR);
  sessionStorage.removeItem(CHAVE_VERIFICADOR);
  if (!codigo || !verificador || !motor) return false;
  const cred = await trocarCodigo(appKey, codigo, verificador, enderecoDeRetorno(), http);
  await motor.conectar(cred);
  return true;
}
