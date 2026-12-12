import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { criarBanco, lerMeta } from '../../src/nucleo/banco/banco';
import { lerPreferencias, salvarPreferencias, ID_PREFERENCIAS } from '../../src/nucleo/banco/preferencias';
import { criarRepositorio } from '../../src/nucleo/banco/repositorio';
import type { Preferencias } from '../../src/nucleo/banco/tipos';
import { ErroDropbox, baixar, type CredencialDropbox } from '../../src/nucleo/sincronizacao/dropbox';
import { criarMotor, type PortaDropbox } from '../../src/nucleo/sincronizacao/motor';
import { concluirConexaoSeHouver } from '../../src/nucleo/sincronizacao/conexao';
import { gerarInstantaneo, lerArquivo } from '../../src/nucleo/sincronizacao/instantaneo';
import { bancoPronto } from '../ajudantes';

const cred: CredencialDropbox = { refreshToken: 'r', accessToken: 'a', expiraEm: Date.now() + 3600_000 };
let n = 0;

function memoria() {
  const s = { texto: null as string | null, rev: 0, antesDeEnviar: undefined as undefined | (() => Promise<void>), falhar: 0 };
  const porta: PortaDropbox = {
    async baixar() { return s.texto === null ? null : { texto: s.texto, rev: String(s.rev) }; },
    async enviar(_t, texto, rev) {
      const antes = s.antesDeEnviar; s.antesDeEnviar = undefined; await antes?.();
      if (s.falhar > 0) { s.falhar--; throw new Error('falha qualquer'); }
      if (rev !== (s.texto === null ? null : String(s.rev))) throw new ErroDropbox('conflito', 'path/conflict');
      s.texto = texto; s.rev++; return { rev: String(s.rev) };
    },
    async renovarAcesso(_k, c) { return c; },
  };
  return { s, porta };
}

test('edição feita durante o envio é enviada num ciclo seguinte', async () => {
  const db = criarBanco(`rev-1-${++n}`);
  const { s, porta } = memoria();
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  await salvarPreferencias(db, { nome: 'Edição 1' });
  s.antesDeEnviar = async () => { await salvarPreferencias(db, { nome: 'Durante o envio' }); };
  await motor.sincronizar();
  await vi.waitFor(() => expect(lerArquivo(s.texto!).tabelas.preferencias[0]).toMatchObject({ nome: 'Durante o envio' }));
  await vi.waitFor(async () => expect(await lerMeta(db, 'pendente')).toBe(false));
});

test('depois de um erro, tenta de novo sozinho', async () => {
  const db = criarBanco(`rev-2-${++n}`);
  const { s, porta } = memoria();
  const motor = criarMotor(db, porta, 'k');
  await motor.conectar(cred);
  await salvarPreferencias(db, { nome: 'X' });
  s.falhar = 1;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const parar = motor.iniciarGatilhos();
    await vi.waitFor(() => expect(motor.estado().tipo).toBe('erro'));
    await vi.advanceTimersByTimeAsync(31_000);
    await vi.waitFor(() => expect(motor.estado().tipo).toBe('sincronizado'));
    parar();
  } finally { vi.useRealTimers(); }
});

test('requisição ao Dropbox que não responde vira erro de rede', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const http = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
    const p = baixar('tok', http).catch((e) => e);
    await vi.advanceTimersByTimeAsync(31_000);
    expect(await p).toMatchObject({ tipo: 'rede' });
  } finally { vi.useRealTimers(); }
});

test('salvar preferências sobre uma lápide do futuro ainda vence', async () => {
  const db = criarBanco(`rev-3-${++n}`);
  await db.table('preferencias').put({ id: ID_PREFERENCIAS, criadoEm: 'x', atualizadoEm: '2030-01-01T00:00:00.000Z', excluidoEm: '2030-01-01T00:00:00.000Z', aparelho: 'a', primeiroDia: 'segunda', areasOcultas: [] });
  const p = await salvarPreferencias(db, { nome: 'Nova' });
  expect(p.atualizadoEm > '2030-01-01T00:00:00.000Z').toBe(true);
  expect((await criarRepositorio<Preferencias>(db, 'preferencias').obter(ID_PREFERENCIAS))?.nome).toBe('Nova');
  expect((await lerPreferencias(db)).nome).toBe('Nova');
});

describe('volta do login do Dropbox', () => {
  afterEach(() => history.replaceState(null, '', '/'));

  test('falha ao trocar o código aparece como erro, não em silêncio', async () => {
    const db = criarBanco(`rev-4-${++n}`);
    const motor = criarMotor(db, memoria().porta, 'k');
    history.replaceState(null, '', '/?code=abc');
    sessionStorage.setItem('meu-caderno:dropbox-verificador', 'v');
    const http = (async () => new Response('{"error":"invalid_grant"}', { status: 400 })) as unknown as typeof fetch;
    await concluirConexaoSeHouver(motor, 'k', http);
    expect(motor.estado()).toEqual({ tipo: 'erro', mensagem: 'Não foi possível conectar ao Dropbox. Tente de novo em Configurações.' });
    expect(location.search).toBe('');
  });

  test('acesso negado no Dropbox explica o que houve', async () => {
    const motor = criarMotor(criarBanco(`rev-5-${++n}`), memoria().porta, 'k');
    history.replaceState(null, '', '/?error=access_denied');
    await concluirConexaoSeHouver(motor, 'k');
    expect(motor.estado()).toEqual({ tipo: 'erro', mensagem: 'A conexão com o Dropbox foi cancelada.' });
  });
});

test('o painel de importação avisa que Juntar não desfaz exclusões', async () => {
  window.location.hash = '#/configuracoes';
  const db = await bancoPronto();
  const copia = await gerarInstantaneo(db);
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.upload(await screen.findByLabelText('Importar backup'), new File([JSON.stringify(copia)], 'b.json'));
  expect(within(await screen.findByRole('dialog')).getByText(/não desfaz exclusões feitas depois do backup/)).toBeInTheDocument();
});
