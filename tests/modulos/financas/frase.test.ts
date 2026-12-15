import type { DadosFinancas } from '../../../src/modulos/financas/nucleo/dados';
import { type FraseDoMes, fraseDoMes } from '../../../src/modulos/financas/nucleo/frase';
import type { Categoria, Movimentacao, Recorrencia } from '../../../src/modulos/financas/nucleo/modelo';
import { formatarReais as R } from '../../../src/nucleo/dinheiro';

const HOJE = '2026-12-15';
const base = { criadoEm: '', atualizadoEm: '', aparelho: 'a' };

function mov(m: Partial<Movimentacao> & Pick<Movimentacao, 'tipo' | 'valor' | 'data'>): Movimentacao {
  return { ...base, id: `m${Math.random()}`, descricao: '', contaId: 'c', situacao: 'efetivada', ...m };
}
const rec = (valor: number, data: string, extra: Partial<Movimentacao> = {}) => mov({ tipo: 'receita', valor, data, ...extra });
const desp = (valor: number, data: string, extra: Partial<Movimentacao> = {}) => mov({ tipo: 'despesa', valor, data, ...extra });
function cat(id: string, nome: string, extra: Partial<Categoria> = {}): Categoria {
  return { ...base, id, nome, natureza: 'despesa', cor: '#3F6E9E', ordem: 0, arquivada: false, ...extra };
}
function regra(r: Partial<Recorrencia>): Recorrencia {
  return { ...base, id: 'r', tipo: 'despesa', valor: 10000, descricao: 'Aluguel', contaId: 'c', frequencia: 'mensal', inicio: '2026-12-25', geraDesde: '2026-12-25', ...r };
}
const CATEGORIAS = [cat('cat:alimentacao', 'Alimentação'), cat('cat:mercado', 'Mercado', { paiId: 'cat:alimentacao' }), cat('cat:moradia', 'Moradia')];
function dados(movimentacoes: Movimentacao[], recorrencias: Recorrencia[] = []): DadosFinancas {
  return { contas: [], categorias: CATEGORIAS, movimentacoes, recorrencias, resolvidas: new Set() };
}
const texto = (f: FraseDoMes) => f.partes.map((p) => p.texto).join('');

test('mês fechado feliz', () => {
  const f = fraseDoMes(dados([rec(300000, '2026-11-05'), desp(50000, '2026-11-08', { categoriaId: 'cat:mercado' })]), '2026-11', HOJE);
  expect(f.humor).toBe('feliz');
  expect(f.bip).toBe('Bip-bup!');
  expect(texto(f)).toBe(`Novembro fechou no azul: sobraram ${R(250000)}. O que mais pesou foi Alimentação.`);
});

test('mês fechado empatado', () => {
  const f = fraseDoMes(dados([rec(100000, '2026-11-05'), desp(96000, '2026-11-08', { categoriaId: 'cat:moradia' })]), '2026-11', HOJE);
  expect(f.humor).toBe('tranquilo');
  expect(f.bip).toBe('Bip.');
  expect(texto(f)).toBe('Novembro fechou empatado, quase sem sobra. O que mais pesou foi Moradia.');
});

test('mês fechado no vermelho', () => {
  const f = fraseDoMes(dados([rec(100000, '2026-11-05'), desp(150000, '2026-11-08', { categoriaId: 'cat:moradia' })]), '2026-11', HOJE);
  expect(f.humor).toBe('preocupado');
  expect(f.bip).toBe('Bip… bup?');
  expect(texto(f)).toBe(`Novembro fechou no vermelho: faltaram ${R(50000)}. Mês novo, chance nova. O que mais pesou foi Moradia.`);
});

test('sem receita, o empate vai até R$ 20', () => {
  expect(fraseDoMes(dados([desp(1500, '2026-11-08')]), '2026-11', HOJE).humor).toBe('tranquilo');
  expect(fraseDoMes(dados([desp(2500, '2026-11-08')]), '2026-11', HOJE).humor).toBe('preocupado');
});

test('mês atual soma prevista e recorrente pendente do mês', () => {
  const f = fraseDoMes(dados([
    rec(100000, '2026-12-01'),
    desp(5000, '2026-12-02', { categoriaId: 'cat:moradia' }),
    desp(20000, '2026-12-20', { situacao: 'prevista' }),
  ], [regra({})]), '2026-12', HOJE);
  expect(f.humor).toBe('feliz');
  expect(texto(f)).toBe(`Dezembro vai fechar no azul: devem sobrar ${R(65000)}. Até agora, o que mais pesou foi Moradia.`);
});

test('mês atual empatado', () => {
  const f = fraseDoMes(dados([rec(100000, '2026-12-01'), desp(98000, '2026-12-02')]), '2026-12', HOJE);
  expect(texto(f).startsWith('Dezembro deve fechar empatado, quase sem sobra.')).toBe(true);
});

test('mês atual apertado', () => {
  const f = fraseDoMes(dados([rec(100000, '2026-12-01'), desp(150000, '2026-12-02')]), '2026-12', HOJE);
  expect(f.humor).toBe('preocupado');
  expect(texto(f)).toBe(`Dezembro está apertado: a previsão é faltar ${R(50000)}. Com calma a gente ajeita.`);
});

test('ocorrência atrasada de outro mês não entra na sobra', () => {
  const r = regra({ inicio: '2026-11-10', geraDesde: '2026-11-10' });
  const f = fraseDoMes(dados([rec(100000, '2026-12-01')], [r]), '2026-12', HOJE);
  expect(texto(f)).toBe(`Dezembro vai fechar no azul: devem sobrar ${R(90000)}.`);
});

test('só transferência é mês sem lançamentos', () => {
  const f = fraseDoMes(dados([mov({ tipo: 'transferencia', valor: 5000, data: '2026-12-03', contaDestinoId: 'd' })]), '2026-12', HOJE);
  expect(f).toEqual({ humor: 'tranquilo', bip: 'Bip.', partes: [{ texto: 'Ainda não tem nada lançado em dezembro.' }] });
  expect(texto(fraseDoMes(dados([]), '2026-11', HOJE))).toBe('Novembro não teve lançamentos.');
});

test('começo do mês só com salário previsto já fala a previsão', () => {
  const f = fraseDoMes(dados([rec(300000, '2026-12-05', { situacao: 'prevista' })]), '2026-12', HOJE);
  expect(f.humor).toBe('feliz');
  expect(texto(f)).toBe(`Dezembro vai fechar no azul: devem sobrar ${R(300000)}.`);
});

test('"Sem categoria" nunca é a vilã', () => {
  const comOutra = fraseDoMes(dados([rec(500000, '2026-11-01'), desp(90000, '2026-11-02'), desp(10000, '2026-11-03', { categoriaId: 'cat:moradia' })]), '2026-11', HOJE);
  expect(texto(comOutra).endsWith('O que mais pesou foi Moradia.')).toBe(true);
  const so = fraseDoMes(dados([rec(500000, '2026-11-01'), desp(90000, '2026-11-02')]), '2026-11', HOJE);
  expect(texto(so)).toBe(`Novembro fechou no azul: sobraram ${R(410000)}.`);
});

test('valor e categoria vêm destacados, e o valor não quebra de linha', () => {
  const f = fraseDoMes(dados([rec(300000, '2026-11-05'), desp(50000, '2026-11-08', { categoriaId: 'cat:mercado' })]), '2026-11', HOJE);
  const destaques = f.partes.filter((p) => p.destaque).map((p) => p.texto);
  expect(destaques).toEqual([R(250000), 'Alimentação']);
  expect(destaques[0]).toContain(' ');
});

test('só o valor é marcado para não quebrar; o nome da categoria pode quebrar', () => {
  const f = fraseDoMes(dados([rec(300000, '2026-11-05'), desp(50000, '2026-11-08', { categoriaId: 'cat:mercado' })]), '2026-11', HOJE);
  expect(f.partes.filter((p) => p.valor).map((p) => p.texto)).toEqual([R(250000)]);
});
