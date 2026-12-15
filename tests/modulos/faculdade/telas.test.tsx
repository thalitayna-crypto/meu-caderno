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

  const cartao = await screen.findByRole('link', { name: /Física II/ });
  expect(cartao).toHaveTextContent('Prof. Bruno');
  expect(cartao).toHaveTextContent('Qua 10:00–11:40');
  expect(cartao).toHaveTextContent('Sem notas ainda');
});

test('visão geral: próximas entregas com a atrasada marcada e a média de cada disciplina', async () => {
  const db = await bancoPronto();
  await comCalculo(db);
  await abrir(db);
  const entregas = await screen.findByRole('region', { name: 'Próximas entregas' });
  const itens = within(entregas).getAllByRole('listitem');
  expect(itens.map((i) => i.textContent)).toEqual([
    expect.stringMatching(/Atrasada.*Lista 3.*Cálculo I/),
    expect.stringMatching(/P2.*Cálculo I/),
  ]);
  expect(screen.getByRole('link', { name: /Cálculo I/ })).toHaveTextContent('Média 8,0');
  expect(screen.getByRole('link', { name: /Cálculo I/ })).toHaveTextContent('2 de 15 faltas');
});

test('página da disciplina: marcar falta, lançar nota e ver a média mudar', async () => {
  const db = await bancoPronto();
  const calc = await comCalculo(db);
  const user = await abrir(db);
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
  await user.click(await screen.findByRole('link', { name: /Cálculo I/ }));
  await user.click(await screen.findByRole('button', { name: 'Editar disciplina' }));
  const folha = await screen.findByRole('dialog', { name: 'Editar disciplina' });
  await user.click(within(folha).getByRole('checkbox', { name: /Arquivada/ }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(screen.getByRole('link', { name: '← Faculdade' }));
  const arquivadas = await screen.findByText('Arquivadas (1)');
  expect(arquivadas).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Próximas entregas' })).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Próximas entregas' })).getByText('Nenhuma entrega pendente.')).toBeInTheDocument();
});
