import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HashRouter } from 'react-router';
import App from '../../../../src/App';
import { ProvedorApp } from '../../../../src/estado';
import { garantirCategoriasIniciais } from '../../../../src/modulos/financas/nucleo/categoriasIniciais';
import { confirmarOcorrencia, pularOcorrencia } from '../../../../src/modulos/financas/nucleo/acoes';
import { carregarFinancas } from '../../../../src/modulos/financas/nucleo/dados';
import type { Conta, Movimentacao, Ocorrencia } from '../../../../src/modulos/financas/nucleo/modelo';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import { ProvedorLancador, useLancador } from '../../../../src/modulos/financas/telas/Lancador';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { hojeISO, somarDias } from '../../../../src/nucleo/datas';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas'; });

const conta = (nome: string, ordem: number, extra: Partial<Conta> = {}) => ({
  nome, tipo: 'corrente' as const, saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem, ...extra,
});

async function comContas(...nomes: string[]): Promise<{ db: Banco; ids: string[] }> {
  const db = await bancoPronto();
  const ids: string[] = [];
  // A folha também cria as categorias, mas em segundo plano; aqui elas já existem ao abrir.
  await garantirCategoriasIniciais(db);
  for (const [i, nome] of nomes.entries()) ids.push((await repositoriosFinancas(db).contas.criar(conta(nome, i))).id);
  return { db, ids };
}

const movs = async (db: Banco) => (await carregarFinancas(db)).movimentacoes;

async function abrirFolha(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await user.click(await screen.findByRole('button', { name: 'Lançar' }));
  const folha = await screen.findByRole('dialog');
  return { user, folha };
}

test('as abas são links em pílula e a ativa tem aria-current', async () => {
  const { db } = await comContas('Nubank');
  window.location.hash = '#/financas/contas';
  render(<App db={db} motor={null} />);
  const abas = await screen.findByRole('navigation', { name: 'Seções de Finanças' });
  const nomes = within(abas).getAllByRole('link').map((l) => l.textContent);
  expect(nomes).toEqual(['Resumo', 'Movimentações', 'Contas', 'Categorias', 'Recorrentes']);
  expect(within(abas).getByRole('link', { name: 'Contas' })).toHaveAttribute('aria-current', 'page');
  expect(within(abas).getByRole('link', { name: 'Resumo' })).not.toHaveAttribute('aria-current');
  expect(await screen.findByRole('heading', { name: 'Contas' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lançar' })).toBeInTheDocument();
});

test('a folha é um diálogo modal, foca o valor e fecha com Esc e com Fechar', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  expect(folha).toHaveAttribute('aria-modal', 'true');
  expect(folha).toHaveAccessibleName();
  const valor = within(folha).getByLabelText('Valor');
  expect(valor).toHaveAttribute('inputmode', 'decimal');
  // O foco chega num efeito e a folha pode renderizar de novo quando os dados recarregam: espera.
  await waitFor(() => expect(within(screen.getByRole('dialog')).getByLabelText('Valor')).toHaveFocus());
  expect(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Despesa' })).toBeChecked();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(await screen.findByRole('button', { name: 'Lançar' }));
  await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Fechar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('lançar uma despesa de 12,50 grava 1250 na conta pré-selecionada, com data de hoje', async () => {
  const { db, ids } = await comContas('Nubank', 'Carteira');
  // A conta pré-selecionada é a da movimentação criada por último.
  await repositoriosFinancas(db).movimentacoes.criar({ tipo: 'despesa', valor: 100, data: '2026-01-01', descricao: 'Antiga', contaId: ids[1], situacao: 'efetivada' });
  const { user, folha } = await abrirFolha(db);
  await user.type(within(folha).getByLabelText('Valor'), '12,50');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const nova = (await movs(db)).find((m) => m.descricao !== 'Antiga');
  expect(nova).toMatchObject({ tipo: 'despesa', valor: 1250, contaId: ids[1], data: hojeISO(), situacao: 'efetivada' });
});

test('"Salvar e lançar outro" mantém a folha aberta e cria duas movimentações', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  const valor = within(folha).getByLabelText('Valor');
  await user.type(valor, '10');
  await user.type(within(folha).getByLabelText('Descrição'), 'Pão');
  await user.click(within(folha).getByRole('radio', { name: 'Receita' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar e lançar outro' }));
  await waitFor(() => expect(valor).toHaveValue(''));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(within(folha).getByLabelText('Descrição')).toHaveValue('');
  expect(within(folha).getByRole('radio', { name: 'Receita' })).toBeChecked();
  await user.type(valor, '20');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const lista = await movs(db);
  expect(lista.map((m) => m.valor).sort()).toEqual([1000, 2000]);
  expect(lista.every((m) => m.tipo === 'receita')).toBe(true);
});

test.each(['0', 'abc'])('o valor "%s" mostra a mensagem e não grava', async (texto) => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  await user.type(within(folha).getByLabelText('Valor'), texto);
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await within(folha).findByText('Informe um valor maior que zero.')).toBeInTheDocument();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(await movs(db)).toEqual([]);
});

test('transferência para a mesma conta é recusada', async () => {
  const { db, ids } = await comContas('Nubank', 'Carteira');
  const { user, folha } = await abrirFolha(db);
  await user.click(within(folha).getByRole('radio', { name: 'Transferência' }));
  expect(within(folha).queryByRole('group', { name: 'Categoria' })).not.toBeInTheDocument();
  await user.type(within(folha).getByLabelText('Valor'), '10');
  await user.selectOptions(within(folha).getByLabelText('Conta'), ids[0]);
  await user.selectOptions(within(folha).getByLabelText('Para a conta'), ids[0]);
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await within(folha).findByText('Escolha uma conta de destino diferente da de origem.')).toBeInTheDocument();
  expect(await movs(db)).toEqual([]);
  await user.selectOptions(within(folha).getByLabelText('Para a conta'), ids[1]);
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect(await movs(db)).toHaveLength(1));
  expect((await movs(db))[0]).toMatchObject({ tipo: 'transferencia', contaId: ids[0], contaDestinoId: ids[1] });
});

test('sem conta escolhida mostra "Escolha uma conta."', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  await user.type(within(folha).getByLabelText('Valor'), '10');
  await user.selectOptions(within(folha).getByLabelText('Conta'), '');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await within(folha).findByText('Escolha uma conta.')).toBeInTheDocument();
  expect(await movs(db)).toEqual([]);
});

function Abridor({ mov, ocorrencia }: { mov?: Movimentacao; ocorrencia?: Ocorrencia }) {
  const { abrir } = useLancador();
  return <button type="button" onClick={() => abrir({ mov, ocorrencia })}>Abrir</button>;
}

function renderComAbridor(db: Banco, alvo: { mov?: Movimentacao; ocorrencia?: Ocorrencia }) {
  return render(
    <ProvedorApp db={db} motor={null}>
      <HashRouter>
        <ProvedorLancador><Abridor {...alvo} /></ProvedorLancador>
      </HashRouter>
    </ProvedorApp>,
  );
}

test('editar uma movimentação muda o valor; excluir, depois de confirmar, remove da lista', async () => {
  const { db, ids } = await comContas('Nubank');
  const mov = await repositoriosFinancas(db).movimentacoes.criar({ tipo: 'despesa', valor: 500, data: hojeISO(), descricao: 'Café', contaId: ids[0], situacao: 'efetivada' });
  const user = userEvent.setup();
  renderComAbridor(db, { mov });
  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  let folha = await screen.findByRole('dialog');
  expect(within(folha).queryByLabelText('Repetir todo mês')).not.toBeInTheDocument();
  expect(within(folha).queryByRole('button', { name: 'Salvar e lançar outro' })).not.toBeInTheDocument();
  const valor = within(folha).getByLabelText('Valor');
  expect(valor).toHaveValue('5,00');
  await user.clear(valor);
  await user.type(valor, '7,25');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect((await movs(db))[0].valor).toBe(725));
  expect((await movs(db))[0].descricao).toBe('Café');

  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  folha = await screen.findByRole('dialog');
  await user.click(within(folha).getByRole('button', { name: 'Excluir' }));
  expect(await movs(db)).toHaveLength(1);
  await user.click(within(folha).getByRole('button', { name: 'Sim, excluir' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await movs(db)).toEqual([]);
});

test('confirmar com outro valor abre a folha preenchida e confirma a ocorrência', async () => {
  const { db, ids } = await comContas('Nubank');
  const regra = await repositoriosFinancas(db).recorrencias.criar({
    tipo: 'despesa', valor: 150000, descricao: 'Aluguel', contaId: ids[0], frequencia: 'mensal', inicio: '2026-01-05', geraDesde: '2026-01-05',
  });
  const ocorrencia: Ocorrencia = { id: `rec:${regra.id}:2026-02-05`, data: '2026-02-05', regra };
  const user = userEvent.setup();
  renderComAbridor(db, { ocorrencia });
  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  const folha = await screen.findByRole('dialog');
  const valor = within(folha).getByLabelText('Valor');
  expect(valor).toHaveValue('1500,00');
  expect(within(folha).getByLabelText('Descrição')).toHaveValue('Aluguel');
  await user.clear(valor);
  await user.type(valor, '1600');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await movs(db)).toEqual([
    expect.objectContaining({ id: ocorrencia.id, valor: 160000, data: '2026-02-05', recorrenciaId: regra.id, situacao: 'efetivada' }),
  ]);
});

test('as categorias mais usadas nos últimos 90 dias aparecem primeiro', async () => {
  const { db, ids } = await comContas('Nubank');
  const { movimentacoes } = repositoriosFinancas(db);
  const gasto = (categoriaId: string, data = hojeISO()) =>
    movimentacoes.criar({ tipo: 'despesa', valor: 100, data, descricao: '', contaId: ids[0], categoriaId, situacao: 'efetivada' });
  for (let i = 0; i < 3; i++) await gasto('cat:lazer');
  await gasto('cat:saude');
  // Antigas não contam.
  for (let i = 0; i < 5; i++) await gasto('cat:compras', somarDias(hojeISO(), -120));
  const { folha } = await abrirFolha(db);
  const grupo = await within(folha).findByRole('group', { name: 'Categoria' });
  await waitFor(() => expect(within(grupo).getAllByRole('radio')).toHaveLength(6));
  expect(within(grupo).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual([
    'Lazer', 'Saúde', 'Moradia', 'Alimentação', 'Mercado', 'Restaurante',
  ]);
  expect(within(grupo).getByRole('button', { name: 'Mais categorias' })).toBeInTheDocument();
});

test('"Mais categorias" mostra todas as da natureza do tipo', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  const grupo = await within(folha).findByRole('group', { name: 'Categoria' });
  await waitFor(() => expect(within(grupo).getAllByRole('radio')).toHaveLength(6));
  await user.click(within(grupo).getByRole('button', { name: 'Mais categorias' }));
  expect(within(grupo).getAllByRole('radio')).toHaveLength(12);
  expect(within(grupo).getByRole('radio', { name: 'Compras' })).toBeInTheDocument();
  expect(within(grupo).queryByRole('radio', { name: 'Salário' })).not.toBeInTheDocument();
  await user.click(within(folha).getByRole('radio', { name: 'Receita' }));
  expect(within(grupo).getByRole('radio', { name: 'Salário' })).toBeInTheDocument();
  expect(within(grupo).queryByRole('radio', { name: 'Compras' })).not.toBeInTheDocument();
});

test('a categoria escolhida é gravada', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  await user.type(within(folha).getByLabelText('Valor'), '30');
  await user.click(await within(folha).findByRole('radio', { name: 'Mercado' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect(await movs(db)).toHaveLength(1));
  expect((await movs(db))[0].categoriaId).toBe('cat:mercado');
});

test('"Repetir todo mês" cria uma recorrência', async () => {
  const { db } = await comContas('Nubank');
  const { user, folha } = await abrirFolha(db);
  await user.type(within(folha).getByLabelText('Valor'), '39,90');
  await user.type(within(folha).getByLabelText('Descrição'), 'Streaming');
  await user.click(within(folha).getByLabelText('Repetir todo mês'));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const dados = await carregarFinancas(db);
  expect(dados.recorrencias).toEqual([expect.objectContaining({ valor: 3990, descricao: 'Streaming', frequencia: 'mensal', inicio: hojeISO() })]);
});

test('data anterior ao saldo inicial mostra o aviso sem bloquear', async () => {
  const db = await bancoPronto();
  await repositoriosFinancas(db).contas.criar(conta('Nubank', 0, { dataSaldoInicial: '2026-06-01' }));
  const { user, folha } = await abrirFolha(db);
  const aviso = 'Antes do saldo inicial da conta: não altera o saldo.';
  fireEvent.change(within(folha).getByLabelText('Data'), { target: { value: '2026-06-01' } });
  expect(within(folha).queryByText(aviso)).not.toBeInTheDocument();
  fireEvent.change(within(folha).getByLabelText('Data'), { target: { value: '2026-05-31' } });
  expect(within(folha).getByText(aviso)).toBeInTheDocument();
  await user.type(within(folha).getByLabelText('Valor'), '5');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect(await movs(db)).toHaveLength(1));
  expect((await movs(db))[0].data).toBe('2026-05-31');
});

test('a descrição sugere as descrições recentes', async () => {
  const { db, ids } = await comContas('Nubank');
  await repositoriosFinancas(db).movimentacoes.criar({ tipo: 'despesa', valor: 100, data: hojeISO(), descricao: 'Padaria', contaId: ids[0], situacao: 'efetivada' });
  const { folha } = await abrirFolha(db);
  const descricao = within(folha).getByLabelText('Descrição');
  const lista = document.getElementById(descricao.getAttribute('list')!)!;
  await waitFor(() => expect([...lista.querySelectorAll('option')].map((o) => o.value)).toEqual(['Padaria']));
});

test('sem contas a folha convida a cadastrar uma', async () => {
  const db = await bancoPronto();
  const { user, folha } = await abrirFolha(db);
  expect(await within(folha).findByText('Cadastre uma conta para começar a lançar.')).toBeInTheDocument();
  await user.click(within(folha).getByRole('link', { name: /conta/i }));
  expect(window.location.hash).toBe('#/financas/contas');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('a folha cria as categorias iniciais num banco novo', async () => {
  const db = await bancoPronto();
  await repositoriosFinancas(db).contas.criar(conta('Nubank', 0));
  const { folha } = await abrirFolha(db);
  expect(await within(folha).findByRole('radio', { name: 'Moradia' })).toBeInTheDocument();
});

test('movimentações ignoradas não contam para conta, categorias nem descrições', async () => {
  const { db, ids } = await comContas('Nubank', 'Carteira');
  const repos = repositoriosFinancas(db);
  await repos.movimentacoes.criar({ tipo: 'despesa', valor: 100, data: hojeISO(), descricao: 'Pão', contaId: ids[0], categoriaId: 'cat:compras', situacao: 'efetivada' });
  const regra = await repos.recorrencias.criar({
    tipo: 'despesa', valor: 500, descricao: 'Academia', contaId: ids[1], categoriaId: 'cat:lazer', frequencia: 'mensal', inicio: hojeISO(), geraDesde: hojeISO(),
  });
  // Pular a ocorrência grava uma movimentação ignorada, depois da real.
  await pularOcorrencia(db, { id: `rec:${regra.id}:${hojeISO()}`, data: hojeISO(), regra });
  const { folha } = await abrirFolha(db);
  expect(within(folha).getByLabelText('Conta')).toHaveValue(ids[0]);
  const grupo = within(folha).getByRole('group', { name: 'Categoria' });
  const nomes = within(grupo).getAllByRole('radio').map((r) => r.closest('label')!.textContent);
  expect(nomes[0]).toBe('Compras');
  const lista = document.getElementById(within(folha).getByLabelText('Descrição').getAttribute('list')!)!;
  expect([...lista.querySelectorAll('option')].map((o) => o.value)).toEqual(['Pão']);
});

test('excluir uma movimentação de recorrência a marca como ignorada, com aviso próprio', async () => {
  const { db, ids } = await comContas('Nubank');
  const regra = await repositoriosFinancas(db).recorrencias.criar({
    tipo: 'despesa', valor: 500, descricao: 'Academia', contaId: ids[0], frequencia: 'mensal', inicio: hojeISO(), geraDesde: hojeISO(),
  });
  const oc = { id: `rec:${regra.id}:${hojeISO()}`, data: hojeISO(), regra };
  await confirmarOcorrencia(db, oc);
  const mov = (await movs(db))[0];
  const user = userEvent.setup();
  renderComAbridor(db, { mov });
  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  const folha = await screen.findByRole('dialog');
  await user.click(within(folha).getByRole('button', { name: 'Excluir' }));
  expect(within(folha).getByText(/a recorrência continua nos outros meses/)).toBeInTheDocument();
  const sim = within(folha).getByRole('button', { name: 'Sim, excluir' });
  expect(sim).toHaveFocus();
  await user.dblClick(sim);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect((await movs(db))).toEqual([expect.objectContaining({ id: oc.id, situacao: 'ignorada' })]);
});

test('excluir movimentação de recorrência excluída ou encerrada usa a confirmação comum', async () => {
  const { db, ids } = await comContas('Nubank');
  const repos = repositoriosFinancas(db);
  const base = { tipo: 'despesa' as const, valor: 500, contaId: ids[0], frequencia: 'mensal' as const, inicio: hojeISO(), geraDesde: hojeISO() };
  const excluida = await repos.recorrencias.criar({ ...base, descricao: 'Academia' });
  const encerrada = await repos.recorrencias.criar({ ...base, descricao: 'Curso', fim: somarDias(hojeISO(), -1) });
  for (const regra of [excluida, encerrada]) await confirmarOcorrencia(db, { id: `rec:${regra.id}:${hojeISO()}`, data: hojeISO(), regra });
  await repos.recorrencias.excluir(excluida.id);
  for (const descricao of ['Academia', 'Curso']) {
    const mov = (await movs(db)).find((m) => m.descricao === descricao)!;
    const user = userEvent.setup();
    const { unmount } = renderComAbridor(db, { mov });
    await user.click(screen.getByRole('button', { name: 'Abrir' }));
    const folha = await screen.findByRole('dialog');
    await user.click(within(folha).getByRole('button', { name: 'Excluir' }));
    expect(within(folha).getByText('Excluir este lançamento? Não dá para desfazer.')).toBeInTheDocument();
    expect(within(folha).queryByText(/a recorrência continua/)).not.toBeInTheDocument();
    unmount();
  }
});

test('rota desconhecida dentro de Finanças volta ao Resumo', async () => {
  const { db } = await comContas('Nubank');
  window.location.hash = '#/financas/nada';
  render(<App db={db} motor={null} />);
  const abas = await screen.findByRole('navigation', { name: 'Seções de Finanças' });
  await waitFor(() => expect(within(abas).getByRole('link', { name: 'Resumo' })).toHaveAttribute('aria-current', 'page'));
  expect(window.location.hash).toBe('#/financas');
});
