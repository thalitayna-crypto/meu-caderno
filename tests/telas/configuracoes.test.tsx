import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { lerPreferencias, salvarPreferencias } from '../../src/nucleo/banco/preferencias';
import { criarRepositorio } from '../../src/nucleo/banco/repositorio';
import type { Instantaneo, RegistroBase } from '../../src/nucleo/banco/tipos';
import { gerarInstantaneo } from '../../src/nucleo/sincronizacao/instantaneo';
import { bancoPronto } from '../ajudantes';

beforeEach(() => { window.location.hash = '#/configuracoes'; });

interface Nota extends RegistroBase { texto: string }

const arquivo = (inst: Instantaneo) => new File([JSON.stringify(inst)], 'backup.json', { type: 'application/json' });

test('mudar o nome salva nas preferências', async () => {
  const db = await bancoPronto();
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.type(await screen.findByLabelText('Seu nome'), 'Ana');
  await usuario.tab();
  await vi.waitFor(async () => expect((await lerPreferencias(db)).nome).toBe('Ana'));
});

test('escolher domingo como primeiro dia salva', async () => {
  const db = await bancoPronto();
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.click(await screen.findByRole('radio', { name: 'Domingo' }));
  await vi.waitFor(async () => expect((await lerPreferencias(db)).primeiroDia).toBe('domingo'));
});

test('desligar uma área esconde do menu', async () => {
  const db = await bancoPronto();
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.click(await screen.findByRole('checkbox', { name: 'Saúde' }));
  await vi.waitFor(async () => expect((await lerPreferencias(db)).areasOcultas).toEqual(['saude']));
  await vi.waitFor(() => expect(screen.queryAllByRole('link', { name: /Saúde/ })).toHaveLength(0));
});

test('importar backup válido mostra o resumo e junta os dados', async () => {
  const origem = await bancoPronto();
  await criarRepositorio<Nota>(origem, 'preferencias').criar({ texto: 'veio do backup' });
  const copia = await gerarInstantaneo(origem);
  const db = await bancoPronto();
  await salvarPreferencias(db, { nome: 'Bia' });
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.upload(await screen.findByLabelText('Importar backup'), arquivo(copia));
  const dialogo = await screen.findByRole('dialog');
  expect(within(dialogo).getByText('Vai adicionar 1, atualizar 0 e excluir 0 registros.')).toBeInTheDocument();
  await usuario.click(within(dialogo).getByRole('button', { name: 'Juntar com meus dados' }));
  await vi.waitFor(async () => {
    const textos = (await criarRepositorio<Nota>(db, 'preferencias').listar()).map((r) => r.texto ?? r.id);
    expect(textos).toContain('veio do backup');
  });
  expect((await lerPreferencias(db)).nome).toBe('Bia');
  expect(await screen.findByText('Backup importado.')).toBeInTheDocument();
});

test('voltar para a cópia guarda os dados atuais antes e desfaz o que veio depois', async () => {
  const db = await bancoPronto();
  await salvarPreferencias(db, { nome: 'Antes' });
  const copia = await gerarInstantaneo(db);
  await salvarPreferencias(db, { nome: 'Depois' });
  const baixados: string[] = [];
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  const clique = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { baixados.push(this.download); });
  const usuario = userEvent.setup();
  render(<App db={db} motor={null} />);
  await usuario.upload(await screen.findByLabelText('Importar backup'), arquivo(copia));
  const dialogo = await screen.findByRole('dialog');
  expect(within(dialogo).getByText('Vai adicionar 0, atualizar 1 e excluir 0 registros.')).toBeInTheDocument();
  await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar para esta cópia' }));
  await vi.waitFor(async () => expect((await lerPreferencias(db)).nome).toBe('Antes'));
  expect(baixados[0]).toMatch(/^meu-caderno-.*\.json$/);
  expect(await screen.findByText('Guardamos uma cópia dos dados atuais antes de restaurar.')).toBeInTheDocument();
  clique.mockRestore();
});

test('arquivo inválido mostra o erro e não abre confirmação', async () => {
  const usuario = userEvent.setup();
  render(<App db={await bancoPronto()} motor={null} />);
  await usuario.upload(await screen.findByLabelText('Importar backup'), new File(['{quebrado'], 'x.json', { type: 'application/json' }));
  expect(await screen.findByText('Este arquivo não é um backup do Meu Caderno.')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('sem chave do Dropbox não existe botão de conectar', async () => {
  render(<App db={await bancoPronto()} motor={null} />);
  expect(await screen.findByText('A sincronização ainda não foi configurada. Veja o README.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Conectar Dropbox' })).toBeNull();
});
