import { lancarCurso } from '../../../src/modulos/estudos/financeiro';
import type { Curso } from '../../../src/modulos/estudos/modelo';
import { repositorioEstudos, salvarMeta } from '../../../src/modulos/estudos/repositorios';
import { garantirCategoriasIniciais } from '../../../src/modulos/financas/nucleo/categoriasIniciais';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

test('os Estudos sincronizam e o arquivo sobe para a versão 7', () => {
  expect(TABELAS_SINCRONIZAVEIS).toContain('estudos');
  expect(VERSAO_ESQUEMA).toBe(7);
  expect(areaPorId('estudos').pronta).toBe(true);
});

test('o valor do curso vira despesa na categoria Educação, com vínculo', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const fin = repositoriosFinancas(db);
  const conta = await fin.contas.criar({ nome: 'Banco', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0 });
  const repo = repositorioEstudos(db);
  const curso = (await repo.criar({ tipo: 'curso', titulo: 'Neuro para educadores', certificado: 'pago', valor: 9990, progresso: 0, status: 'ativo' })) as Curso;
  await lancarCurso(db, curso, conta.id, '2026-12-16', '2026-12-16');
  const atual = (await repo.obter(curso.id)) as Curso;
  expect(await fin.movimentacoes.obter(atual.movimentacaoId!)).toMatchObject({
    tipo: 'despesa', valor: 9990, situacao: 'efetivada', categoriaId: 'cat:educacao', descricao: 'Curso: Neuro para educadores',
  });
});

test('a meta semanal fica num registro fixo', async () => {
  const db = await bancoPronto();
  await salvarMeta(db, 240);
  await salvarMeta(db, 360);
  const itens = await repositorioEstudos(db).listar();
  expect(itens).toEqual([expect.objectContaining({ id: 'ajustes', metaSemanal: 360 })]);
});
