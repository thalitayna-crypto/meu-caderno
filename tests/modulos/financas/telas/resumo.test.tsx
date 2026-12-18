import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../../src/App';
import { garantirCategoriasIniciais } from '../../../../src/modulos/financas/nucleo/categoriasIniciais';
import { repositoriosFinancas } from '../../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../../src/nucleo/banco/banco';
import { formatarMes, hojeISO, mesDe, primeiroDiaDoMes, somarDias, somarMeses } from '../../../../src/nucleo/datas';
import { formatarReais } from '../../../../src/nucleo/dinheiro';
import { bancoPronto } from '../../../ajudantes';

beforeEach(() => { window.location.hash = '#/financas'; });

const hoje = hojeISO();
const mesAtual = mesDe(hoje);
const mesPassado = somarMeses(mesAtual, -1);
const nomeMesPassado = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(`${mesPassado}-01T12:00:00Z`));

/** Conta com R$ 1.000,00; neste mês R$ 3.000,00 de receita e R$ 500,00 no mercado; no mês passado R$ 400,00 de despesa. */
async function comDados(): Promise<{ db: Banco; contaId: string }> {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const { contas, movimentacoes } = repositoriosFinancas(db);
  const conta = await contas.criar({
    nome: 'Nubank', tipo: 'corrente', saldoInicial: 100000, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0,
  });
  const mov = (tipo: 'receita' | 'despesa', valor: number, data: string, categoriaId?: string) =>
    movimentacoes.criar({ tipo, valor, data, descricao: '', contaId: conta.id, categoriaId, situacao: 'efetivada' });
  await mov('receita', 300000, hoje, 'cat:salario');
  await mov('despesa', 50000, hoje, 'cat:mercado');
  await mov('despesa', 40000, primeiroDiaDoMes(mesPassado));
  return { db, contaId: conta.id };
}

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: formatarMes(mesAtual) });
  return user;
}

// A Testing Library troca o espaço não separável do Intl por espaço comum.
const reais = (centavos: number) => formatarReais(centavos).replace(/\s/g, ' ');
const bloco = (nome: string) => screen.getByRole('region', { name: nome });
/** O valor grande do saldo (o bloco também traz o disponível e a previsão, que podem ter o mesmo valor). */
const saldoGrande = async (centavos: number) =>
  waitFor(() => expect(bloco('Saldo total').querySelector('.resumo-valor-grande')).toHaveTextContent(reais(centavos)));

test('mostra o saldo total e as receitas e despesas do mês com a comparação', async () => {
  const { db } = await comDados();
  await abrir(db);
  await saldoGrande(310000);
  const mes = bloco('Receitas e despesas do mês');
  expect(within(mes).getByText(reais(300000))).toBeInTheDocument();
  expect(within(mes).getByText(reais(50000))).toBeInTheDocument();
  expect(within(mes).getByText(`${reais(10000)} a mais (+25%) que no mesmo período de ${nomeMesPassado}`)).toBeInTheDocument();
  expect(within(mes).getByText(`${reais(0)} no mesmo período de ${nomeMesPassado}`)).toBeInTheDocument();
  expect(screen.getByText('Disponível até o fim do mês')).toBeInTheDocument();
  expect(screen.getByText('Previsão do saldo total no fim do mês')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: `Gastos por categoria: Alimentação ${formatarReais(50000)}` })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /^Receitas e despesas nos últimos 6 meses/ })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /^Evolução do saldo/ })).toBeInTheDocument();
});

test('lançar uma despesa pela folha muda os números e o gráfico de categorias', async () => {
  const { db } = await comDados();
  const user = await abrir(db);
  await user.click(screen.getByRole('button', { name: 'Lançar' }));
  const folha = await screen.findByRole('dialog');
  await user.type(within(folha).getByLabelText('Valor'), '20');
  await user.click(await within(folha).findByRole('radio', { name: 'Mercado' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await saldoGrande(308000);
  expect(within(bloco('Receitas e despesas do mês')).getByText(reais(52000))).toBeInTheDocument();
  expect(screen.getByRole('img', { name: `Gastos por categoria: Alimentação ${formatarReais(52000)}` })).toBeInTheDocument();
});

test('voltar um mês troca o título e esconde o que só vale para o mês atual', async () => {
  const { db } = await comDados();
  const user = await abrir(db);
  const proximo = screen.getByRole('button', { name: 'Próximo mês' });
  expect(proximo).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
  expect(await screen.findByRole('heading', { name: formatarMes(mesPassado) })).toBeInTheDocument();
  expect(screen.queryByText('Disponível até o fim do mês')).not.toBeInTheDocument();
  expect(screen.queryByText('Previsão do saldo total no fim do mês')).not.toBeInTheDocument();
  expect(within(bloco('Receitas e despesas do mês')).getByText(reais(40000))).toBeInTheDocument();
  expect(proximo).toBeEnabled();
  await user.click(proximo);
  expect(await screen.findByRole('heading', { name: formatarMes(mesAtual) })).toBeInTheDocument();
  expect(proximo).toBeDisabled();
});

test('uma ocorrência atrasada aparece em "Atrasadas" e a de hoje em "A confirmar"', async () => {
  const { db, contaId } = await comDados();
  const { recorrencias } = repositoriosFinancas(db);
  const passado = somarDias(hoje, -3);
  await recorrencias.criar({ tipo: 'despesa', valor: 9900, descricao: 'Internet', contaId, frequencia: 'mensal', inicio: passado, geraDesde: passado });
  await recorrencias.criar({ tipo: 'despesa', valor: 5000, descricao: 'Academia', contaId, frequencia: 'mensal', inicio: hoje, geraDesde: hoje });
  await abrir(db);
  const atrasadas = await screen.findByRole('region', { name: 'Atrasadas' });
  expect(within(atrasadas).getByText('Internet')).toBeInTheDocument();
  expect(within(atrasadas).queryByText('Academia')).not.toBeInTheDocument();
  const aConfirmar = bloco('A confirmar');
  expect(within(aConfirmar).getByText('Academia')).toBeInTheDocument();
  expect(within(aConfirmar).queryByText('Internet')).not.toBeInTheDocument();
});

test('sem contas mostra o estado vazio com o link "Cadastrar conta"', async () => {
  const db = await bancoPronto();
  render(<App db={db} motor={null} />);
  const link = await screen.findByRole('link', { name: 'Cadastrar conta' });
  expect(link).toHaveAttribute('href', '#/financas/contas');
});

const nomeMesAtual = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(`${mesAtual}-01T12:00:00Z`));
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const balao = () => document.querySelector('.narrador-balao') as HTMLElement;

test('o droide conta o mês atual acima do saldo', async () => {
  const { db } = await comDados();
  await abrir(db);
  expect(await screen.findByText('Bip-bup!')).toBeInTheDocument();
  expect(balao()).toHaveTextContent(
    `Bip-bup! ${maiuscula(nomeMesAtual)} vai fechar no azul: devem sobrar ${reais(250000)}. Até agora, o que mais pesou foi Alimentação.`,
  );
  const saldo = screen.getByRole('heading', { name: 'Saldo total' });
  expect(balao().compareDocumentPosition(saldo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('a frase muda com o mês', async () => {
  const { db } = await comDados();
  const user = await abrir(db);
  await user.click(screen.getByRole('button', { name: 'Mês anterior' }));
  expect(await screen.findByText('Bip… bup?')).toBeInTheDocument();
  expect(balao()).toHaveTextContent(`Bip… bup? ${maiuscula(nomeMesPassado)} fechou no vermelho: faltaram ${reais(40000)}. Mês novo, chance nova.`);
});

test('o droide do narrador é decorativo', async () => {
  const { db } = await comDados();
  await abrir(db);
  await screen.findByText('Bip-bup!');
  const droide = document.querySelector('.narrador [data-mascote="droide"]');
  expect(droide).toHaveAttribute('aria-hidden', 'true');
  expect(droide).toHaveAttribute('data-humor', 'feliz');
});

test('no balão, só o valor fica numa linha só', async () => {
  const { db } = await comDados();
  await abrir(db);
  await screen.findByText('Bip-bup!');
  const naoQuebra = [...balao().querySelectorAll('.narrador-valor')].map((e) => e.textContent!.replace(/\s/g, ' '));
  expect(naoQuebra).toEqual([reais(250000)]);
});

/** Espera até a categoria ter a cor pedida (o banco muda fora do React). */
async function esperarCor(db: Banco, id: string, cor: string) {
  for (let i = 0; i < 40; i++) {
    if ((await db.table('categorias').get(id))?.cor === cor) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`${id} não ficou ${cor}: está ${(await db.table('categorias').get(id))?.cor}`);
}

test('categoria com cor antiga que chega pela sincronização é repintada sem reabrir o app', async () => {
  const { db } = await comDados();
  await abrir(db);
  await esperarCor(db, 'cat:mercado', '#3F6E9E');
  // Como faz a sincronização ao incorporar: grava direto, com carimbo novo de outro aparelho.
  const tabela = db.table('categorias');
  await tabela.put({ ...(await tabela.get('cat:mercado')), cor: '#e46f8e', atualizadoEm: '2030-01-01T00:00:00.000Z', aparelho: 'outro' });
  await esperarCor(db, 'cat:mercado', '#3F6E9E');
  expect((await tabela.get('cat:mercado')).atualizadoEm).toBe('2030-01-01T00:00:00.000Z');
});
