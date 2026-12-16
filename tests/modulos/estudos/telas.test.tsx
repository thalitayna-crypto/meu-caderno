import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import type { Area, Curso, Projeto, Sessao } from '../../../src/modulos/estudos/modelo';
import { repositorioEstudos } from '../../../src/modulos/estudos/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

const hoje = hojeISO();
type Usuario = ReturnType<typeof userEvent.setup>;

async function abrir(db: Banco, hash = '#/estudos') {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Estudos', level: 1 });
  return user;
}
const abas = () => within(screen.getByRole('navigation', { name: 'Seções de Estudos' }));
async function aba(user: Usuario, nome: string) { await user.click(abas().getByRole('link', { name: nome })); }
const listar = async (db: Banco) => repositorioEstudos(db).listar();

test('sem nada, o robô convida a começar; escolher o hiperfoco cria a área e muda a fala', async () => {
  const db = await bancoPronto();
  const user = await abrir(db);
  expect(screen.getByText('Me conta o que você quer aprender… Eu organizo com você.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Qual vai ser o foco dessa semana\?/ }));
  const folha = await screen.findByRole('dialog', { name: 'Hiperfoco da semana' });
  await user.type(within(folha).getByLabelText('Área'), 'Neurociência');
  await user.type(within(folha).getByLabelText('Novo item'), 'Ler capítulo 1{Enter}');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));

  expect(await screen.findByText('Modo Neurociência ativado! Bora?')).toBeInTheDocument();
  const itens = await listar(db);
  expect(itens.find((i) => i.tipo === 'area')).toMatchObject({ nome: 'Neurociência', nivel: 'hiperfoco' });
  expect(itens.find((i) => i.tipo === 'foco')).toMatchObject({ periodo: 'semana', checklist: [expect.objectContaining({ texto: 'Ler capítulo 1' })] });
  expect(screen.getByRole('checkbox', { name: 'Ler capítulo 1' })).toBeInTheDocument();
}, 15000);

test('registrar estudo pelo botão: tempo, diário e o robô comemora', async () => {
  const db = await bancoPronto();
  await repositorioEstudos(db).criar({ tipo: 'area', nome: 'Educação Especial', cor: '#E0603A', nivel: 'hiperfoco' });
  const user = await abrir(db);
  await user.click(screen.getByRole('button', { name: 'Registrar estudo' }));
  const folha = await screen.findByRole('dialog', { name: 'Registrar estudo' });
  await user.click(within(folha).getByRole('button', { name: '45 min' }));
  await user.selectOptions(within(folha).getByLabelText('Em quê'), 'Educação Especial');
  await user.type(within(folha).getByLabelText('O que estudei'), 'Aula sobre TEA');
  await user.type(within(folha).getByLabelText('O que aprendi / insight (opcional)'), 'Rotina visual ajuda');
  await user.click(within(folha).getByRole('button', { name: 'Registrar' }));

  expect(await screen.findByText('Anotado! +45 min de estudo. Cérebro agradece.')).toBeInTheDocument();
  const sessao = (await listar(db)).find((i): i is Sessao => i.tipo === 'sessao');
  expect(sessao).toMatchObject({ dia: hoje, minutos: 45, estudei: 'Aula sobre TEA', aprendi: 'Rotina visual ajuda' });
  await aba(user, 'Diário e histórico');
  expect(await screen.findByText('Rotina visual ajuda')).toBeInTheDocument();
}, 15000);

test('registrar sem tempo nem texto avisa', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Registrar estudo' }));
  const folha = await screen.findByRole('dialog', { name: 'Registrar estudo' });
  await user.click(within(folha).getByRole('button', { name: 'Registrar' }));
  expect(within(folha).getByRole('alert')).toHaveTextContent('Coloque o tempo ou escreva o que estudou.');
});

test('mini-projeto com ementa colada: modo sequencial trava os tópicos seguintes', async () => {
  const db = await bancoPronto();
  const user = await abrir(db, '#/estudos/faculdade');
  await user.click(screen.getByRole('button', { name: 'Montar o primeiro mini-projeto' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo mini-projeto' });
  await user.type(within(folha).getByLabelText('Nome'), 'Educação Inclusiva');
  await user.type(within(folha).getByLabelText('Tópicos da ementa (opcional)'), '1. História{Enter}2. Legislação{Enter}- Práticas');
  expect(within(folha).getByText('3 tópicos.')).toBeInTheDocument();
  await user.click(within(folha).getByRole('button', { name: 'Criar' }));

  expect(await screen.findByRole('heading', { name: 'Educação Inclusiva', level: 2 })).toBeInTheDocument();
  expect(screen.getByText('Próximo tópico:', { exact: false })).toHaveTextContent('Próximo tópico: História');
  const travado = screen.getByRole('button', { name: 'Legislação (bloqueado: conclua os anteriores)' });
  expect(travado).toHaveAttribute('aria-disabled', 'true');
  await user.click(screen.getByRole('button', { name: 'História' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Legislação' })).not.toHaveAttribute('aria-disabled'));
  const p = (await listar(db)).find((i): i is Projeto => i.tipo === 'projeto')!;
  expect(p.topicos.map((t) => t.feito)).toEqual([true, false, false]);
  expect(p.topicos[0].feitoEm).toBe(hoje);
}, 15000);

test('curso com valor é lançado nas Finanças ao criar, com aviso de muitos cursos ao mesmo tempo', async () => {
  const db = await bancoPronto();
  const { repositoriosFinancas } = await import('../../../src/modulos/financas/nucleo/repositorios');
  const { garantirCategoriasIniciais } = await import('../../../src/modulos/financas/nucleo/categoriasIniciais');
  await garantirCategoriasIniciais(db);
  await repositoriosFinancas(db).contas.criar({ nome: 'Banco', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0 });
  const user = await abrir(db, '#/estudos/cursos');
  await user.click(screen.getByRole('button', { name: 'Cadastrar o primeiro curso' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo curso' });
  await user.type(within(folha).getByLabelText('Nome do curso'), 'Neuro para educadores');
  await user.click(within(folha).getByRole('radio', { name: 'Certificado pago' }));
  await user.type(within(folha).getByLabelText('Valor (opcional)'), '99,90');
  expect(within(folha).getByRole('checkbox', { name: 'Lançar nas Finanças (hoje)' })).toBeChecked();
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));

  const cartao = await screen.findByRole('article', { name: 'Neuro para educadores' });
  expect(await within(cartao).findByRole('link', { name: 'Nas Finanças ↗' })).toBeInTheDocument();
  const curso = (await listar(db)).find((i): i is Curso => i.tipo === 'curso')!;
  expect(await repositoriosFinancas(db).movimentacoes.obter(curso.movimentacaoId!)).toMatchObject({ valor: 9990, descricao: 'Curso: Neuro para educadores' });
}, 15000);

test('interesses: as seis prateleiras e mudar uma área de prateleira pela folha', async () => {
  const db = await bancoPronto();
  const a = (await repositorioEstudos(db).criar({ tipo: 'area', nome: 'Libras', cor: '#3F7BD9', nivel: 'um-dia' })) as Area;
  const user = await abrir(db, '#/estudos/interesses');
  for (const nome of ['Hiperfoco', 'Aprendendo agora', 'Interesse médio', 'Quero um dia', 'Já dominei o básico', 'Baixo']) {
    expect(screen.getByRole('region', { name: nome })).toBeInTheDocument();
  }
  expect(within(screen.getByRole('region', { name: 'Quero um dia' })).getByRole('button', { name: 'Libras' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Libras' }));
  const folha = await screen.findByRole('dialog', { name: 'Libras' });
  await user.click(within(folha).getByRole('radio', { name: 'Aprendendo agora' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  await waitFor(async () => expect(((await repositorioEstudos(db).obter(a.id)) as Area).nivel).toBe('aprendendo'));
  expect(await within(screen.getByRole('region', { name: 'Aprendendo agora' })).findByRole('button', { name: 'Libras' })).toBeInTheDocument();
}, 15000);

test('biblioteca reconhece link do Drive e filtra por tipo', async () => {
  const db = await bancoPronto();
  await repositorioEstudos(db).criar({ tipo: 'recurso', titulo: 'Aula de TEA', url: 'https://youtu.be/x', formato: 'video' });
  const user = await abrir(db, '#/estudos/biblioteca');
  await user.click(screen.getByRole('button', { name: 'Novo recurso' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo recurso' });
  await user.type(within(folha).getByLabelText('Link (opcional)'), 'https://drive.google.com/drive/folders/abc');
  expect(within(folha).getByText(/Reconhecido: Pasta do Drive/)).toBeInTheDocument();
  expect(within(folha).getByRole('radio', { name: 'Google Drive' })).toBeChecked();
  await user.clear(within(folha).getByLabelText('Nome'));
  await user.type(within(folha).getByLabelText('Nome'), 'Textos da pós');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));

  expect(await screen.findByRole('link', { name: 'Textos da pós' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Vídeos' }));
  expect(screen.queryByRole('link', { name: 'Textos da pós' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Aula de TEA' })).toBeInTheDocument();
}, 15000);
