import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../../src/App';
import { garantirCategoriasIniciais } from '../../../../src/modulos/financas/nucleo/categoriasIniciais';
import { carregarFinancas } from '../../../../src/modulos/financas/nucleo/dados';
import { periodoPreDefinido } from '../../../../src/modulos/financas/nucleo/historico';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { formatarDiaLongo, hojeISO } from '../../../../src/nucleo/datas';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas/movimentacoes'; });

async function comConta(): Promise<{ db: Banco; conta: string }> {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const c = await repositoriosFinancas(db).contas.criar({
    nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0,
  });
  return { db, conta: c.id };
}

const hoje = hojeISO();
const passado = periodoPreDefinido('mes-passado', hoje).de;
const mov = (db: Banco, contaId: string, extra: Record<string, unknown>) =>
  repositoriosFinancas(db).movimentacoes.criar({
    tipo: 'despesa', valor: 1000, data: hoje, descricao: 'Item', contaId, situacao: 'efetivada', ...extra,
  } as never);

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Movimentações' });
  return user;
}

test('o filtro de tipo "Receita" esconde as despesas', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Mercado' });
  await mov(db, conta, { descricao: 'Salário', tipo: 'receita', valor: 300000 });
  const user = await abrir(db);
  expect(await screen.findByText('Mercado')).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Receita' }));
  expect(screen.queryByText('Mercado')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Salário/ })).toBeInTheDocument();
});

test('"Mês passado" mostra só as movimentações do mês anterior', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Deste mês' });
  await mov(db, conta, { descricao: 'Do mês passado', data: passado });
  const user = await abrir(db);
  expect(await screen.findByText('Deste mês')).toBeInTheDocument();
  expect(screen.queryByText('Do mês passado')).not.toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Mês passado' }));
  expect(screen.getByText('Do mês passado')).toBeInTheDocument();
  expect(screen.queryByText('Deste mês')).not.toBeInTheDocument();
});

test('a busca "cafe" acha "Café"', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Café' });
  await mov(db, conta, { descricao: 'Mercado' });
  const user = await abrir(db);
  await screen.findByText('Mercado');
  await user.type(screen.getByRole('searchbox', { name: 'Buscar' }), 'cafe');
  expect(screen.getByText('Café')).toBeInTheDocument();
  expect(screen.queryByText('Mercado')).not.toBeInTheDocument();
});

test('sem resultados mostra o estado vazio', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Mercado' });
  const user = await abrir(db);
  await screen.findByText('Mercado');
  await user.type(screen.getByRole('searchbox', { name: 'Buscar' }), 'zzz');
  expect(screen.getByText('Nada por aqui')).toBeInTheDocument();
});

test('receita aparece com + e despesa com −; o total do dia aparece', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Mercado', valor: 2500 });
  await mov(db, conta, { descricao: 'Bico', tipo: 'receita', valor: 10000 });
  await abrir(db);
  const dia = (await screen.findByRole('heading', { name: formatarDiaLongo(hoje) })).closest('section')!;
  expect(within(dia).getByText(/^\+\s*R\$\s*100,00$/)).toBeInTheDocument();
  expect(within(dia).getByText(/^[−-]\s*R\$\s*25,00$/)).toBeInTheDocument();
  expect(within(dia).getByText(/Total do dia:.*R\$\s*75,00/)).toBeInTheDocument();
});

test('"Efetivar" muda a situação da prevista', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Boleto', situacao: 'prevista' });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Efetivar' }));
  await waitFor(async () => expect((await carregarFinancas(db)).movimentacoes[0].situacao).toBe('efetivada'));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Efetivar' })).not.toBeInTheDocument());
});

test('tocar numa movimentação abre o lançador para editar', async () => {
  const { db, conta } = await comConta();
  await mov(db, conta, { descricao: 'Mercado', valor: 2500 });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: /Mercado/ }));
  const folha = await screen.findByRole('dialog');
  expect(within(folha).getByLabelText('Valor')).toHaveValue('25,00');
});

async function comOcorrencia() {
  const { db, conta } = await comConta();
  const regra = await repositoriosFinancas(db).recorrencias.criar({
    tipo: 'despesa', valor: 5000, descricao: 'Academia', contaId: conta, categoriaId: 'cat:lazer', frequencia: 'mensal', inicio: hoje, geraDesde: hoje,
  });
  return { db, regra };
}

test('"Pular" some com a ocorrência e cria a ignorada', async () => {
  const { db, regra } = await comOcorrencia();
  const user = await abrir(db);
  expect(await screen.findByText('Academia')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Pular' }));
  await waitFor(() => expect(screen.queryByText('Academia')).not.toBeInTheDocument());
  const lista = (await carregarFinancas(db)).movimentacoes;
  expect(lista).toHaveLength(1);
  expect(lista[0]).toMatchObject({ id: `rec:${regra.id}:${hoje}`, situacao: 'ignorada' });
});

test('"Confirmar" transforma a ocorrência em movimentação efetivada', async () => {
  const { db, regra } = await comOcorrencia();
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Confirmar' }));
  await waitFor(async () => expect((await carregarFinancas(db)).movimentacoes).toHaveLength(1));
  expect((await carregarFinancas(db)).movimentacoes[0]).toMatchObject({ situacao: 'efetivada', recorrenciaId: regra.id, valor: 5000 });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument());
  expect(screen.getByText('Academia')).toBeInTheDocument();
});
