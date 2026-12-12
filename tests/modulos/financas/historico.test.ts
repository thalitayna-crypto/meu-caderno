import { historico, periodoPreDefinido, type FiltroHistorico } from '../../../src/modulos/financas/nucleo/historico';
import type { DadosFinancas } from '../../../src/modulos/financas/nucleo/dados';
import type { Categoria, Movimentacao, Recorrencia } from '../../../src/modulos/financas/nucleo/modelo';

const base = { criadoEm: '2026-12-01T00:00:00Z', atualizadoEm: '', aparelho: 'a' };
let n = 0;
function mov(m: Partial<Movimentacao> & Pick<Movimentacao, 'tipo' | 'valor' | 'data'>): Movimentacao {
  n += 1;
  return { ...base, id: `m${n}`, descricao: '', contaId: 'c1', situacao: 'efetivada', ...m };
}
function cat(id: string, extra: Partial<Categoria> = {}): Categoria {
  return { ...base, id, nome: id, natureza: 'despesa', cor: '#E46F8E', ordem: 0, arquivada: false, ...extra };
}
function regra(r: Partial<Recorrencia> = {}): Recorrencia {
  return { ...base, id: 'r1', tipo: 'despesa', valor: 1500, descricao: 'Aluguel', contaId: 'c1', frequencia: 'mensal', inicio: '2026-12-10', geraDesde: '2026-12-10', ...r };
}
function dados(movimentacoes: Movimentacao[], extra: Partial<DadosFinancas> = {}): DadosFinancas {
  return { contas: [], categorias: [], movimentacoes, recorrencias: [], resolvidas: new Set(), ...extra };
}
const F: FiltroHistorico = { de: '2026-12-01', ate: '2026-12-31' };
const ids = (d: DadosFinancas, f: Partial<FiltroHistorico> = {}) =>
  historico(d, { ...F, ...f }).flatMap((dia) => dia.linhas.map((l) => (l.tipo === 'mov' ? l.mov.id : l.oc.id)));

test('período: filtra por data e ordena dias do mais recente ao mais antigo', () => {
  const d = dados([
    mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05' }),
    mov({ id: 'b', tipo: 'despesa', valor: 1, data: '2026-11-30' }),
    mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-20' }),
  ]);
  expect(historico(d, F).map((x) => x.dia)).toEqual(['2026-12-20', '2026-12-05']);
});

test('categoria casa com subcategorias', () => {
  const d = dados(
    [
      mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'mae' }),
      mov({ id: 'b', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'filha' }),
      mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'outra' }),
    ],
    { categorias: [cat('mae'), cat('filha', { paiId: 'mae' }), cat('outra')] },
  );
  expect(ids(d, { categoriaId: 'mae' }).sort()).toEqual(['a', 'b']);
  expect(ids(d, { categoriaId: 'filha' })).toEqual(['b']);
});

test('conta casa com origem e destino', () => {
  const d = dados([
    mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05', contaId: 'c1' }),
    mov({ id: 'b', tipo: 'transferencia', valor: 1, data: '2026-12-05', contaId: 'c2', contaDestinoId: 'c1' }),
    mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-05', contaId: 'c3' }),
  ]);
  expect(ids(d, { contaId: 'c1' }).sort()).toEqual(['a', 'b']);
});

test('tipo, situação, fixa e variável', () => {
  const d = dados([
    mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05' }),
    mov({ id: 'b', tipo: 'receita', valor: 1, data: '2026-12-05', situacao: 'prevista' }),
    mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-05', recorrenciaId: 'r1' }),
  ]);
  expect(ids(d, { tipo: 'receita' })).toEqual(['b']);
  expect(ids(d, { situacao: 'prevista' })).toEqual(['b']);
  expect(ids(d, { fixa: true })).toEqual(['c']);
  expect(ids(d, { fixa: false }).sort()).toEqual(['a', 'b']);
});

test('texto ignora maiúsculas e acentos, em descrição e observação', () => {
  const d = dados([
    mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05', descricao: 'Café da manhã' }),
    mov({ id: 'b', tipo: 'despesa', valor: 1, data: '2026-12-05', descricao: 'x', observacao: 'CAFÉ' }),
    mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-05', descricao: 'Pão' }),
  ]);
  expect(ids(d, { texto: 'cafe' }).sort()).toEqual(['a', 'b']);
});

test('combina categoria, conta e texto', () => {
  const d = dados([
    mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'k', contaId: 'c1', descricao: 'Café' }),
    mov({ id: 'b', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'k', contaId: 'c2', descricao: 'Café' }),
    mov({ id: 'c', tipo: 'despesa', valor: 1, data: '2026-12-05', categoriaId: 'k', contaId: 'c1', descricao: 'Pão' }),
  ]);
  expect(ids(d, { categoriaId: 'k', contaId: 'c1', texto: 'cafe' })).toEqual(['a']);
});

test('ignorada nunca aparece', () => {
  const d = dados([mov({ id: 'a', tipo: 'despesa', valor: 1, data: '2026-12-05', situacao: 'ignorada' })]);
  expect(ids(d)).toEqual([]);
});

test('ocorrência pendente aparece como prevista e some como efetivada ou variável', () => {
  const d = dados([], { recorrencias: [regra()] });
  const oc = 'rec:r1:2026-12-10';
  expect(ids(d)).toEqual([oc]);
  expect(ids(d, { situacao: 'prevista' })).toEqual([oc]);
  expect(ids(d, { situacao: 'efetivada' })).toEqual([]);
  expect(ids(d, { fixa: false })).toEqual([]);
  expect(ids(d, { fixa: true })).toEqual([oc]);
  expect(ids(d, { texto: 'alug' })).toEqual([oc]);
  expect(ids(d, { texto: 'zzz' })).toEqual([]);
  expect(ids(d, { tipo: 'receita' })).toEqual([]);
});

test('total do dia: receitas menos despesas, sem transferências', () => {
  const d = dados([
    mov({ tipo: 'receita', valor: 5000, data: '2026-12-05' }),
    mov({ tipo: 'despesa', valor: 1200, data: '2026-12-05' }),
    mov({ tipo: 'transferencia', valor: 9000, data: '2026-12-05', contaDestinoId: 'c2' }),
  ]);
  expect(historico(d, F)[0].total).toBe(3800);
});

test('períodos pré-definidos', () => {
  expect(periodoPreDefinido('este-mes', '2026-12-12')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
  expect(periodoPreDefinido('mes-passado', '2026-12-12')).toEqual({ de: '2026-11-01', ate: '2026-11-30' });
  expect(periodoPreDefinido('ultimos-3-meses', '2026-12-12')).toEqual({ de: '2026-10-01', ate: '2026-12-31' });
  expect(periodoPreDefinido('mes-passado', '2027-01-15')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
});
