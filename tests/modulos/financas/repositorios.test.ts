import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { garantirCategoriasIniciais } from '../../../src/modulos/financas/nucleo/categoriasIniciais';
import { carregarFinancas } from '../../../src/modulos/financas/nucleo/dados';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import { bancoPronto } from '../../ajudantes';

const movBase = { tipo: 'despesa' as const, valor: 1000, data: '2026-12-10', descricao: '', contaId: 'c1', situacao: 'efetivada' as const };

test('as tabelas de Finanças sincronizam', () => {
  expect(TABELAS_SINCRONIZAVEIS).toEqual(expect.arrayContaining(['contas', 'categorias', 'movimentacoes', 'recorrencias']));
});

test('categorias iniciais usam ids fixos e não duplicam', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  await garantirCategoriasIniciais(db);
  const cats = await repositoriosFinancas(db).categorias.listar();
  expect(cats.filter((c) => c.id === 'cat:alimentacao')).toHaveLength(1);
  expect(cats.find((c) => c.id === 'cat:mercado')?.paiId).toBe('cat:alimentacao');
  expect(cats.find((c) => c.id === 'cat:contas-e-servicos')?.nome).toBe('Contas e serviços');
  expect(cats.find((c) => c.id === 'cat:outros-receita')?.natureza).toBe('receita');
  expect(cats.filter((c) => c.natureza === 'receita').sort((a, b) => a.ordem - b.ordem).map((c) => c.nome)).toEqual(['Salário', 'Bolsa', 'Freelance', 'Outros']);
});

test('categoria inicial excluída não volta', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  await repositoriosFinancas(db).categorias.excluir('cat:lazer');
  await garantirCategoriasIniciais(db);
  expect(await repositoriosFinancas(db).categorias.obter('cat:lazer')).toBeUndefined();
});

test('resolvidas inclui ocorrências de movimentações excluídas', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  await r.movimentacoes.criar({ ...movBase, recorrenciaId: 'x' }, 'rec:x:2026-12-10');
  await r.movimentacoes.excluir('rec:x:2026-12-10');
  const dados = await carregarFinancas(db);
  expect(dados.resolvidas.has('rec:x:2026-12-10')).toBe(true);
  expect(dados.movimentacoes).toHaveLength(0);
});
