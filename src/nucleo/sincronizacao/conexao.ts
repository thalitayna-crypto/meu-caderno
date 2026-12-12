/** Ida e volta do login no Dropbox (PKCE): o app sai para dropbox.com e volta com ?code=. */
import type { Motor } from './motor';
import { ErroDropbox, desafioS256, gerarVerificador, trocarCodigo, urlDeAutorizacao } from './dropbox';
import { MSG_PERMISSAO } from './motor';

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
  if (!motor) return false;
  if (!codigo) {
    motor.informarErro('A conexão com o Dropbox foi cancelada.');
    return false;
  }
  try {
    if (!verificador) throw new Error('verificador ausente');
    const cred = await trocarCodigo(appKey, codigo, verificador, enderecoDeRetorno(), http);
    // Não espera a sincronização inteira: o app abre logo e o rodapé mostra o andamento.
    void motor.conectar(cred);
    return true;
  } catch (e) {
    motor.informarErro(e instanceof ErroDropbox && e.tipo === 'permissao'
      ? MSG_PERMISSAO
      : 'Não foi possível conectar ao Dropbox. Tente de novo em Configurações.');
    return false;
  }
}
