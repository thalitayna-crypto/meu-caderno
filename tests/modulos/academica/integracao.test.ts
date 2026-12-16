import '../../../src/modulos/academica';
import { desfazerPagamento, lancarCusto, registrarPagamento } from '../../../src/modulos/academica/financeiro';
import type { Producao } from '../../../src/modulos/academica/modelo';
import { repositorioAcademico } from '../../../src/modulos/academica/repositorios';
import { garantirCategoriasIniciais } from '../../../src/modulos/financas/nucleo/categoriasIniciais';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import { itensNoIntervalo } from '../../../src/nucleo/agenda';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

const base = {
  tipo: 'producao' as const, titulo: 'Brincar e aprender', formato: 'resumo-expandido' as const, evento: 'CONEDU', veiculo: 'anais' as const,
  status: 'escrita' as const, sozinha: true, autores: [], ano: 2026,
};

test('a Vida acadêmica sincroniza e o arquivo sobe para a versão 6', () => {
  expect(TABELAS_SINCRONIZAVEIS).toContain('academico');
  expect(VERSAO_ESQUEMA).toBe(6);
  expect(areaPorId('academica').pronta).toBe(true);
});

test('prazos em aberto e pagamentos pendentes entram no calendário geral', async () => {
  const db = await bancoPronto();
  const repo = repositorioAcademico(db);
  await repo.criar({
    ...base,
    prazos: [
      { id: 'a', tipo: 'resumo', dia: '2026-12-18', feito: false },
      { id: 'b', tipo: 'evento', dia: '2026-12-19', feito: false },
      { id: 'c', tipo: 'inscricao', dia: '2026-12-17', feito: true },
    ],
    custos: [{ id: 'k', descricao: 'Inscrição', valor: 12000, situacao: 'pendente', vencimento: '2026-12-17' }],
  });
  await repo.criar({ ...base, status: 'desistiu', titulo: 'Fora', prazos: [{ id: 'z', tipo: 'resumo', dia: '2026-12-18', feito: false }], custos: [] });
  const itens = (await itensNoIntervalo('2026-12-14', '2026-12-20', db)).filter((i) => i.modulo === 'academica');
  expect(itens.map((i) => i.titulo).sort()).toEqual(['Evento: CONEDU', 'Pagar inscrição: CONEDU', 'Submissão do resumo: Brincar e aprender']);
  expect(itens[0].rota).toMatch(/^\/academica\/producao\//);
});

test('custo vira despesa prevista nas Finanças e é efetivado ao registrar o pagamento', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const fin = repositoriosFinancas(db);
  const conta = await fin.contas.criar({ nome: 'Banco', tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0 });
  const repo = repositorioAcademico(db);
  let p = (await repo.criar({ ...base, prazos: [], custos: [{ id: 'k', descricao: 'Inscrição', valor: 12000, situacao: 'pendente', vencimento: '2026-12-20' }] })) as Producao;

  await lancarCusto(db, p, 'k', conta.id, '2026-12-16');
  p = (await repo.obter(p.id)) as Producao;
  const movId = p.custos[0].movimentacaoId!;
  expect(await fin.movimentacoes.obter(movId)).toMatchObject({
    tipo: 'despesa', valor: 12000, data: '2026-12-20', situacao: 'prevista', categoriaId: 'cat:educacao', descricao: 'Inscrição: CONEDU',
  });

  await registrarPagamento(db, p, 'k', '2026-12-16');
  p = (await repo.obter(p.id)) as Producao;
  expect(p.custos[0].situacao).toBe('pago');
  expect(await fin.movimentacoes.obter(movId)).toMatchObject({ situacao: 'efetivada', data: '2026-12-16' });

  await desfazerPagamento(db, p, 'k');
  expect(await fin.movimentacoes.obter(movId)).toMatchObject({ situacao: 'prevista' });
});
