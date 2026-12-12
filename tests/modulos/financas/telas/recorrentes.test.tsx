import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../../src/App';
import { confirmarOcorrencia } from '../../../../src/modulos/financas/nucleo/acoes';
import { idDaOcorrencia } from '../../../../src/modulos/financas/nucleo/modelo';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { formatarDiaCurto, hojeISO, somarDias } from '../../../../src/nucleo/datas';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas/recorrentes'; });

const hoje = hojeISO();

async function conta(db: Banco) {
  return repositoriosFinancas(db).contas.criar({
    nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0,
  });
}

async function regra(db: Banco, contaId: string, extra: Record<string, unknown> = {}) {
  return repositoriosFinancas(db).recorrencias.criar({
    tipo: 'despesa', valor: 150000, descricao: 'Aluguel', contaId, frequencia: 'mensal',
    inicio: somarDias(hoje, 10), geraDesde: somarDias(hoje, 10), ...extra,
  } as never);
}

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Recorrentes' });
  return user;
}

test('criar uma recorrente mensal mostra a próxima data', async () => {
  const db = await bancoPronto();
  await conta(db);
  const user = await abrir(db);
  const futuro = somarDias(hoje, 10);
  await user.click(await screen.findByRole('button', { name: 'Nova recorrente' }));
  await user.type(screen.getByLabelText('Valor'), '1.500,00');
  await user.type(screen.getByLabelText('Descrição'), 'Aluguel');
  await user.selectOptions(screen.getByLabelText('Conta'), 'Nubank');
  fireEvent.change(screen.getByLabelText('Primeiro dia'), { target: { value: futuro } });
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Aluguel')).toBeInTheDocument();
  expect(screen.getByText(`Próxima: ${formatarDiaCurto(futuro)}`)).toBeInTheDocument();
  expect(screen.getByText(/^Mensal/)).toBeInTheDocument();
  const [salva] = await repositoriosFinancas(db).recorrencias.listar();
  expect(salva.valor).toBe(150000);
  expect(salva.geraDesde).toBe(futuro);
});

test('valor zero mostra o erro e não salva', async () => {
  const db = await bancoPronto();
  await conta(db);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Nova recorrente' }));
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Informe um valor maior que zero.')).toBeInTheDocument();
  expect(await repositoriosFinancas(db).recorrencias.listar()).toHaveLength(0);
});

test('editar o valor depois de uma confirmação mantém a movimentação antiga com o valor antigo', async () => {
  const db = await bancoPronto();
  const c = await conta(db);
  const inicio = somarDias(hoje, -40);
  const r = await regra(db, c.id, { inicio, geraDesde: inicio });
  await confirmarOcorrencia(db, { id: idDaOcorrencia(r.id, inicio), data: inicio, regra: r });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar Aluguel' }));
  expect(screen.getByText('Vale para as próximas ocorrências.')).toBeInTheDocument();
  const valor = screen.getByLabelText('Valor');
  await user.clear(valor);
  await user.type(valor, '1.800,00');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect((await repositoriosFinancas(db).recorrencias.listar()).some((x) => x.valor === 180000)).toBe(true));
  const [mov] = await repositoriosFinancas(db).movimentacoes.listar();
  expect(mov.valor).toBe(150000);
  expect(await screen.findByText(/R\$\s1\.800,00/)).toBeInTheDocument();
});

test('pausar mostra "Pausada" e reativar volta a mostrar a próxima', async () => {
  const db = await bancoPronto();
  const c = await conta(db);
  const futuro = somarDias(hoje, 10);
  await regra(db, c.id);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Pausar Aluguel' }));
  expect(await screen.findByText('Pausada')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Reativar Aluguel' }));
  expect(await screen.findByText(`Próxima: ${formatarDiaCurto(futuro)}`)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Pausada')).not.toBeInTheDocument());
});

test('encerrar mostra "Encerrada" na seção de encerradas', async () => {
  const db = await bancoPronto();
  const c = await conta(db);
  await regra(db, c.id);
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Encerrar Aluguel' }));
  const secao = (await screen.findByText('Encerradas')).closest('details')!;
  expect(within(secao).getByText('Encerrada')).toBeInTheDocument();
  expect(secao).not.toHaveAttribute('open');
});

test('excluir remove a regra e mantém as movimentações confirmadas', async () => {
  const db = await bancoPronto();
  const c = await conta(db);
  const inicio = somarDias(hoje, -5);
  const r = await regra(db, c.id, { inicio, geraDesde: inicio });
  await confirmarOcorrencia(db, { id: idDaOcorrencia(r.id, inicio), data: inicio, regra: r });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Excluir Aluguel' }));
  await user.click(screen.getByRole('button', { name: 'Sim, excluir' }));
  await waitFor(async () => expect(await repositoriosFinancas(db).recorrencias.listar()).toHaveLength(0));
  expect(await repositoriosFinancas(db).movimentacoes.listar()).toHaveLength(1);
  await waitFor(() => expect(screen.queryByText('Aluguel')).not.toBeInTheDocument());
});
