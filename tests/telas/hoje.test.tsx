import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { bancoPronto } from '../ajudantes';
import { registrarFonte, type ItemDeAgenda } from '../../src/nucleo/agenda';
import { hojeISO } from '../../src/nucleo/datas';
import { repositoriosFinancas } from '../../src/modulos/financas/nucleo/repositorios';
import { salvarPreferencias } from '../../src/nucleo/banco/preferencias';
import { formatarReais } from '../../src/nucleo/dinheiro';
import type { Banco } from '../../src/nucleo/banco/banco';

const novoBanco = () => bancoPronto();
beforeEach(() => { window.location.hash = '#/'; });

const item = (chave: string, titulo: string, hora: string): ItemDeAgenda => ({
  chave, modulo: 'saude', titulo, inicio: `${hojeISO()}T${hora}:00-03:00`, diaInteiro: false, origem: { tabela: 't', id: chave },
});

test('mostra os compromissos de hoje e o resumo', async () => {
  const sair = registrarFonte({ modulo: 'saude', itens: async () => [item('a', 'Dentista', '14:30'), item('b', 'Exame de sangue', '08:00')] });
  try {
    render(<App db={await novoBanco()} motor={null} />);
    expect(await screen.findByText(/2 compromissos hoje\./)).toBeInTheDocument();
    const agenda = screen.getByRole('region', { name: 'Agenda de hoje' });
    const titulos = within(agenda).getAllByRole('listitem').map((li) => li.textContent);
    expect(titulos[0]).toContain('08:00');
    expect(titulos[0]).toContain('Exame de sangue');
    expect(titulos[1]).toContain('Dentista');
  } finally {
    sair();
  }
});

test('sem compromissos mostra o estado vazio', async () => {
  render(<App db={await novoBanco()} motor={null} />);
  expect(await screen.findByText('Um dia livre também faz parte da agenda.')).toBeInTheDocument();
  expect(screen.getByText(/Nenhum compromisso hoje\./)).toBeInTheDocument();
});

test('a semana destaca o dia de hoje', async () => {
  const { container } = render(<App db={await novoBanco()} motor={null} />);
  await screen.findByText('Um dia livre também faz parte da agenda.');
  expect(container.querySelector(`[data-dia="${hojeISO()}"]`)).toHaveAttribute('data-estado', 'hoje');
});

describe('cartão de Finanças', () => {
  const reais = (c: number) => formatarReais(c).replace(/\s/g, ' ');

  async function comConta(db: Banco) {
    return repositoriosFinancas(db).contas.criar({
      nome: 'Nubank', tipo: 'corrente', saldoInicial: 100000, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0,
    });
  }
  const cartao = () => screen.getByRole('region', { name: 'Disponível até o fim do mês' });

  test('mostra o valor disponível com uma conta e uma prevista', async () => {
    const db = await novoBanco();
    const conta = await comConta(db);
    await repositoriosFinancas(db).movimentacoes.criar({
      tipo: 'despesa', valor: 30000, data: hojeISO(), descricao: 'Mercado', contaId: conta.id, situacao: 'prevista',
    });
    render(<App db={db} motor={null} />);
    expect(await within(await screen.findByRole('region', { name: 'Disponível até o fim do mês' })).findByText(reais(70000))).toBeInTheDocument();
  });

  test('sem contas convida a cadastrar uma', async () => {
    render(<App db={await novoBanco()} motor={null} />);
    const c = await screen.findByRole('region', { name: 'Disponível até o fim do mês' });
    expect(within(c).getByText('Cadastre uma conta para ver quanto está disponível.')).toBeInTheDocument();
    expect(within(c).getByRole('link')).toHaveAttribute('href', '#/financas/contas');
  });

  test('"Lançar gasto" abre a folha com Despesa marcada', async () => {
    const db = await novoBanco();
    await comConta(db);
    const user = userEvent.setup();
    render(<App db={db} motor={null} />);
    await within(await screen.findByRole('region', { name: 'Disponível até o fim do mês' })).findByText(reais(100000));
    await user.click(within(cartao()).getByRole('button', { name: 'Lançar gasto' }));
    const folha = await screen.findByRole('dialog', { name: 'Novo lançamento' });
    expect(within(folha).getByRole('radio', { name: 'Despesa' })).toBeChecked();
  });

  test('"Confirmar" tira a ocorrência da lista', async () => {
    const db = await novoBanco();
    const conta = await comConta(db);
    await repositoriosFinancas(db).recorrencias.criar({
      tipo: 'despesa', valor: 150000, descricao: 'Aluguel', contaId: conta.id, frequencia: 'mensal', inicio: hojeISO(), geraDesde: hojeISO(),
    } as never);
    const user = userEvent.setup();
    render(<App db={db} motor={null} />);
    const c = await screen.findByRole('region', { name: 'Disponível até o fim do mês' });
    await user.click(await within(c).findByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(within(cartao()).queryByText('Aluguel')).not.toBeInTheDocument());
    expect(within(cartao()).queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
  });

  test('com Finanças oculta, o cartão não aparece', async () => {
    const db = await novoBanco();
    await comConta(db);
    await salvarPreferencias(db, { areasOcultas: ['financas'] });
    render(<App db={db} motor={null} />);
    await screen.findByText('Um dia livre também faz parte da agenda.');
    expect(screen.queryByRole('region', { name: 'Disponível até o fim do mês' })).not.toBeInTheDocument();
  });
});

test('tocar num dia da semana abre a agenda daquele dia', async () => {
  const user = userEvent.setup();
  render(<App db={await novoBanco()} motor={null} />);
  await screen.findByRole('region', { name: 'Agenda de hoje' });
  const dias = screen.getAllByRole('button', { pressed: false }).filter((b) => b.closest('.semana-dias'));
  await user.click(dias[0]);
  expect(dias[0]).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('region', { name: 'Agenda de hoje' })).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: /^Agenda de / })).toBeInTheDocument();
});
