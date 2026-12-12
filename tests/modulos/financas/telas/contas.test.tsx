import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../../src/App';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { hojeISO } from '../../../../src/nucleo/datas';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas/contas'; });

const conta = (db: Banco, extra: Record<string, unknown> = {}) =>
  repositoriosFinancas(db).contas.criar({
    nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0, ...extra,
  } as never);

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Contas' });
  return user;
}

test('sem contas, convida a criar a primeira', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Cadastrar conta' }));
  expect(screen.getByLabelText('Nome')).toBeInTheDocument();
});

test('criar a conta "Nubank" com saldo "1.000,00" mostra R$ 1.000,00', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Cadastrar conta' }));
  await user.type(screen.getByLabelText('Nome'), 'Nubank');
  await user.type(screen.getByLabelText('Saldo inicial'), '1.000,00');
  expect(screen.getByLabelText('Data do saldo inicial')).toHaveValue(hojeISO());
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Nubank')).toBeInTheDocument();
  expect(screen.getByText(/R\$\s1\.000,00/)).toBeInTheDocument();
  const [salva] = await repositoriosFinancas(db).contas.listar();
  expect(salva.saldoInicial).toBe(100000);
  expect(salva.ordem).toBe(0);
});

test('a nova conta recebe a ordem seguinte', async () => {
  const db = await bancoPronto();
  await conta(db, { ordem: 4 });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Nova conta' }));
  await user.type(screen.getByLabelText('Nome'), 'Carteira');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect((await repositoriosFinancas(db).contas.listar()).map((c) => c.ordem).sort()).toEqual([4, 5]));
});

test('saldo negativo é aceito', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Cadastrar conta' }));
  await user.type(screen.getByLabelText('Nome'), 'Cartão');
  await user.type(screen.getByLabelText('Saldo inicial'), '-50,00');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  await screen.findByText('Cartão');
  expect((await repositoriosFinancas(db).contas.listar())[0].saldoInicial).toBe(-5000);
});

test('valor inválido e nome vazio mostram erro e não salvam', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Cadastrar conta' }));
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Dê um nome à conta.')).toBeInTheDocument();
  await user.type(screen.getByLabelText('Nome'), 'X');
  await user.type(screen.getByLabelText('Saldo inicial'), 'abc');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Informe um valor válido.')).toBeInTheDocument();
  expect(await repositoriosFinancas(db).contas.listar()).toHaveLength(0);
});

test('poupança nasce fora do disponível, até a pessoa mexer na opção', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Cadastrar conta' }));
  const caixa = screen.getByRole('checkbox', { name: 'Conta no disponível' });
  expect(caixa).toBeChecked();
  await user.selectOptions(screen.getByLabelText('Tipo'), 'poupanca');
  expect(caixa).not.toBeChecked();
  await user.click(caixa);
  await user.selectOptions(screen.getByLabelText('Tipo'), 'corrente');
  expect(caixa).toBeChecked();
  await user.click(caixa);
  await user.selectOptions(screen.getByLabelText('Tipo'), 'poupanca');
  expect(caixa).not.toBeChecked();
  await user.click(caixa);
  await user.selectOptions(screen.getByLabelText('Tipo'), 'investimento');
  expect(caixa).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Fechar' }));
});

test('conta fora do disponível mostra a etiqueta', async () => {
  const db = await bancoPronto();
  await conta(db, { nome: 'Reserva', tipo: 'poupanca', noDisponivel: false });
  await abrir(db);
  expect(await screen.findByText('Fora do disponível')).toBeInTheDocument();
});

test('editar o nome da conta', async () => {
  const db = await bancoPronto();
  await conta(db);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar Nubank' }));
  const nome = screen.getByLabelText('Nome');
  await user.clear(nome);
  await user.type(nome, 'Nu');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Nu')).toBeInTheDocument();
  expect(screen.queryByText('Nubank')).not.toBeInTheDocument();
});

test('excluir uma conta sem uso pede confirmação', async () => {
  const db = await bancoPronto();
  await conta(db);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar Nubank' }));
  await user.click(screen.getByRole('button', { name: 'Excluir' }));
  await user.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(await repositoriosFinancas(db).contas.listar()).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Excluir' }));
  await user.click(screen.getByRole('button', { name: 'Sim, excluir' }));
  await waitFor(() => expect(screen.queryByText('Nubank')).not.toBeInTheDocument());
  expect(await repositoriosFinancas(db).contas.listar()).toHaveLength(0);
});

test('conta em uso só pode ser arquivada', async () => {
  const db = await bancoPronto();
  const c = await conta(db);
  await repositoriosFinancas(db).movimentacoes.criar({
    tipo: 'despesa', valor: 1000, data: hojeISO(), descricao: 'Item', contaId: c.id, situacao: 'efetivada',
  } as never);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar Nubank' }));
  expect(screen.getByText('Conta com movimentações: arquive em vez de excluir.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Arquivar' }));
  await waitFor(async () => expect((await repositoriosFinancas(db).contas.listar())[0].arquivada).toBe(true));
});

test('arquivar leva a conta para "Arquivadas" e desarquivar traz de volta', async () => {
  const db = await bancoPronto();
  await conta(db);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar Nubank' }));
  await user.click(screen.getByRole('button', { name: 'Arquivar' }));
  await user.click(await screen.findByText('Arquivadas'));
  await user.click(await screen.findByRole('button', { name: 'Desarquivar Nubank' }));
  await waitFor(async () => expect((await repositoriosFinancas(db).contas.listar())[0].arquivada).toBe(false));
  expect(await screen.findByRole('button', { name: 'Editar Nubank' })).toBeInTheDocument();
});
