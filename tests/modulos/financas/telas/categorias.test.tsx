import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../../src/App';
import { garantirCategoriasIniciais } from '../../../../src/modulos/financas/nucleo/categoriasIniciais';
import { carregarFinancas } from '../../../../src/modulos/financas/nucleo/dados';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { hojeISO } from '../../../../src/nucleo/datas';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas/categorias'; });

async function abrir() {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByText('Alimentação');
  return { db, user };
}

const categorias = async (db: Banco) => (await carregarFinancas(db)).categorias;
const porNome = async (db: Banco, nome: string) => (await categorias(db)).find((c) => c.nome === nome && c.natureza === 'despesa')!;

const umaConta = (db: Banco) => repositoriosFinancas(db).contas.criar({
  nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0,
});

test('mostra as seções Despesas e Receitas', async () => {
  await abrir();
  expect(screen.getByRole('heading', { name: 'Despesas' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Receitas' })).toBeInTheDocument();
});

test('cria a subcategoria "Padaria" em Alimentação, com a cor da mãe e a ordem seguinte', async () => {
  const { db, user } = await abrir();
  await user.click(screen.getByRole('button', { name: 'Nova categoria' }));
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Dê um nome à categoria.')).toBeInTheDocument();
  await user.type(screen.getByLabelText('Nome'), 'Padaria');
  await user.selectOptions(screen.getByLabelText('Categoria mãe'), 'Alimentação');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Padaria')).toBeInTheDocument();
  const todas = await categorias(db);
  const mae = todas.find((c) => c.id === 'cat:alimentacao')!;
  const padaria = todas.find((c) => c.nome === 'Padaria')!;
  const irmas = todas.filter((c) => c.paiId === mae.id && c.id !== padaria.id);
  expect(padaria).toMatchObject({ natureza: 'despesa', paiId: mae.id, cor: mae.cor });
  expect(padaria.ordem).toBe(Math.max(...irmas.map((c) => c.ordem)) + 1);
});

test('uma categoria nova sem mãe usa a cor das finanças', async () => {
  const { db, user } = await abrir();
  await user.click(screen.getByRole('button', { name: 'Nova categoria' }));
  await user.type(screen.getByLabelText('Nome'), 'Pets');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  await screen.findByText('Pets');
  expect((await porNome(db, 'Pets')).cor).toBe('#E46F8E');
});

test('renomeia e muda a cor de uma categoria', async () => {
  const { db, user } = await abrir();
  await user.click(screen.getByRole('button', { name: 'Editar Mercado' }));
  const nome = screen.getByLabelText('Nome');
  await user.clear(nome);
  await user.type(nome, 'Feira');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('Feira')).toBeInTheDocument();
  expect(screen.queryByText('Mercado')).not.toBeInTheDocument();
  expect((await categorias(db)).find((c) => c.id === 'cat:mercado')?.nome).toBe('Feira');
});

test('"Descer" troca a ordem com a vizinha do mesmo nível', async () => {
  const { db, user } = await abrir();
  const antes = { moradia: await porNome(db, 'Moradia'), alimentacao: await porNome(db, 'Alimentação') };
  await user.click(screen.getByRole('button', { name: 'Descer Moradia' }));
  await vi.waitFor(async () => {
    expect((await porNome(db, 'Moradia')).ordem).toBe(antes.alimentacao.ordem);
    expect((await porNome(db, 'Alimentação')).ordem).toBe(antes.moradia.ordem);
  });
});

test('arquivar mantém a categoria na aba, marcada, e a tira das pílulas do lançador', async () => {
  const { db, user } = await abrir();
  await umaConta(db);
  await user.click(screen.getByRole('button', { name: 'Arquivar Moradia' }));
  expect(await screen.findByRole('button', { name: 'Desarquivar Moradia' })).toBeInTheDocument();
  expect(screen.getByText('Arquivada')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Lançar' }));
  const folha = await screen.findByRole('dialog');
  expect(await within(folha).findByRole('radio', { name: /Alimentação/ })).toBeInTheDocument();
  expect(within(folha).queryByRole('radio', { name: /Moradia/ })).not.toBeInTheDocument();
});

test('excluir uma categoria em uso pede o destino e move as movimentações', async () => {
  const { db, user } = await abrir();
  const { id: contaId } = await umaConta(db);
  await repositoriosFinancas(db).movimentacoes.criar({
    tipo: 'despesa', valor: 1000, data: hojeISO(), descricao: 'Feira', contaId, categoriaId: 'cat:mercado', situacao: 'efetivada',
  } as never);
  await user.click(screen.getByRole('button', { name: 'Excluir Mercado' }));
  const destino = await screen.findByLabelText('Mover lançamentos para');
  expect(within(destino).queryByRole('option', { name: 'Mercado' })).not.toBeInTheDocument();
  expect(within(destino).queryByRole('option', { name: 'Receitas' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Sim, excluir' }));
  expect(await screen.findByText('Escolha para qual categoria mover os lançamentos.')).toBeInTheDocument();
  await user.selectOptions(destino, 'Restaurante');
  await user.click(screen.getByRole('button', { name: 'Sim, excluir' }));
  await vi.waitFor(async () => expect((await categorias(db)).some((c) => c.id === 'cat:mercado')).toBe(false));
  const [mov] = (await carregarFinancas(db)).movimentacoes;
  expect(mov.categoriaId).toBe('cat:restaurante');
});

test('excluir uma categoria sem uso pede confirmação e remove direto', async () => {
  const { db, user } = await abrir();
  await user.click(screen.getByRole('button', { name: 'Excluir Educação' }));
  expect(screen.queryByLabelText('Mover lançamentos para')).not.toBeInTheDocument();
  expect(screen.getByText(/Excluir esta categoria\?/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Sim, excluir' }));
  await vi.waitFor(async () => expect((await categorias(db)).some((c) => c.nome === 'Educação')).toBe(false));
});

test('subcategoria cuja mãe sumiu aparece como categoria de primeiro nível e pode ser editada e excluída', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const repo = repositoriosFinancas(db).categorias;
  // A mãe foi excluída noutro aparelho, sem levar a filha (ex.: sincronizações cruzadas).
  await repo.excluir('cat:alimentacao');
  await repo.criar({ nome: 'Perdida', natureza: 'receita', paiId: 'cat:nunca-existiu', cor: '#000000', ordem: 99, arquivada: false });
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  const despesas = within(await screen.findByRole('region', { name: 'Despesas' }));
  expect(await despesas.findByRole('button', { name: 'Editar Mercado' })).toBeInTheDocument();
  expect(despesas.getByRole('button', { name: 'Excluir Restaurante' })).toBeInTheDocument();
  const receitas = within(screen.getByRole('region', { name: 'Receitas' }));
  await user.click(receitas.getByRole('button', { name: 'Excluir Perdida' }));
  await user.click(await screen.findByRole('button', { name: 'Sim, excluir' }));
  await screen.findByRole('button', { name: 'Editar Mercado' });
  expect((await categorias(db)).some((c) => c.nome === 'Perdida')).toBe(false);
});
