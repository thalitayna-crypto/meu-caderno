import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import type { Producao } from '../../../src/modulos/academica/modelo';
import { repositorioAcademico } from '../../../src/modulos/academica/repositorios';
import { garantirCategoriasIniciais } from '../../../src/modulos/financas/nucleo/categoriasIniciais';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO, somarDias } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

const hoje = hojeISO();
const ano = Number(hoje.slice(0, 4));
type Usuario = ReturnType<typeof userEvent.setup>;

async function abrir(db: Banco, hash = '#/academica') {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Vida acadêmica', level: 1 });
  return user;
}
const abas = () => within(screen.getByRole('navigation', { name: 'Seções da Vida acadêmica' }));
async function aba(user: Usuario, nome: string) { await user.click(abas().getByRole('link', { name: nome })); }
function producao(m: Partial<Producao> = {}) {
  return {
    tipo: 'producao' as const, titulo: 'Brincar e aprender', formato: 'resumo-expandido' as const, evento: 'CONEDU', veiculo: 'anais' as const,
    status: 'escrita' as const, sozinha: true, autores: [], prazos: [], custos: [], ano, ...m,
  };
}

test('criar uma produção em coautoria, com prazo e inscrição, abre a página dela', async () => {
  const user = await abrir(await bancoPronto());
  await user.click(screen.getByRole('button', { name: 'Adicionar produção' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova produção' });
  await user.type(within(folha).getByLabelText('Título do trabalho'), 'Brincar e aprender');
  await user.selectOptions(within(folha).getByLabelText('Tipo de produção'), 'Artigo de periódico');
  expect(within(folha).getByRole('radio', { name: 'Periódico' })).toBeChecked();
  await user.click(within(folha).getByRole('radio', { name: 'Em coautoria' }));
  await user.type(within(folha).getByLabelText('Seu nome como autora'), 'Thali');
  await user.click(within(folha).getByRole('button', { name: '+ Adicionar autor' }));
  await user.type(within(folha).getByLabelText('Autor 2'), 'Bia Lima');
  await user.click(within(folha).getByRole('button', { name: '+ Submissão do resumo' }));
  await user.type(within(folha).getByLabelText('Data: Submissão do resumo'), somarDias(hoje, 2));
  await user.type(within(folha).getByLabelText('Valor da inscrição (opcional)'), '120,00');
  await user.click(within(folha).getByRole('button', { name: 'Criar produção' }));

  expect(await screen.findByRole('heading', { name: 'Brincar e aprender', level: 2 })).toBeInTheDocument();
  const prazos = screen.getByRole('region', { name: 'Prazos' });
  expect(within(prazos).getByText('Faltam 2 dias')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Valores' })).getByText('R$ 120,00')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Autoria' })).getByText('Bia Lima')).toBeInTheDocument();
  expect(screen.getByText('Thali; Bia Lima. Brincar e aprender. ' + ano + '.')).toBeInTheDocument();
}, 20000);

test('a etapa avança pelo botão rápido e pela trilha', async () => {
  const db = await bancoPronto();
  const p = await repositorioAcademico(db).criar(producao({ status: 'revisao' }));
  const user = await abrir(db, `#/academica/producao/${p.id}`);
  await user.click(await screen.findByRole('button', { name: 'Marcar como submetido' }));
  expect(await screen.findByRole('button', { name: 'Está em avaliação' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Aceito$/ }));
  expect(await screen.findByRole('button', { name: 'Foi publicado' })).toBeInTheDocument();
  await aba(user, 'Portfólio');
  expect(await screen.findByRole('link', { name: 'Brincar e aprender' })).toBeInTheDocument();
});

test('lançar a inscrição nas Finanças e registrar o pagamento', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const fin = repositoriosFinancas(db);
  await fin.contas.criar({ nome: 'Nubank', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0 });
  const p = await repositorioAcademico(db).criar(producao({ custos: [{ id: 'k', descricao: 'Inscrição', valor: 12000, situacao: 'pendente', vencimento: somarDias(hoje, 5) }] }));
  const user = await abrir(db, `#/academica/producao/${p.id}`);
  const valores = await screen.findByRole('region', { name: 'Valores' });
  await user.click(within(valores).getByRole('button', { name: 'Lançar nas Finanças' }));
  const folha = await screen.findByRole('dialog', { name: 'Lançar nas Finanças' });
  expect(within(folha).getByLabelText('Conta que vai pagar')).toHaveDisplayValue('Nubank');
  await user.click(within(folha).getByRole('button', { name: 'Lançar' }));
  expect(await within(valores).findByText('Nas Finanças')).toBeInTheDocument();
  await user.click(within(valores).getByRole('button', { name: 'Registrar pagamento' }));
  expect(await within(valores).findByText('Pago')).toBeInTheDocument();
  const movs = await fin.movimentacoes.listar();
  expect(movs).toHaveLength(1);
  expect(movs[0]).toMatchObject({ valor: 12000, situacao: 'efetivada', categoriaId: 'cat:educacao' });
});

test('resumo: prazos dos próximos 14 dias, valores a pagar e meta que conta sozinha', async () => {
  const db = await bancoPronto();
  const repo = repositorioAcademico(db);
  await repo.criar(producao({ prazos: [{ id: 'a', tipo: 'resumo', dia: somarDias(hoje, 3), feito: false }], custos: [{ id: 'k', descricao: 'Inscrição', valor: 8000, situacao: 'pendente' }] }));
  await repo.criar(producao({ titulo: 'Outro', status: 'aceito' }));
  const user = await abrir(db);
  const prazos = await screen.findByRole('region', { name: 'Prazos dos próximos 14 dias' });
  expect(within(prazos).getByText('Faltam 3 dias')).toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Valores' })).getByText('R$ 80,00')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Nova meta' }));
  const folha = await screen.findByRole('dialog', { name: `Meta para ${ano}` });
  await user.clear(within(folha).getByLabelText('Quantos'));
  await user.type(within(folha).getByLabelText('Quantos'), '2');
  await user.click(within(folha).getByRole('radio', { name: 'Ter 2 trabalhos aceitos' }));
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByRole('progressbar', { name: 'Ter 2 trabalhos aceitos' })).toHaveAttribute('aria-valuenow', '50');
  await user.click(within(prazos).getByRole('button', { name: /^Cumprido: Submissão do resumo/ }));
  expect(await within(prazos).findByText('Nenhum prazo nas próximas duas semanas. Respira!')).toBeInTheDocument();
});

test('filtros da lista e duplicar para outro formato', async () => {
  const db = await bancoPronto();
  const repo = repositorioAcademico(db);
  const p = await repo.criar(producao());
  await repo.criar(producao({ titulo: 'Já foi', status: 'publicado' }));
  const user = await abrir(db, '#/academica/producoes');
  expect(await screen.findAllByRole('article')).toHaveLength(2);
  await user.click(screen.getByRole('radio', { name: 'Aceitos' }));
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
  expect(screen.getByRole('article', { name: 'Já foi' })).toBeInTheDocument();

  window.location.hash = `#/academica/producao/${p.id}`;
  await user.click(await screen.findByRole('button', { name: 'Duplicar (outro formato no mesmo evento)' }));
  expect(await screen.findByRole('heading', { name: 'Brincar e aprender (cópia)', level: 2 })).toBeInTheDocument();
  expect((await repo.listar()).filter((x) => x.tipo === 'producao')).toHaveLength(3);
});

test('ideia vira produção; buscas prontas abrem o Google; salvar um site', async () => {
  const db = await bancoPronto();
  await repositorioAcademico(db).criar({ tipo: 'ideia', titulo: 'Leitura na Educação Infantil', texto: 'Roda de histórias' });
  const user = await abrir(db, '#/academica/ideias');
  await user.click(await screen.findByRole('button', { name: 'Transformar em produção' }));
  expect(await screen.findByRole('heading', { name: 'Leitura na Educação Infantil', level: 2 })).toBeInTheDocument();
  await aba(user, 'Onde achar eventos');
  expect(await screen.findByRole('link', { name: /Congressos de Educação/ })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/www\.google\.com\/search/));
  expect(screen.getByRole('link', { name: 'ANPEd ↗' })).toHaveAttribute('target', '_blank');
  await user.type(screen.getByLabelText('Nome'), 'Congresso da UFX');
  await user.type(screen.getByLabelText('Endereço'), 'congresso.ufx.br');
  await user.click(screen.getByRole('button', { name: 'Salvar site' }));
  expect(await screen.findByRole('link', { name: 'Congresso da UFX ↗' })).toHaveAttribute('href', 'https://congresso.ufx.br');
});
