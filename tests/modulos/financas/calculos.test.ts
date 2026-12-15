import {
  comparacaoMensal,
  efeitoNaConta,
  evolucaoSaldo,
  gastosPorCategoria,
  previsaoFimDoMes,
  saldoDaConta,
  saldos,
  serieReceitasDespesas,
} from '../../../src/modulos/financas/nucleo/calculos';
import type { DadosFinancas } from '../../../src/modulos/financas/nucleo/dados';
import type { Categoria, Conta, Movimentacao, Recorrencia } from '../../../src/modulos/financas/nucleo/modelo';

const base = { criadoEm: '', atualizadoEm: '', aparelho: 'a' };
const vazio: DadosFinancas = { contas: [], categorias: [], movimentacoes: [], recorrencias: [], resolvidas: new Set() };

function conta(c: Partial<Conta> & { id: string }): Conta {
  return { ...base, nome: c.id, tipo: 'corrente', saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0, ...c };
}
function mov(m: Partial<Movimentacao> & Pick<Movimentacao, 'tipo' | 'contaId' | 'valor' | 'data'>): Movimentacao {
  return { ...base, id: `m${Math.random()}`, descricao: '', situacao: 'efetivada', ...m };
}
const desp = (contaId: string, valor: number, data: string, extra: Partial<Movimentacao> = {}) => mov({ tipo: 'despesa', contaId, valor, data, ...extra });
const rec = (contaId: string, valor: number, data: string, extra: Partial<Movimentacao> = {}) => mov({ tipo: 'receita', contaId, valor, data, ...extra });
const transf = (contaId: string, contaDestinoId: string, valor: number, data: string) => mov({ tipo: 'transferencia', contaId, contaDestinoId, valor, data });
function regra(r: Partial<Recorrencia>): Recorrencia {
  return { ...base, id: 'r', tipo: 'despesa', valor: 1500, descricao: 'Aluguel', contaId: 'c', frequencia: 'mensal', inicio: '2026-01-10', geraDesde: '2026-01-10', ...r };
}
function cat(id: string, nome: string, extra: Partial<Categoria> = {}): Categoria {
  return { ...base, id, nome, natureza: 'despesa', cor: '#E46F8E', ordem: 0, arquivada: false, ...extra };
}

test('efeito nas contas de cada tipo', () => {
  expect(efeitoNaConta({ tipo: 'receita', valor: 5, contaId: 'a' }, 'a')).toBe(5);
  expect(efeitoNaConta({ tipo: 'despesa', valor: 5, contaId: 'a' }, 'a')).toBe(-5);
  expect(efeitoNaConta({ tipo: 'despesa', valor: 5, contaId: 'a' }, 'b')).toBe(0);
  const t = { tipo: 'transferencia' as const, valor: 5, contaId: 'a', contaDestinoId: 'b' };
  expect([efeitoNaConta(t, 'a'), efeitoNaConta(t, 'b'), efeitoNaConta(t, 'x')]).toEqual([-5, 5, 0]);
});

test('saldo usa o saldo inicial e ignora o que vem antes da data dele', () => {
  const c = conta({ id: 'c', saldoInicial: 10000, dataSaldoInicial: '2026-12-01' });
  const movs = [desp('c', 2000, '2026-12-05'), desp('c', 999, '2026-11-30'), rec('c', 500, '2026-12-06')];
  expect(saldoDaConta(c, movs, '2026-12-31')).toBe(8500);
  expect(saldoDaConta(c, movs, '2026-12-05')).toBe(8000);
});

test('transferência não muda o total, mas tira do disponível quando vai para a poupança', () => {
  const dados = { ...vazio, contas: [conta({ id: 'cc', saldoInicial: 10000 }), conta({ id: 'pp', tipo: 'poupanca', noDisponivel: false })], movimentacoes: [transf('cc', 'pp', 3000, '2026-12-05')] };
  expect(saldos(dados, '2026-12-31')).toMatchObject({ total: 10000, disponivel: 7000, porConta: { cc: 7000, pp: 3000 } });
});

test('prevista e ignorada não entram no saldo', () => {
  const dados = { ...vazio, contas: [conta({ id: 'c', saldoInicial: 10000 })], movimentacoes: [desp('c', 100, '2026-12-05', { situacao: 'prevista' }), desp('c', 200, '2026-12-05', { situacao: 'ignorada' })] };
  expect(saldos(dados, '2026-12-31').total).toBe(10000);
});

test('conta arquivada sai do total', () => {
  const dados = { ...vazio, contas: [conta({ id: 'a', saldoInicial: 1000 }), conta({ id: 'b', saldoInicial: 5000, arquivada: true })] };
  expect(saldos(dados, '2026-12-31')).toMatchObject({ total: 1000, disponivel: 1000 });
});

test('comparação usa o mesmo intervalo de dias, mesmo com mês anterior mais curto', () => {
  const movs = [desp('c', 100, '2027-02-01'), desp('c', 300, '2027-02-28'), desp('c', 50, '2027-03-31'), desp('c', 70, '2027-03-02'), rec('c', 900, '2027-02-10')];
  const r = comparacaoMensal(movs, '2027-03', '2027-03-31');
  expect(r.anterior).toEqual({ receitas: 900, despesas: 400 });
  expect(r.atual).toEqual({ receitas: 0, despesas: 120 });
  expect(r.percentual).toEqual({ receitas: -100, despesas: -70 });

  const m2 = [desp('c', 100, '2026-11-05'), desp('c', 777, '2026-11-20'), desp('c', 150, '2026-12-05'), desp('c', 999, '2026-12-20')];
  const r2 = comparacaoMensal(m2, '2026-12', '2026-12-12');
  expect(r2.atual.despesas).toBe(150);
  expect(r2.anterior.despesas).toBe(100);
  expect(r2.percentual.despesas).toBe(50);
});

test('mês passado compara o mês inteiro; ignora previstas e transferências', () => {
  const movs = [desp('c', 100, '2026-10-30'), desp('c', 888, '2026-10-31'), desp('c', 200, '2026-11-30'), desp('c', 5, '2026-11-10', { situacao: 'prevista' }), transf('c', 'd', 9, '2026-11-10')];
  const r = comparacaoMensal(movs, '2026-11', '2026-12-12');
  expect(r.atual.despesas).toBe(200);
  expect(r.anterior.despesas).toBe(100);
});

test('percentual é null quando o mês anterior é zero', () => {
  const r = comparacaoMensal([desp('c', 100, '2026-12-05')], '2026-12', '2026-12-12');
  expect(r.percentual).toEqual({ receitas: null, despesas: null });
});

const dadosPrevisao = (extra: Partial<DadosFinancas> = {}): DadosFinancas => ({
  ...vazio,
  contas: [conta({ id: 'c', saldoInicial: 10000 })],
  movimentacoes: [rec('c', 5000, '2026-12-20', { situacao: 'prevista' })],
  recorrencias: [regra({ id: 'r', valor: 1500, inicio: '2026-12-10', geraDesde: '2026-12-10' }), regra({ id: 's', valor: 700, inicio: '2027-01-28', geraDesde: '2027-01-28' })],
  ...extra,
});

test('previsão soma previstas e recorrentes pendentes, inclusive atrasadas', () => {
  const dados = dadosPrevisao();
  const r = previsaoFimDoMes(dados, '2026-12-12');
  expect(r).toMatchObject({ total: 13500, disponivel: 13500 });
  expect(r.atrasadas.map((o) => o.data)).toEqual(['2026-12-10']);
  expect(r.aConfirmar.map((o) => o.data)).toEqual(['2026-12-10']);
});

test('ocorrência de hoje vai em a confirmar, mas não em atrasadas', () => {
  const r = previsaoFimDoMes(dadosPrevisao(), '2026-12-10');
  expect(r.atrasadas).toEqual([]);
  expect(r.aConfirmar.map((o) => o.data)).toEqual(['2026-12-10']);
});

test('ocorrência confirmada não entra de novo na previsão', () => {
  const r = previsaoFimDoMes(dadosPrevisao({ resolvidas: new Set(['rec:r:2026-12-10']) }), '2026-12-12');
  expect(r.total).toBe(15000);
  expect(r.atrasadas).toEqual([]);
});

test('previsão do disponível ignora o que entra ou sai de contas fora do disponível', () => {
  const dados: DadosFinancas = {
    ...vazio,
    contas: [conta({ id: 'cc', saldoInicial: 10000 }), conta({ id: 'pp', tipo: 'poupanca', noDisponivel: false, saldoInicial: 2000 })],
    movimentacoes: [transf('cc', 'pp', 3000, '2026-12-20'), desp('pp', 400, '2026-12-25')].map((m) => ({ ...m, situacao: 'prevista' as const })),
  };
  expect(previsaoFimDoMes(dados, '2026-12-12')).toMatchObject({ total: 11600, disponivel: 7000 });
});

test('gastos por categoria somam subcategorias na mãe e agrupam categoria excluída em "Sem categoria"', () => {
  const cats = [cat('cat:alimentacao', 'Alimentação'), cat('cat:mercado', 'Mercado', { paiId: 'cat:alimentacao' }), cat('cat:lazer', 'Lazer', { cor: '#F2A3B8' })];
  const movs = [
    desp('c', 4000, '2026-12-03', { categoriaId: 'cat:mercado' }),
    desp('c', 3000, '2026-12-04', { categoriaId: 'cat:alimentacao' }),
    desp('c', 700, '2026-12-05', { categoriaId: 'cat:apagada' }),
    desp('c', 500, '2026-12-06'),
    desp('c', 9999, '2026-11-06', { categoriaId: 'cat:lazer' }),
    rec('c', 8888, '2026-12-06'),
  ];
  expect(gastosPorCategoria(movs, cats, '2026-12')).toEqual([
    { categoriaId: 'cat:alimentacao', nome: 'Alimentação', cor: expect.any(String), valor: 7000 },
    { categoriaId: null, nome: 'Sem categoria', cor: '#8C7B74', valor: 1200 },
  ]);
});

test('série de 6 meses e evolução de 12 meses terminam no mês pedido', () => {
  const movs = [rec('c', 100, '2026-07-01'), desp('c', 40, '2026-12-02')];
  const serie = serieReceitasDespesas(movs, '2026-12');
  expect(serie.map((s) => s.mes)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  expect(serie[0]).toEqual({ mes: '2026-07', receitas: 100, despesas: 0 });
  expect(serie[5]).toEqual({ mes: '2026-12', receitas: 0, despesas: 40 });

  const dados = { ...vazio, contas: [conta({ id: 'c', saldoInicial: 1000 })], movimentacoes: movs };
  const evo = evolucaoSaldo(dados, '2026-12', '2026-12-01');
  expect(evo).toHaveLength(12);
  expect(evo[0].mes).toBe('2026-01');
  expect(evo[6]).toEqual({ mes: '2026-07', saldo: 1100 });
  // No mês corrente usa hoje: a despesa de 02/12 ainda não conta.
  expect(evo[11]).toEqual({ mes: '2026-12', saldo: 1100 });
  expect(evolucaoSaldo(dados, '2026-12', '2026-12-31')[11].saldo).toBe(1060);
});

test('previsão inclui efetivada com data depois de hoje', () => {
  const dados = { ...vazio, contas: [conta({ id: 'c', saldoInicial: 10000 })], movimentacoes: [rec('c', 5000, '2026-12-20')] };
  expect(previsaoFimDoMes(dados, '2026-12-12').total).toBe(15000);
  expect(saldos(dados, '2026-12-12').total).toBe(10000);
});

test('previsão ignora o que é anterior à data do saldo inicial da conta', () => {
  const dados: DadosFinancas = {
    ...vazio,
    contas: [conta({ id: 'c', saldoInicial: 10000, dataSaldoInicial: '2026-12-11' })],
    movimentacoes: [desp('c', 300, '2026-12-05', { situacao: 'prevista' })],
    recorrencias: [regra({ id: 'r', valor: 1500, inicio: '2026-12-10', geraDesde: '2026-12-10' })],
  };
  const r = previsaoFimDoMes(dados, '2026-12-12');
  expect(r.total).toBe(10000);
  expect(r.atrasadas.map((o) => o.data)).toEqual(['2026-12-10']);
});

test('saldo antes da data do saldo inicial é zero', () => {
  const c = conta({ id: 'c', saldoInicial: 10000, dataSaldoInicial: '2026-12-01' });
  expect(saldoDaConta(c, [], '2026-11-30')).toBe(0);
  const dados = { ...vazio, contas: [c] };
  expect(evolucaoSaldo(dados, '2026-12', '2026-12-31', 2)).toEqual([{ mes: '2026-11', saldo: 0 }, { mes: '2026-12', saldo: 10000 }]);
});

test('subcategoria cuja mãe sumiu fica agrupada em si mesma', () => {
  const cats = [cat('cat:mercado', 'Mercado', { paiId: 'cat:apagada' })];
  expect(gastosPorCategoria([desp('c', 800, '2026-12-03', { categoriaId: 'cat:mercado' })], cats, '2026-12')).toEqual([
    { categoriaId: 'cat:mercado', nome: 'Mercado', cor: '#E46F8E', valor: 800 },
  ]);
});
