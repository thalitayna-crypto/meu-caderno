import { EVENTO_ALTERADO, TABELAS_SINCRONIZAVEIS, gravarMeta, lerMeta } from '../../../src/nucleo/banco/banco';
import { gerarInstantaneo } from '../../../src/nucleo/sincronizacao/instantaneo';
import { mesclar } from '../../../src/nucleo/sincronizacao/mesclar';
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

test('categorias iniciais de um aparelho novo não desfazem edições e exclusões antigas de outro', async () => {
  const a = await bancoPronto();
  await garantirCategoriasIniciais(a);
  await repositoriosFinancas(a).categorias.atualizar('cat:lazer', { nome: 'Diversão', cor: '#000000' });
  await repositoriosFinancas(a).categorias.excluir('cat:mercado');
  await new Promise((r) => setTimeout(r, 5));
  const b = await bancoPronto();
  await garantirCategoriasIniciais(b);
  const [ia, ib] = [await gerarInstantaneo(a), await gerarInstantaneo(b)];
  for (const unido of [mesclar(ia, ib), mesclar(ib, ia)]) {
    const cats = unido.tabelas.categorias as unknown as { id: string; nome: string; cor: string; excluidoEm?: string }[];
    expect(cats.find((c) => c.id === 'cat:lazer')).toMatchObject({ nome: 'Diversão', cor: '#000000' });
    expect(cats.find((c) => c.id === 'cat:mercado')?.excluidoEm).toBeDefined();
  }
});

test('categorias iniciais marcam o banco como pendente e avisam da alteração', async () => {
  const db = await bancoPronto();
  await gravarMeta(db, 'pendente', false);
  let avisos = 0;
  const contar = () => avisos++;
  window.addEventListener(EVENTO_ALTERADO, contar);
  await garantirCategoriasIniciais(db);
  window.removeEventListener(EVENTO_ALTERADO, contar);
  expect(await lerMeta(db, 'pendente')).toBe(true);
  expect(avisos).toBeGreaterThan(0);
  avisos = 0;
  await gravarMeta(db, 'pendente', false);
  window.addEventListener(EVENTO_ALTERADO, contar);
  await garantirCategoriasIniciais(db);
  window.removeEventListener(EVENTO_ALTERADO, contar);
  expect(await lerMeta(db, 'pendente')).toBe(false);
  expect(avisos).toBe(0);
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
