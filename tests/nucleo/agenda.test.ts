import { registrarFonte, itensNoIntervalo, contarPorDia, type ItemDeAgenda } from '../../src/nucleo/agenda';
import type { Banco } from '../../src/nucleo/banco/banco';
import { AREAS } from '../../src/visual/areas';
import { bancoPronto } from '../ajudantes';

let db: Banco;
beforeAll(async () => { db = await bancoPronto(); });

const item = (chave: string, inicio: string, modulo: ItemDeAgenda['modulo'] = 'saude'): ItemDeAgenda =>
  ({ chave, modulo, titulo: chave, inicio, diaInteiro: false, origem: { tabela: 't', id: chave } });

test('junta as fontes e ordena por início', async () => {
  const a = registrarFonte({ modulo: 'saude', itens: async () => [item('b', '2026-12-12T15:00:00Z')] });
  const b = registrarFonte({ modulo: 'financas', itens: async () => [item('a', '2026-12-12T10:00:00Z', 'financas')] });
  expect((await itensNoIntervalo('2026-12-12', '2026-12-12', db)).map((i) => i.chave)).toEqual(['a', 'b']);
  a(); b();
});

test('chave repetida aparece uma vez', async () => {
  const a = registrarFonte({ modulo: 'saude', itens: async () => [item('x', '2026-12-12T10:00:00Z')] });
  const b = registrarFonte({ modulo: 'saude', itens: async () => [item('x', '2026-12-12T10:00:00Z')] });
  expect(await itensNoIntervalo('2026-12-12', '2026-12-12', db)).toHaveLength(1);
  a(); b();
});

test('desregistrar remove a fonte', async () => {
  const sair = registrarFonte({ modulo: 'saude', itens: async () => [item('x', '2026-12-12T10:00:00Z')] });
  sair();
  expect(await itensNoIntervalo('2026-12-12', '2026-12-12', db)).toEqual([]);
});

test('contarPorDia usa o dia de São Paulo', () => {
  const c = contarPorDia([item('n', '2026-12-12T22:00:00Z'), item('m', '2026-12-13T02:00:00Z', 'financas'), item('d', '2026-12-15')]);
  expect(c).toEqual({ '2026-12-12': ['saude', 'financas'], '2026-12-15': ['saude'] });
});

test('as nove áreas na ordem do menu', () => {
  expect(AREAS.map((a) => a.nome)).toEqual(['Hoje', 'Finanças', 'Calendário', 'Faculdade', 'Trabalho', 'Vida acadêmica', 'Estudos', 'Saúde', 'Relatórios']);
  expect(AREAS.find((a) => a.id === 'financas')?.cor).toBe('#E46F8E');
});
