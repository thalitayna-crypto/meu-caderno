import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import { repositoriosFaculdade } from '../../../src/modulos/faculdade/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO, somarDias } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

beforeEach(() => { window.location.hash = '#/faculdade'; });

const hoje = hojeISO();

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Faculdade', level: 1 });
  return user;
}

async function aba(user: ReturnType<typeof userEvent.setup>, nome: string) {
  await user.click(within(screen.getByRole('navigation', { name: 'Seções da Faculdade' })).getByRole('link', { name: nome }));
}

async function comCalculo(db: Banco) {
  const { disciplinas, avaliacoes } = repositoriosFaculdade(db);
  const calc = await disciplinas.criar({
    nome: 'Cálculo I', professor: 'Prof. Ana', horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40', sala: 'B12' }],
    mediaMinima: 6, faltas: 2, limiteFaltas: 15, arquivada: false,
  });
  await avaliacoes.criar({ disciplinaId: calc.id, titulo: 'P1', tipo: 'prova', data: somarDias(hoje, -20), peso: 2, nota: 8, notaMaxima: 10, entregue: false });
  await avaliacoes.criar({ disciplinaId: calc.id, titulo: 'Lista 3', tipo: 'atividade', data: somarDias(hoje, -1), peso: 1, notaMaxima: 10, entregue: false });
  await avaliacoes.criar({ disciplinaId: calc.id, titulo: 'P2', tipo: 'prova', data: somarDias(hoje, 5), peso: 2, notaMaxima: 10, entregue: false });
  return calc;
}

test('sem disciplinas, convida a cadastrar a primeira com um botão no próprio cartão', async () => {
  const user = await abrir(await bancoPronto());
  expect(screen.getByText('Cadastre suas disciplinas para ver aulas, provas e médias juntas.')).toBeInTheDocument();
  expect(screen.queryByText('Esta área chega numa próxima etapa.')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Cadastrar disciplina' }));
  expect(await screen.findByRole('dialog', { name: 'Nova disciplina' })).toBeInTheDocument();
});

test('cadastra uma disciplina com horário e ela aparece na lista', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Nova disciplina' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova disciplina' });
  await user.type(within(folha).getByLabelText('Nome'), 'Física II');
  await user.type(within(folha).getByLabelText('Professor (opcional)'), 'Prof. Bruno');
  await user.click(within(folha).getByRole('button', { name: 'Adicionar horário' }));
  await user.selectOptions(within(folha).getByLabelText('Dia do horário 1'), '3');
  await user.type(within(folha).getByLabelText('Início do horário 1'), '10:00');
  await user.type(within(folha).getByLabelText('Fim do horário 1'), '11:40');
  await user.type(within(folha).getByLabelText('Sala do horário 1 (opcional)'), 'Lab 2');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  await aba(user, 'Disciplinas');
  const cartao = await screen.findByRole('link', { name: /Física II/ });
  expect(cartao).toHaveTextContent('Prof. Bruno');
  expect(cartao).toHaveTextContent('Qua 10:00–11:40');
  expect(cartao).toHaveTextContent('Sem notas ainda');
});

test('resumo: próximas provas, tarefas com lembrete e a média com quanto falta', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  const user = await abrir(db);
  const provas = await screen.findByRole('region', { name: 'Próximas provas' });
  expect(within(provas).getByText('Prova: P2')).toBeInTheDocument();
  expect(within(provas).getByText('Faltam 5 dias')).toBeInTheDocument();
  const tarefas = screen.getByRole('region', { name: 'Tarefas pendentes' });
  expect(within(tarefas).getByText('Atividade: Lista 3')).toBeInTheDocument();
  expect(within(tarefas).getByText('Atrasada há 1 dia')).toBeInTheDocument();
  const media = screen.getByRole('region', { name: 'Média geral' });
  expect(within(media).getByRole('img', { name: 'Média geral 8,0' })).toBeInTheDocument();
  // (8×2 + x×3) / 5 ≥ 6 → x ≥ 4,67
  expect(within(media).getByText('precisa de 4,7 nas próximas')).toBeInTheDocument();

  await aba(user, 'Disciplinas');
  const cartao = await screen.findByRole('link', { name: /Cálculo I/ });
  expect(cartao).toHaveTextContent('Média 8,0');
  expect(cartao).toHaveTextContent('2 de 15 faltas');
  expect(cartao).toHaveTextContent('Atrasada');
});

test('página da disciplina: marcar falta, lançar nota e ver a média mudar', async () => {
  const db = await bancoPronto();
  const calc = await comCalculo(db);
  const user = await abrir(db);
  await aba(user, 'Disciplinas');
  await user.click(await screen.findByRole('link', { name: /Cálculo I/ }));
  expect(await screen.findByRole('heading', { name: 'Cálculo I', level: 1 })).toBeInTheDocument();
  expect(screen.getByText('Seg 08:00–09:40 · B12')).toBeInTheDocument();

  const faltas = screen.getByRole('region', { name: 'Faltas' });
  await user.click(within(faltas).getByRole('button', { name: 'Marcar uma falta' }));
  expect(await within(faltas).findByText('3')).toBeInTheDocument();
  expect(within(faltas).getByText('Pode faltar mais 12.')).toBeInTheDocument();
  expect((await repositoriosFaculdade(db).disciplinas.obter(calc.id))!.faltas).toBe(3);

  await user.click(screen.getByRole('button', { name: /P2/ }));
  const folha = await screen.findByRole('dialog', { name: 'Editar avaliação' });
  await user.type(within(folha).getByLabelText('Nota (opcional)'), '5');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  // (8×2 + 5×2) / 4 = 6,5
  expect(await within(screen.getByRole('region', { name: 'Média' })).findByText('6,5')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Média' })).getByText('Na média: para passar, 6,0.')).toBeInTheDocument();
});

test('nova avaliação na página da disciplina, com nota inválida recusada', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  const user = await abrir(db);
  await aba(user, 'Disciplinas');
  await user.click(await screen.findByRole('link', { name: /Cálculo I/ }));
  await user.click(await screen.findByRole('button', { name: 'Nova avaliação' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova avaliação' });
  await user.click(within(folha).getByRole('radio', { name: 'Trabalho' }));
  await user.type(within(folha).getByLabelText('Nome'), 'Relatório');
  await user.type(within(folha).getByLabelText('Nota (opcional)'), '12');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(within(folha).getByRole('alert')).toHaveTextContent('A nota vai de 0 a 10.');
  await user.clear(within(folha).getByLabelText('Nota (opcional)'));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByRole('button', { name: /Trabalho: Relatório/ })).toBeInTheDocument();
});

test('arquivar a disciplina tira ela da lista principal', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  const user = await abrir(db);
  await aba(user, 'Disciplinas');
  await user.click(await screen.findByRole('link', { name: /Cálculo I/ }));
  await user.click(await screen.findByRole('button', { name: 'Editar disciplina' }));
  const folha = await screen.findByRole('dialog', { name: 'Editar disciplina' });
  await user.click(within(folha).getByRole('checkbox', { name: /Concluída/ }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(screen.getByRole('link', { name: '← Faculdade' }));
  expect(await screen.findByText('Concluídas (1)')).toBeInTheDocument();
  expect(screen.getByText('Nenhuma disciplina em curso. Que tal cadastrar a primeira?')).toBeInTheDocument();
  await aba(user, 'Tarefas');
  expect(await screen.findByText('Cadastre uma disciplina para anotar tarefas.')).toBeInTheDocument();
});

test('datas do semestre: barra do período e carga horária', async () => {
  const db = await bancoPronto();
  const { disciplinas } = repositoriosFaculdade(db);
  await disciplinas.criar({ nome: 'Ética', modalidade: 'online', cargaHoraria: 60, horarios: [], mediaMinima: 6, faltas: 0, arquivada: false });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Definir datas do semestre' }));
  const folha = await screen.findByRole('dialog', { name: 'Datas do semestre' });
  await user.type(within(folha).getByLabelText('Nome (opcional)'), '2026.2');
  await user.type(within(folha).getByLabelText('Começo'), somarDias(hoje, -30));
  await user.type(within(folha).getByLabelText('Fim'), somarDias(hoje, 30));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const semestre = await screen.findByRole('region', { name: 'Semestre' });
  expect(await within(semestre).findByRole('heading', { name: 'Semestre 2026.2' })).toBeInTheDocument();
  expect(within(semestre).getByRole('progressbar', { name: 'Período letivo' })).toHaveAttribute('aria-valuenow', '50');
  expect(semestre).toHaveTextContent('faltam 30 dias');
  expect(semestre).toHaveTextContent('30 de 60 h de carga horária');
});

test('tarefas: filtrar atrasadas e marcar como entregue', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  const user = await abrir(db);
  await aba(user, 'Tarefas');
  await user.click(await screen.findByRole('radio', { name: 'Atrasadas' }));
  const lista = screen.getByRole('region', { name: 'Tarefas' });
  expect(within(lista).getByText('Atividade: Lista 3')).toBeInTheDocument();
  await user.click(within(lista).getByRole('button', { name: 'Marcar Lista 3 como entregue' }));
  expect(await within(lista).findByText('Nenhuma tarefa atrasada. Muito bem!')).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: 'Entregues' }));
  expect(await within(lista).findByRole('button', { name: 'Desmarcar Lista 3 como entregue' })).toHaveAttribute('aria-pressed', 'true');
});

test('disciplina híbrida: os dois questionários do AVA com prazo no calendário', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Cadastrar disciplina' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova disciplina' });
  await user.type(within(folha).getByLabelText('Nome'), 'Sociologia');
  await user.click(within(folha).getByRole('radio', { name: 'Híbrida' }));
  expect(within(folha).getByText('Aulas e 2 questionários do AVA, que somam até 2 pontos na média.')).toBeInTheDocument();
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  await aba(user, 'Disciplinas');
  await user.click(await screen.findByRole('link', { name: /Sociologia/ }));
  const ava = await screen.findByRole('region', { name: 'Questionários do AVA' });
  await user.click(within(ava).getByRole('button', { name: 'Definir prazo do Questionário 1' }));
  const q = await screen.findByRole('dialog', { name: 'Novo questionário' });
  expect(within(q).getByLabelText('Nome')).toHaveValue('Questionário 1');
  expect(within(q).getByLabelText('Hora (opcional)')).toHaveValue('23:59');
  expect(within(q).getByRole('checkbox', { name: /Ponto extra/ })).toBeChecked();
  await user.click(within(q).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await within(ava).findByRole('button', { name: 'Abrir Questionário 1' })).toBeInTheDocument();
  expect(within(ava).getByRole('button', { name: 'Definir prazo do Questionário 2' })).toBeInTheDocument();
});

test('aulas de hoje: marcar falta conta no contador de faltas', async () => {
  const db = await bancoPronto();
  const diaSemana = new Date(`${hoje}T12:00:00Z`).getUTCDay();
  const { disciplinas } = repositoriosFaculdade(db);
  const d = await disciplinas.criar({ nome: 'Química', horarios: [{ diaSemana, inicio: '07:00', fim: '08:00' }], mediaMinima: 6, faltas: 2, limiteFaltas: 10, arquivada: false });
  const user = await abrir(db);
  const aulas = await screen.findByRole('region', { name: 'Aulas de hoje' });
  await user.click(within(aulas).getByRole('button', { name: 'Faltei em Química às 07:00' }));
  await waitFor(async () => expect((await disciplinas.obter(d.id))!.faltas).toBe(3));
  expect(await within(aulas).findByRole('button', { name: 'Faltei em Química às 07:00' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(aulas).getByRole('button', { name: 'Presente em Química às 07:00' }));
  await waitFor(async () => expect((await disciplinas.obter(d.id))!.faltas).toBe(2));
});

test('provas: o que estudar e pontos já garantidos', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  const user = await abrir(db);
  await aba(user, 'Provas');
  await user.click(await screen.findByRole('button', { name: 'Nova prova' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova prova' });
  await user.type(within(folha).getByLabelText('Nome'), 'P3');
  await user.type(within(folha).getByLabelText('Pontos já garantidos (opcional)'), '2');
  await user.type(within(folha).getByLabelText('O que estudar (opcional)'), 'Integrais');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const proximas = screen.getByRole('region', { name: 'Próximas provas' });
  expect(await within(proximas).findByText('2 pontos garantidos')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Provas feitas' })).getByText('Prova: P1')).toBeInTheDocument();
});

test('ideias de TCC', async () => {
  const user = await abrir(await bancoPronto());
  await aba(user, 'Ideias');
  await user.click(await screen.findByRole('button', { name: 'Anotar a primeira ideia' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova ideia' });
  await user.type(within(folha).getByLabelText('Título'), 'App para estudar');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(await screen.findByRole('button', { name: /TCC.*App para estudar/ })).toBeInTheDocument();
});
