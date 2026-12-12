import type { DadosFinancas } from '../../../src/modulos/financas/nucleo/dados';
import type { Recorrencia } from '../../../src/modulos/financas/nucleo/modelo';
import { datasDaRegra, ocorrenciasPendentes, proximaOcorrencia } from '../../../src/modulos/financas/nucleo/recorrencia';

function regra(campos: Partial<Recorrencia>): Recorrencia {
  return {
    id: 'r',
    criadoEm: '',
    atualizadoEm: '',
    aparelho: 'a',
    tipo: 'despesa',
    valor: 1000,
    descricao: 'Aluguel',
    contaId: 'c1',
    frequencia: 'mensal',
    inicio: '2026-01-01',
    geraDesde: '2026-01-01',
    ...campos,
  };
}

const vazio: DadosFinancas = { contas: [], categorias: [], movimentacoes: [], recorrencias: [], resolvidas: new Set() };

test('mensal no dia 31 cai no último dia dos meses curtos', () => {
  const r = regra({ frequencia: 'mensal', inicio: '2027-01-31', geraDesde: '2027-01-31' });
  expect(datasDaRegra(r, '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});

test('anual em 29/02 vira 28/02 em ano não bissexto', () => {
  const r = regra({ frequencia: 'anual', inicio: '2028-02-29', geraDesde: '2028-02-29' });
  expect(datasDaRegra(r, '2028-01-01', '2030-12-31')).toEqual(['2028-02-29', '2029-02-28', '2030-02-28']);
});

test('semanal de 7 em 7 dias', () => {
  expect(datasDaRegra(regra({ frequencia: 'semanal', inicio: '2026-12-01', geraDesde: '2026-12-01' }), '2026-12-01', '2026-12-20')).toEqual([
    '2026-12-01',
    '2026-12-08',
    '2026-12-15',
  ]);
});

test('semanal começando no meio do intervalo segue a contagem desde o início', () => {
  expect(datasDaRegra(regra({ frequencia: 'semanal', inicio: '2026-12-01', geraDesde: '2026-12-01' }), '2026-12-10', '2026-12-31')).toEqual([
    '2026-12-15',
    '2026-12-22',
    '2026-12-29',
  ]);
});

test('não gera antes de geraDesde, nem depois do fim, nem durante a pausa', () => {
  const base = { frequencia: 'mensal' as const, inicio: '2026-01-05' };
  expect(datasDaRegra(regra({ ...base, geraDesde: '2026-12-12' }), '2026-01-01', '2027-01-31')).toEqual(['2027-01-05']);
  expect(datasDaRegra(regra({ ...base, geraDesde: '2026-01-05', fim: '2026-02-10' }), '2026-01-01', '2026-12-31')).toEqual(['2026-01-05', '2026-02-05']);
  expect(datasDaRegra(regra({ ...base, geraDesde: '2026-01-05', pausadaDesde: '2026-03-01' }), '2026-01-01', '2026-12-31')).toEqual([
    '2026-01-05',
    '2026-02-05',
  ]);
});

test('ocorrência resolvida não fica pendente', () => {
  const r = regra({ id: 'r1', frequencia: 'mensal', inicio: '2026-12-05', geraDesde: '2026-12-05' });
  const dados = { ...vazio, recorrencias: [r], resolvidas: new Set(['rec:r1:2026-12-05']) };
  expect(ocorrenciasPendentes(dados, '2026-12-01', '2027-01-31').map((o) => o.id)).toEqual(['rec:r1:2027-01-05']);
});

test('pendentes de várias regras saem ordenadas por data', () => {
  const a = regra({ id: 'a', inicio: '2026-12-20', geraDesde: '2026-12-20' });
  const b = regra({ id: 'b', inicio: '2026-12-03', geraDesde: '2026-12-03' });
  const dados = { ...vazio, recorrencias: [a, b] };
  expect(ocorrenciasPendentes(dados, '2026-12-01', '2026-12-31').map((o) => o.id)).toEqual(['rec:b:2026-12-03', 'rec:a:2026-12-20']);
});

test('próxima ocorrência pula as resolvidas', () => {
  const r = regra({ id: 'r1', inicio: '2026-10-05', geraDesde: '2026-10-05' });
  const resolvidas = new Set(['rec:r1:2026-10-05', 'rec:r1:2026-11-05']);
  expect(proximaOcorrencia(r, resolvidas, '2026-10-05')).toBe('2026-12-05');
  expect(proximaOcorrencia(regra({ ...r, fim: '2026-11-30' }), resolvidas, '2026-10-05')).toBeUndefined();
});
