/**
 * Cliente mínimo do Dropbox: login PKCE (sem segredo, sem servidor) e um único arquivo
 * /dados.json na pasta do app. Toda chamada aceita um `fetch` injetável para os testes.
 */
export const CAMINHO_ARQUIVO = '/dados.json';

/** Permissões que o app precisa; também precisam estar marcadas no App Console. */
export const PERMISSOES = ['files.content.read', 'files.content.write'];

export interface CredencialDropbox {
  refreshToken: string;
  accessToken?: string;
  /** Momento (ms desde 1970) em que o accessToken expira. */
  expiraEm?: number;
}

/** autorizacao = o token de acesso não vale mais (renove); desconectado = o acesso foi revogado (conecte de novo). */
export type TipoErroDropbox = 'conflito' | 'desconectado' | 'autorizacao' | 'permissao' | 'rede' | 'outro';

export class ErroDropbox extends Error {
  constructor(public tipo: TipoErroDropbox, mensagem: string) {
    super(mensagem);
    this.name = 'ErroDropbox';
  }
}

function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function gerarVerificador(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(48)));
}

export async function desafioS256(verificador: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
  return base64url(new Uint8Array(hash));
}

export function urlDeAutorizacao(appKey: string, redirectUri: string, desafio: string): string {
  const p = new URLSearchParams({
    client_id: appKey,
    response_type: 'code',
    code_challenge: desafio,
    code_challenge_method: 'S256',
    token_access_type: 'offline',
    redirect_uri: redirectUri,
    scope: PERMISSOES.join(' '),
  });
  return `https://www.dropbox.com/oauth2/authorize?${p}`;
}

/** Tempo máximo de uma chamada: depois disso vale como sem internet, para nada ficar travado. */
const LIMITE_MS = 30_000;

async function chamar(http: typeof fetch, url: string, init: RequestInit): Promise<Response> {
  const controle = new AbortController();
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    relogio = setTimeout(() => { controle.abort(); rejeitar(new Error('tempo esgotado')); }, LIMITE_MS);
  });
  try {
    return await Promise.race([http(url, { ...init, signal: controle.signal }), limite]);
  } catch {
    throw new ErroDropbox('rede', 'Sem conexão com o Dropbox.');
  } finally {
    clearTimeout(relogio);
  }
}

async function lerErro(r: Response): Promise<string> {
  try {
    const corpo = await r.clone().json();
    return String(corpo.error_summary ?? corpo.error ?? '');
  } catch {
    return await r.text().catch(() => '');
  }
}

async function erroDeResposta(r: Response): Promise<ErroDropbox> {
  const resumo = await lerErro(r);
  if (r.status === 401) return new ErroDropbox('autorizacao', resumo || 'Acesso expirado.');
  if (r.status === 409 && resumo.includes('conflict')) return new ErroDropbox('conflito', resumo);
  // O app no App Console está sem as permissões (escopos) necessárias.
  if (resumo.includes('required scope') || resumo.includes('missing_scope')) return new ErroDropbox('permissao', resumo);
  return new ErroDropbox('outro', `Dropbox respondeu ${r.status}: ${resumo}`);
}

async function pedirToken(http: typeof fetch, corpo: Record<string, string>): Promise<CredencialDropbox & { refreshToken?: string }> {
  const r = await chamar(http, 'https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(corpo).toString(),
  });
  if (!r.ok) {
    const resumo = await lerErro(r);
    if (r.status === 400 && resumo.includes('invalid_grant')) throw new ErroDropbox('desconectado', 'O acesso ao Dropbox foi revogado.');
    throw new ErroDropbox('outro', `Dropbox respondeu ${r.status}: ${resumo}`);
  }
  const d = await r.json();
  if (typeof d.scope === 'string' && !PERMISSOES.every((p) => d.scope.split(' ').includes(p))) {
    throw new ErroDropbox('permissao', `O Dropbox concedeu só: ${d.scope}`);
  }
  return { refreshToken: d.refresh_token, accessToken: d.access_token, expiraEm: Date.now() + Number(d.expires_in ?? 0) * 1000 };
}

export async function trocarCodigo(appKey: string, codigo: string, verificador: string, redirectUri: string, http: typeof fetch = fetch): Promise<CredencialDropbox> {
  const cred = await pedirToken(http, {
    grant_type: 'authorization_code', code: codigo, code_verifier: verificador, client_id: appKey, redirect_uri: redirectUri,
  });
  if (!cred.refreshToken) throw new ErroDropbox('outro', 'O Dropbox não devolveu o token de renovação.');
  return cred as CredencialDropbox;
}

export async function renovarAcesso(appKey: string, cred: CredencialDropbox, http: typeof fetch = fetch): Promise<CredencialDropbox> {
  const novo = await pedirToken(http, { grant_type: 'refresh_token', refresh_token: cred.refreshToken, client_id: appKey });
  return { refreshToken: cred.refreshToken, accessToken: novo.accessToken, expiraEm: novo.expiraEm };
}

/** Cancela o token no Dropbox (e o acesso de renovação ligado a ele). */
export async function revogar(token: string, http: typeof fetch = fetch): Promise<void> {
  const r = await chamar(http, 'https://api.dropboxapi.com/2/auth/token/revoke', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok && r.status !== 401) throw await erroDeResposta(r);
}

export async function baixar(token: string, http: typeof fetch = fetch): Promise<{ texto: string; rev: string } | null> {
  const r = await chamar(http, 'https://content.dropboxapi.com/2/files/download', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Dropbox-API-Arg': JSON.stringify({ path: CAMINHO_ARQUIVO }) },
  });
  if (r.status === 409 && (await lerErro(r)).includes('not_found')) return null;
  if (!r.ok) throw await erroDeResposta(r);
  const texto = await r.text();
  const cabecalho = r.headers.get('Dropbox-API-Result');
  const rev = cabecalho ? JSON.parse(cabecalho).rev : undefined;
  if (rev) return { texto, rev: String(rev) };
  // Alguns navegadores não deixam ler esse cabeçalho: pergunta a revisão separadamente.
  const m = await chamar(http, 'https://api.dropboxapi.com/2/files/get_metadata', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: CAMINHO_ARQUIVO }),
  });
  if (!m.ok) throw await erroDeResposta(m);
  return { texto, rev: String((await m.json()).rev) };
}

export async function enviar(token: string, texto: string, rev: string | null, http: typeof fetch = fetch): Promise<{ rev: string }> {
  const mode = rev === null ? { '.tag': 'add' } : { '.tag': 'update', update: rev };
  const r = await chamar(http, 'https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/octet-stream',
      'Dropbox-API-Arg': JSON.stringify({ path: CAMINHO_ARQUIVO, mode, autorename: false, mute: true }),
    },
    body: texto,
  });
  if (!r.ok) throw await erroDeResposta(r);
  const d = await r.json();
  return { rev: String(d.rev) };
}
