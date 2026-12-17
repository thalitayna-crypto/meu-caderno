import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import type { ConfigEstagio, Documento, Relatorio } from '../../../src/modulos/estagio/modelo';
import { repositorioEstagio, salvarConfig } from '../../../src/modulos/estagio/repositorios';
import { repositoriosFaculdade } from '../../../src/modulos/faculdade/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO, somarDias } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

async function abrir(db: Banco, hash = '#/estagio') {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Estágio', level: 1 });
  return user;
}
const configurado = async () => {
  const db = await bancoPronto();
  await salvarConfig(db, { estagio: 'III', diasSemana: [0, 1, 2, 3, 4, 5, 6], horasPorDia: 5, inicio: somarDias(hojeISO(), -1), cargaTotal: 60, prazoRelatorioDias: 20 });
  return db;
};

test('primeira vez: escolher o estágio, os dias e a aula obrigatória, e a disciplina aparece na Faculdade', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  expect(screen.getByText(/qual estágio você vai fazer\?/)).toBeInTheDocument();
  await user.click(screen.getByRole('radio', { name: /Estágio III – Gestão Escolar/ }));
  await user.click(screen.getByRole('checkbox', { name: 'Segunda' }));
  await user.click(screen.getByRole('checkbox', { name: 'Quarta' }));
  await user.click(screen.getByRole('radio', { name: '5h' }));
  await user.type(screen.getByLabelText('Data de início'), '2032-03-01');
  expect(screen.getByText(/terminam em/)).toHaveTextContent('quarta, 7 de abril');
  await user.click(screen.getByRole('checkbox', { name: 'Tenho aula obrigatória na faculdade' }));
  await user.selectOptions(screen.getByLabelText('Dia da aula'), '3');
  await user.type(screen.getByLabelText('Começa às'), '18:00');
  await user.type(screen.getByLabelText('Termina às'), '20:00');
  expect(screen.getByText(/a aula cai num dia de estágio/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Começar o estágio' }));

  expect(await screen.findByText('Estágio III – Gestão Escolar · 7º semestre')).toBeInTheDocument();
  expect(await screen.findByRole('img', { name: '0 de 9 documentos concluídos' })).toBeInTheDocument();
  const disc = (await repositoriosFaculdade(db).disciplinas.listar())[0];
  expect(disc).toMatchObject({ nome: 'Estágio III – Gestão Escolar', horarios: [{ diaSemana: 3, inicio: '18:00', fim: '20:00' }] });
}, 20000);

test('documento: "Concluído" só libera com o checklist completo, e o robô comenta', async () => {
  const db = await configurado();
  const user = await abrir(db, '#/estagio/documentos');
  await user.click(await screen.findByRole('button', { name: /Termo de Aceite/ }));
  const folha = await screen.findByRole('dialog', { name: 'Termo de Aceite' });
  expect(within(folha).getByRole('radio', { name: 'Concluído' })).toBeDisabled();
  await user.click(within(folha).getByRole('radio', { name: 'Falta assinatura – Unidade Concedente' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText(/falta a assinatura da Unidade Concedente em Termo de Aceite/)).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Falta assinatura 1' }));
  await user.click(screen.getByRole('button', { name: /Termo de Aceite/ }));
  const de_novo = await screen.findByRole('dialog', { name: 'Termo de Aceite' });
  for (const c of within(de_novo).getAllByRole('checkbox')) await user.click(c);
  await user.click(within(de_novo).getByRole('button', { name: 'Marcar como concluído' }));
  expect(await screen.findByText('Termo de Aceite: concluído! ✓ Um a menos.')).toBeInTheDocument();
  const doc = (await repositorioEstagio(db).listar()).find((i) => i.tipo === 'documento' && i.nome === 'Termo de Aceite') as Documento;
  expect(doc.status).toBe('concluido');
}, 20000);

test('registrar o dia de hoje atualiza as horas', async () => {
  const db = await configurado();
  const user = await abrir(db);
  expect(await screen.findByText('Hoje é dia de estágio')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Registrar o dia' }));
  const folha = await screen.findByRole('dialog');
  await user.type(within(folha).getByLabelText('Entrada'), '07:00');
  await user.type(within(folha).getByLabelText('Saída'), '12:30');
  await user.type(within(folha).getByLabelText('Atividades realizadas'), 'Reunião com a coordenação');
  await user.click(within(folha).getByRole('button', { name: 'Registrar o dia' }));
  expect(await screen.findByText('Registrado: 5h30. Agora são 5h30 de 60h.')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Hoje: 5h30 registradas' })).toBeInTheDocument();
}, 20000);

test('diário de campo: anotar, enviar para o relatório e puxar na hora de escrever a seção', async () => {
  const db = await configurado();
  const user = await abrir(db, '#/estagio/diario');
  await user.type(screen.getByLabelText('O que aconteceu?'), 'A diretora explicou como o conselho escolar decide o uso das verbas.');
  await user.click(screen.getByRole('button', { name: 'Gestão' }));
  await user.click(screen.getByRole('button', { name: 'Guardar anotação' }));
  await user.click(await screen.findByRole('button', { name: 'Enviar para o relatório' }));
  expect(await screen.findByText('No relatório')).toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: 'Relatório final' }));
  await user.click(await screen.findByRole('button', { name: /Seção 2 – Relatório sobre a Gestão Escolar/ }));
  expect(screen.getByText(/bases legais da gestão escolar/)).toBeInTheDocument();
  await user.click(screen.getByText('Puxar do diário de campo (1)'));
  await user.click(screen.getByRole('button', { name: 'Inserir no texto' }));
  expect((screen.getByLabelText(/Texto da seção/) as HTMLTextAreaElement).value).toContain('conselho escolar');
  await user.click(screen.getByRole('checkbox', { name: 'Esta parte está pronta' }));
  await waitFor(async () => {
    const rel = (await repositorioEstagio(db).obter('relatorio-III')) as Relatorio;
    expect(rel.secoes.s2).toMatchObject({ concluida: true, texto: expect.stringContaining('conselho escolar') });
  });
  expect((await repositorioEstagio(db).obter('config')) as ConfigEstagio).toBeTruthy();
}, 20000);

test('anotações gerais ficam fora do diário de campo', async () => {
  const db = await configurado();
  const user = await abrir(db, '#/estagio/anotacoes');
  await user.type(screen.getByLabelText('Anotação'), 'A professora pediu o relatório com 3 planos de aula.');
  await user.click(screen.getByRole('button', { name: 'Orientação da professora' }));
  await user.click(screen.getByRole('button', { name: 'Guardar anotação' }));
  expect(await screen.findByText('A professora pediu o relatório com 3 planos de aula.')).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Diário de campo' }));
  expect(await screen.findByText(/Registre o que aconteceu hoje/)).toBeInTheDocument();
  expect(screen.queryByText('A professora pediu o relatório com 3 planos de aula.')).not.toBeInTheDocument();
}, 20000);

test('chamado do portal: marcar a etapa avança para a próxima, e o relatório mostra a ordem dos anexos', async () => {
  const db = await configurado();
  const user = await abrir(db, '#/estagio/portal');
  expect(screen.getByText('Abrir o chamado e gerar o TCE', { selector: 'strong' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Receber o TCE por e-mail/ }));
  await user.click(screen.getByRole('checkbox', { name: 'TCE recebido por e-mail (com o link)' }));
  await user.click(screen.getByRole('checkbox', { name: 'Anotar a data limite de envio' }));
  expect(await screen.findByText(/Receber o TCE por e-mail: feito!/)).toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: 'Relatório final' }));
  const anexos = within(await screen.findByRole('region', { name: /Ordem dos anexos/ })).getAllByRole('listitem').slice(0, 8).map((li) => li.textContent);
  expect(anexos[0]).toContain('Ficha de frequência individual');
  expect(anexos[2]).toContain('TCE (devidamente assinado e carimbado)');
  expect(anexos[7]).toContain('Projeto de intervenção');
}, 20000);

test('um documento padrão apagado volta ao abrir o Estágio, e a ficha não tem botão de excluir', async () => {
  const db = await configurado();
  const repo = repositorioEstagio(db);
  const aval = (await repo.listar()).find((i) => i.tipo === 'documento' && i.nome === 'Avaliação de Desempenho')!;
  const ordem = (aval as Documento).ordem;
  await repo.excluir(aval.id);
  const user = await abrir(db, '#/estagio/documentos');
  await waitFor(async () => {
    const docs = (await repo.listar()).filter((i) => i.tipo === 'documento') as Documento[];
    expect(docs).toHaveLength(9);
    expect(docs.find((d) => d.nome === 'Avaliação de Desempenho')?.ordem).toBe(ordem);
  });
  await user.click(await screen.findByText('Avaliação de Desempenho'));
  const folha = await screen.findByRole('dialog');
  expect(within(folha).queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument();
}, 20000);
