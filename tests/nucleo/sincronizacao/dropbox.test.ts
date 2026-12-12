import {
  urlDeAutorizacao, desafioS256, gerarVerificador, enviar, baixar, renovarAcesso, trocarCodigo, ErroDropbox,
} from '../../../src/nucleo/sincronizacao/dropbox';

type Chamada = { url: string; init: RequestInit };
function falso(resposta: () => Response) {
  const chamadas: Chamada[] = [];
  const http = (async (url: string, init: RequestInit) => {
    chamadas.push({ url, init });
    return resposta();
  }) as unknown as typeof fetch;
  return { http, chamadas };
}
const json = (corpo: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json', ...headers } });

test('url de autorização tem todos os parâmetros', () => {
  const u = new URL(urlDeAutorizacao('chave', 'http://localhost:5173/', 'desafio'));
  expect(u.origin + u.pathname).toBe('https://www.dropbox.com/oauth2/authorize');
  expect(Object.fromEntries(u.searchParams)).toEqual({
    client_id: 'chave', response_type: 'code', code_challenge: 'desafio', code_challenge_method: 'S256',
    token_access_type: 'offline', redirect_uri: 'http://localhost:5173/', scope: 'files.content.read files.content.write',
  });
});

test('desafio S256 segue o vetor do RFC 7636', async () => {
  expect(await desafioS256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});

test('verificador tem tamanho e caracteres válidos', () => {
  expect(gerarVerificador()).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
});

test('trocarCodigo devolve a credencial', async () => {
  const { http, chamadas } = falso(() => json({ access_token: 'acc', refresh_token: 'ref', expires_in: 14400 }));
  const cred = await trocarCodigo('chave', 'cod', 'ver', 'http://x/', http);
  expect(cred.refreshToken).toBe('ref');
  expect(cred.accessToken).toBe('acc');
  expect(String(chamadas[0].init.body)).toContain('grant_type=authorization_code');
  expect(String(chamadas[0].init.body)).toContain('code_verifier=ver');
});

test('enviar com rev usa modo update', async () => {
  const { http, chamadas } = falso(() => json({ rev: 'novo' }));
  expect(await enviar('tok', '{}', 'abc', http)).toEqual({ rev: 'novo' });
  const arg = JSON.parse((chamadas[0].init.headers as Record<string, string>)['Dropbox-API-Arg']);
  expect(arg).toMatchObject({ path: '/dados.json', mode: { '.tag': 'update', update: 'abc' }, autorename: false, mute: true });
});

test('enviar sem rev usa modo add', async () => {
  const { http, chamadas } = falso(() => json({ rev: 'r1' }));
  await enviar('tok', '{}', null, http);
  const arg = JSON.parse((chamadas[0].init.headers as Record<string, string>)['Dropbox-API-Arg']);
  expect(arg.mode).toEqual({ '.tag': 'add' });
});

test('conflito de revisão vira erro do tipo conflito', async () => {
  const { http } = falso(() => json({ error_summary: 'path/conflict/file/..', error: {} }, 409));
  await expect(enviar('tok', '{}', 'abc', http)).rejects.toMatchObject({ tipo: 'conflito' });
});

test('baixar devolve texto e rev', async () => {
  const { http } = falso(() => new Response('{"a":1}', { status: 200, headers: { 'Dropbox-API-Result': JSON.stringify({ rev: 'r9' }) } }));
  expect(await baixar('tok', http)).toEqual({ texto: '{"a":1}', rev: 'r9' });
});

test('baixar sem arquivo devolve null', async () => {
  const { http } = falso(() => json({ error_summary: 'path/not_found/..', error: {} }, 409));
  expect(await baixar('tok', http)).toBeNull();
});

test('renovar com acesso revogado vira desconectado', async () => {
  const { http } = falso(() => json({ error: 'invalid_grant' }, 400));
  const erro = await renovarAcesso('chave', { refreshToken: 'ref' }, http).catch((e) => e);
  expect(erro).toBeInstanceOf(ErroDropbox);
  expect(erro.tipo).toBe('desconectado');
});

test('falha de rede vira erro do tipo rede', async () => {
  const http = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
  await expect(baixar('tok', http)).rejects.toMatchObject({ tipo: 'rede' });
});

test('token inválido no download vira erro do tipo autorizacao', async () => {
  const { http } = falso(() => json({ error_summary: 'expired_access_token/' }, 401));
  await expect(baixar('tok', http)).rejects.toMatchObject({ tipo: 'autorizacao' });
});
