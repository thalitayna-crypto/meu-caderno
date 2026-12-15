import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import { repositorioCompromissos } from '../../../src/modulos/calendario/repositorio';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { formatarDiaLongo, formatarMes, hojeISO, mesDe, somarDias, somarMeses } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

beforeEach(() => { window.location.hash = '#/calendario'; });

const hoje = hojeISO();
const numero = (dia: string) => String(Number(dia.slice(8)));

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Calendário', level: 1 });
  await screen.findByRole('heading', { name: formatarMes(mesDe(hoje)) });
  return user;
}
const painel = () => screen.getByRole('region', { name: /^Compromissos de/ });
const diaNaGrade = (dia: string) => screen.getByRole('button', { name: new RegExp(`^${numero(dia)} de .*${dia.slice(0, 4)}`) });

test('abre no mês atual com hoje escolhido e o dia vazio', async () => {
  await abrir(await bancoPronto());
  expect(diaNaGrade(hoje)).toHaveAttribute('aria-pressed', 'true');
  expect(diaNaGrade(hoje)).toHaveAttribute('aria-current', 'date');
  expect(within(painel()).getByRole('heading', { name: formatarDiaLongo(hoje) })).toBeInTheDocument();
  expect(within(painel()).getByText('Nada marcado neste dia.')).toBeInTheDocument();
  for (const link of screen.getAllByRole('link', { name: 'Calendário' })) expect(link).toHaveAttribute('href', '#/calendario');
  expect(screen.queryByText('Esta área chega numa próxima etapa.')).not.toBeInTheDocument();
});

test('cria um compromisso com hora: aparece no dia, marca a grade e chega na tela Hoje', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  await user.click(screen.getByRole('button', { name: 'Novo compromisso' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo compromisso' });
  expect(within(folha).getByLabelText('Dia')).toHaveValue(hoje);
  await user.type(within(folha).getByLabelText('Nome'), 'Dentista');
  await user.click(within(folha).getByRole('checkbox', { name: 'Dia todo' }));
  await user.type(within(folha).getByLabelText('Início'), '09:30');
  await user.type(within(folha).getByLabelText('Local (opcional)'), 'Clínica Sorriso');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  const item = await within(painel()).findByRole('button', { name: /Dentista/ });
  expect(item).toHaveTextContent('09:30');
  expect(item).toHaveTextContent('Clínica Sorriso');
  expect(diaNaGrade(hoje)).toHaveAccessibleName(expect.stringContaining('1 compromisso'));

  await user.click(screen.getAllByRole('link', { name: 'Hoje' })[0]);
  expect(await screen.findByText('Dentista')).toBeInTheDocument();
});

test('sem nome não salva e diz o porquê', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Novo compromisso' }));
  const folha = await screen.findByRole('dialog');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(within(folha).getByRole('alert')).toHaveTextContent('Dê um nome ao compromisso.');
  expect(within(folha).getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true');
});

test('editar, mandar para o Google Agenda e excluir', async () => {
  const db = await bancoPronto();
  await repositorioCompromissos(db).criar({ titulo: 'Aula de inglês', dia: hoje, hora: '19:00', repeticao: 'semanal' });
  const user = await abrir(db);
  await user.click(await within(painel()).findByRole('button', { name: /Aula de inglês/ }));
  const folha = await screen.findByRole('dialog', { name: 'Editar compromisso' });
  expect(within(folha).getByRole('combobox', { name: 'Repetir' })).toHaveValue('semanal');
  const google = within(folha).getByRole('link', { name: /Google Agenda/ });
  expect(google).toHaveAttribute('target', '_blank');
  expect(new URL(google.getAttribute('href')!).searchParams.get('text')).toBe('Aula de inglês');

  const nome = within(folha).getByLabelText('Nome');
  await user.clear(nome);
  await user.type(nome, 'Aula de espanhol');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await within(painel()).findByRole('button', { name: /Aula de espanhol/ })).toBeInTheDocument();

  // A repetição semanal aparece na semana seguinte também.
  const semanaQueVem = somarDias(hoje, 7);
  if (mesDe(semanaQueVem) !== mesDe(hoje)) await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
  await user.click(diaNaGrade(semanaQueVem));
  expect(await within(painel()).findByRole('button', { name: /Aula de espanhol/ })).toBeInTheDocument();

  await user.click(within(painel()).getByRole('button', { name: /Aula de espanhol/ }));
  const edicao = await screen.findByRole('dialog');
  await user.click(within(edicao).getByRole('button', { name: 'Excluir' }));
  await user.click(within(edicao).getByRole('button', { name: 'Excluir de vez' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await within(painel()).findByText('Nada marcado neste dia.')).toBeInTheDocument();
});

test('itens de outras áreas aparecem com link para a área', async () => {
  const db = await bancoPronto();
  const { contas, movimentacoes } = repositoriosFinancas(db);
  const conta = await contas.criar({ nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2020-01-01', noDisponivel: true, arquivada: false, ordem: 0 });
  await movimentacoes.criar({ tipo: 'despesa', valor: 12000, data: hoje, descricao: 'Conta de luz', contaId: conta.id, situacao: 'prevista' });
  await abrir(db);
  const link = await within(painel()).findByRole('link', { name: /Conta de luz/ });
  expect(link).toHaveAttribute('href', '#/financas/movimentacoes');
  expect(link).toHaveTextContent('Finanças');
});

test('navega entre meses e volta para hoje', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
  expect(screen.getByRole('heading', { name: formatarMes(somarMeses(mesDe(hoje), 1)) })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Voltar para hoje' }));
  expect(screen.getByRole('heading', { name: formatarMes(mesDe(hoje)) })).toBeInTheDocument();
  expect(diaNaGrade(hoje)).toHaveAttribute('aria-pressed', 'true');
});
