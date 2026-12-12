import { criarBanco } from '../../../src/nucleo/banco/banco';
import { salvarPreferencias } from '../../../src/nucleo/banco/preferencias';
import { ErroDropbox, baixar } from '../../../src/nucleo/sincronizacao/dropbox';
import { criarMotor, type PortaDropbox } from '../../../src/nucleo/sincronizacao/motor';

const cred = { refreshToken: 'r', accessToken: 'a', expiraEm: Date.now() + 3600_000 };
let n = 0;

test('erro desconhecido mostra o detalhe do Dropbox', async () => {
  const db = criarBanco(`diag-${++n}`);
  const porta: PortaDropbox = {
    baixar: async () => null,
    enviar: async () => { throw new ErroDropbox('outro', 'Dropbox respondeu 400: algo/errado'); },
    renovarAcesso: async (_k, c) => c,
  };
  const motor = criarMotor(db, porta, 'k');
  await salvarPreferencias(db, { nome: 'A' });
  await motor.conectar(cred);
  expect(motor.estado()).toEqual({
    tipo: 'erro',
    mensagem: 'Não foi possível sincronizar agora. Tentaremos de novo em instantes. (Dropbox respondeu 400: algo/errado)',
  });
});

test('acesso recusado mesmo depois de renovar pede para conectar de novo', async () => {
  const db = criarBanco(`diag-${++n}`);
  const porta: PortaDropbox = {
    baixar: async () => { throw new ErroDropbox('autorizacao', 'missing_scope/'); },
    enviar: async () => ({ rev: '1' }),
    renovarAcesso: async (_k, c) => c,
  };
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  expect(motor.estado().tipo).toBe('reconectar');
});

test('sem o cabeçalho de revisão, baixar busca a revisão nos metadados', async () => {
  const chamadas: string[] = [];
  const http = (async (url: string) => {
    chamadas.push(url);
    if (url.endsWith('/files/download')) return new Response('{"a":1}', { status: 200 });
    return new Response(JSON.stringify({ rev: 'r42' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as unknown as typeof fetch;
  expect(await baixar('tok', http)).toEqual({ texto: '{"a":1}', rev: 'r42' });
  expect(chamadas[1]).toBe('https://api.dropboxapi.com/2/files/get_metadata');
});

test('permissão faltando no app do Dropbox explica como resolver', async () => {
  const db = criarBanco(`diag-${++n}`);
  const porta: PortaDropbox = {
    baixar: async () => { throw new ErroDropbox('permissao', 'sem escopo'); },
    enviar: async () => ({ rev: '1' }),
    renovarAcesso: async (_k, c) => c,
  };
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  expect(motor.estado()).toEqual({
    tipo: 'erro',
    mensagem: 'O app no Dropbox está sem as permissões files.content.read e files.content.write. Marque as duas na aba Permissions do App Console, clique em Submit e depois desconecte e conecte de novo aqui.',
  });
});

test('resposta 400 de escopo faltando vira erro de permissão', async () => {
  const http = (async () => new Response('Error in call to API function "files/download": Your app (ID: 1) is not permitted to access this endpoint because it does not have the required scope \'files.content.read\'.', { status: 400 })) as unknown as typeof fetch;
  await expect(baixar('tok', http)).rejects.toMatchObject({ tipo: 'permissao' });
});

test('a autorização pede as permissões de forma explícita', async () => {
  const { urlDeAutorizacao } = await import('../../../src/nucleo/sincronizacao/dropbox');
  const u = new URL(urlDeAutorizacao('k', 'http://x/', 'd'));
  expect(u.searchParams.get('scope')).toBe('files.content.read files.content.write');
});

test('trocarCodigo recusa um acesso sem as permissões de arquivo', async () => {
  const { trocarCodigo } = await import('../../../src/nucleo/sincronizacao/dropbox');
  const http = (async () => new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_in: 14400, scope: 'account_info.read' }), { status: 200 })) as unknown as typeof fetch;
  await expect(trocarCodigo('k', 'c', 'v', 'http://x/', http)).rejects.toMatchObject({ tipo: 'permissao' });
});

test('desconectar também cancela o acesso no Dropbox', async () => {
  const db = criarBanco(`diag-${++n}`);
  const revogar = vi.fn(async () => undefined);
  const porta: PortaDropbox = { baixar: async () => null, enviar: async () => ({ rev: '1' }), renovarAcesso: async (_k, c) => c, revogar };
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  await motor.desconectar();
  expect(revogar).toHaveBeenCalledWith('a');
  expect(motor.estado().tipo).toBe('desconectado');
});

test('desconectar funciona mesmo se o cancelamento no Dropbox falhar', async () => {
  const db = criarBanco(`diag-${++n}`);
  const porta: PortaDropbox = { baixar: async () => null, enviar: async () => ({ rev: '1' }), renovarAcesso: async (_k, c) => c, revogar: async () => { throw new Error('sem internet'); } };
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  await motor.desconectar();
  expect(motor.estado().tipo).toBe('desconectado');
});
