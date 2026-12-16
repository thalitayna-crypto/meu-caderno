import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import { repositorioCompromissos } from '../../../src/modulos/calendario/repositorio';
import type { Cargo } from '../../../src/modulos/trabalho/modelo';
import { repositorioItens, salvarPerfil } from '../../../src/modulos/trabalho/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

beforeEach(() => { window.location.hash = '#/trabalho'; });
const hoje = hojeISO();
type Usuario = ReturnType<typeof userEvent.setup>;

async function abrir(db: Banco) {
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Trabalho', level: 1 });
  return user;
}
async function comPerfil(cargo: Cargo = 'apoio') {
  const db = await bancoPronto();
  await salvarPerfil(db, { escola: 'Escola Teste', setor: 'infantil', cargo, turno: 'tarde', entrada: '13:00', saida: '17:30', dias: [0, 1, 2, 3, 4, 5, 6] });
  return db;
}
const abas = () => within(screen.getByRole('navigation', { name: 'Seções do Trabalho' }));
async function aba(user: Usuario, nome: string) { await user.click(abas().getByRole('link', { name: nome })); }
async function salvarFolha(user: Usuario, folha: HTMLElement) {
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

test('primeira vez: o perfil de trabalho escolhe as seções', async () => {
  const user = await abrir(await bancoPronto());
  const perfil = screen.getByRole('region', { name: 'Perfil de trabalho' });
  await user.type(within(perfil).getByLabelText('Escola (opcional)'), 'Escola Teste');
  expect(within(perfil).getByRole('radio', { name: 'Auxiliar de apoio' })).toBeChecked();
  expect(within(perfil).getByRole('radio', { name: 'Tarde' })).toBeChecked();
  await user.click(within(perfil).getByRole('button', { name: 'Começar' }));
  expect(await screen.findByText('Escola Teste · Auxiliar de apoio · Educação Infantil · Tarde, 13:00–17:30')).toBeInTheDocument();
  expect(abas().getAllByRole('link').map((l) => l.textContent)).toEqual(['Início', 'Calendário', 'Demandas e prazos', 'Pais', 'Criança', 'Diário', 'Anotações', 'Contatos']);
});

test('trocar o cargo troca as abas sem perder os dados', async () => {
  const db = await comPerfil('apoio');
  await repositorioItens(db).criar({ tipo: 'lembrete', texto: 'Mandar fralda', dia: hoje, comunicado: false });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Editar perfil de trabalho' }));
  let folha = await screen.findByRole('dialog', { name: 'Perfil de trabalho' });
  await user.click(within(folha).getByRole('radio', { name: 'Auxiliar de sala' }));
  await salvarFolha(user, folha);
  expect(abas().getByRole('link', { name: 'Projetos' })).toBeInTheDocument();
  expect(abas().getByRole('link', { name: 'Brincadeiras e atividades' })).toBeInTheDocument();
  expect(abas().queryByRole('link', { name: 'Pais' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Editar perfil de trabalho' }));
  folha = await screen.findByRole('dialog', { name: 'Perfil de trabalho' });
  await user.click(within(folha).getByRole('radio', { name: 'Auxiliar de apoio' }));
  await salvarFolha(user, folha);
  await aba(user, 'Pais');
  expect(await screen.findByText('Mandar fralda')).toBeInTheDocument();
});

test('lembretes para os pais: aviso no início e marcar como comunicado', async () => {
  const db = await comPerfil();
  await repositorioItens(db).criar({ tipo: 'lembrete', texto: 'Mandar troca de roupa', dia: hoje, comunicado: false });
  const user = await abrir(db);
  expect(await screen.findByRole('link', { name: 'Você tem 1 lembrete para os pais hoje' })).toBeInTheDocument();
  await aba(user, 'Pais');
  const pendentes = await screen.findByRole('region', { name: 'Para comunicar' });
  await user.click(within(pendentes).getByRole('button', { name: 'Comunicado: Mandar troca de roupa' }));
  expect(await within(pendentes).findByText('Nenhum lembrete pendente para os pais.')).toBeInTheDocument();
  expect(screen.getByText('Já comunicados (1)')).toBeInTheDocument();
});

test('calendário do trabalho: vários eventos seguidos e só o que é do trabalho no dia', async () => {
  const db = await comPerfil();
  await repositorioCompromissos(db).criar({ titulo: 'Dentista', dia: hoje, repeticao: 'nao' });
  const user = await abrir(db);
  await aba(user, 'Calendário');
  await user.click(await screen.findByRole('button', { name: 'Novo evento da escola' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo evento da escola' });
  await user.type(within(folha).getByLabelText('Evento'), 'Reunião de pais');
  await user.click(within(folha).getByRole('button', { name: 'Salvar e adicionar outro' }));
  expect(await within(folha).findByText('1 evento salvo. Pode continuar.')).toBeInTheDocument();
  await user.type(within(folha).getByLabelText('Evento'), 'Festa de Natal');
  await salvarFolha(user, folha);
  const painel = screen.getByRole('region', { name: /^Trabalho em / });
  expect(within(painel).getByText('Reunião de pais')).toBeInTheDocument();
  expect(within(painel).getByText('Festa de Natal')).toBeInTheDocument();
  expect(within(painel).queryByText('Dentista')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /, 2 itens$/ })).toHaveAttribute('aria-current', 'date');
});

test('final do expediente: concluir a demanda de hoje e escrever o registro do dia', async () => {
  const db = await comPerfil();
  await repositorioItens(db).criar({ tipo: 'tarefa', titulo: 'Entregar relatório', dia: hoje, prioridade: 'alta', status: 'a-fazer', relatorio: true });
  const user = await abrir(db);
  await user.click(await screen.findByRole('button', { name: 'Final do expediente' }));
  const folha = await screen.findByRole('dialog', { name: 'Antes de sair' });
  await user.click(within(folha).getByRole('button', { name: 'Concluir Entregar relatório' }));
  expect(await within(folha).findByRole('button', { name: 'Reabrir Entregar relatório' })).toHaveAttribute('aria-pressed', 'true');
  await user.type(within(folha).getByLabelText('O que aconteceu no turno?'), 'Participou da roda de música.');
  await user.click(within(folha).getByRole('checkbox', { name: 'Positivo' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar registro' }));
  expect(await within(folha).findByText('Registro salvo')).toBeInTheDocument();
  await user.click(within(folha).getByRole('button', { name: 'Pronto, até amanhã' }));
  await aba(user, 'Diário');
  expect(await screen.findByLabelText('Como foi o turno de hoje?')).toHaveValue('Participou da roda de música.');
});

test('contatos: ligar e WhatsApp; responsáveis aparecem na aba Pais', async () => {
  const db = await comPerfil();
  await repositorioItens(db).criar({ tipo: 'contato', nome: 'Mãe da Ana', papel: 'Responsável', telefone: '(11) 98765-4321' });
  const user = await abrir(db);
  await aba(user, 'Contatos');
  expect(await screen.findByRole('link', { name: 'WhatsApp de Mãe da Ana' })).toHaveAttribute('href', 'https://wa.me/5511987654321');
  expect(screen.getByRole('link', { name: 'Ligar para Mãe da Ana' })).toHaveAttribute('href', 'tel:11987654321');
  await aba(user, 'Pais');
  expect(await within(screen.getByRole('region', { name: 'Responsáveis' })).findByText('Mãe da Ana')).toBeInTheDocument();
});

test('perfil da criança aparece recolhido no início', async () => {
  const user = await abrir(await comPerfil());
  await aba(user, 'Criança');
  await user.click(await screen.findByRole('button', { name: 'Criar perfil da criança' }));
  const folha = await screen.findByRole('dialog', { name: 'Perfil da criança' });
  await user.type(within(folha).getByLabelText('Primeiro nome ou apelido'), 'Ana');
  await user.type(within(folha).getByLabelText('Do que gosta (opcional)'), 'Música');
  await salvarFolha(user, folha);
  expect(await screen.findByRole('heading', { name: 'Ana' })).toBeInTheDocument();
  await aba(user, 'Início');
  expect(await screen.findByText('Música')).toBeInTheDocument();
});

test('sala: projeto com etapas e materiais para repor', async () => {
  const user = await abrir(await comPerfil('sala'));
  await aba(user, 'Projetos');
  await user.click(await screen.findByRole('button', { name: 'Novo projeto' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo projeto' });
  await user.type(within(folha).getByLabelText('Projeto'), 'Horta');
  await user.click(within(folha).getByRole('button', { name: 'Adicionar etapa' }));
  await user.type(within(folha).getByLabelText('Etapa 1'), 'Comprar sementes');
  await user.click(within(folha).getByRole('button', { name: 'Adicionar etapa' }));
  await user.type(within(folha).getByLabelText('Etapa 2'), 'Plantar');
  await salvarFolha(user, folha);
  await user.click(await screen.findByRole('button', { name: 'Concluir etapa Comprar sementes' }));
  await waitFor(() => expect(screen.getByRole('progressbar', { name: 'Progresso de Horta' })).toHaveAttribute('aria-valuenow', '50'));

  await aba(user, 'Materiais');
  await user.type(await screen.findByLabelText('Separar ou repor'), 'Cola branca');
  await user.click(screen.getByRole('button', { name: 'Adicionar' }));
  await user.click(await screen.findByRole('button', { name: 'Separei Cola branca' }));
  expect(await screen.findByRole('button', { name: 'Desmarcar Cola branca' })).toHaveAttribute('aria-pressed', 'true');
}, 15000);

test('a logo da escola aparece no cabeçalho só quando a escola é o CESF', async () => {
  const db = await comPerfil();
  const user = await abrir(db);
  expect(screen.queryByRole('img', { name: 'Logo do Centro Educacional São Francisco' })).not.toBeInTheDocument();
  await user.click(await screen.findByRole('button', { name: 'Editar perfil de trabalho' }));
  const folha = await screen.findByRole('dialog', { name: 'Perfil de trabalho' });
  const escola = within(folha).getByLabelText('Escola (opcional)');
  await user.clear(escola);
  await user.type(escola, 'CESF');
  await salvarFolha(user, folha);
  expect(await screen.findByRole('img', { name: 'Logo do Centro Educacional São Francisco' })).toBeInTheDocument();
});
