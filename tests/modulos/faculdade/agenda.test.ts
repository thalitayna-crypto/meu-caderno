import { itensNoIntervalo } from '../../../src/nucleo/agenda';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import '../../../src/modulos/faculdade';
import { repositoriosFaculdade } from '../../../src/modulos/faculdade/repositorios';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

test('disciplinas e avaliações sincronizam; o arquivo sobe para a versão 4', () => {
  expect(TABELAS_SINCRONIZAVEIS).toEqual(expect.arrayContaining(['disciplinas', 'avaliacoes']));
  expect(VERSAO_ESQUEMA).toBe(4);
  expect(areaPorId('faculdade').pronta).toBe(true);
});

test('aulas e avaliações entram na agenda, abrindo a página da disciplina', async () => {
  const db = await bancoPronto();
  const { disciplinas, avaliacoes } = repositoriosFaculdade(db);
  const calc = await disciplinas.criar({
    nome: 'Cálculo I', horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40', sala: 'B12' }], mediaMinima: 6, faltas: 0, arquivada: false,
  });
  const antiga = await disciplinas.criar({ nome: 'Antiga', horarios: [{ diaSemana: 1, inicio: '10:00', fim: '11:00' }], mediaMinima: 6, faltas: 0, arquivada: true });
  const p1 = await avaliacoes.criar({ disciplinaId: calc.id, titulo: 'P1', tipo: 'prova', data: '2026-12-16', hora: '08:00', peso: 1, notaMaxima: 10, entregue: false });
  await avaliacoes.criar({ disciplinaId: antiga.id, titulo: 'Da arquivada', tipo: 'prova', data: '2026-12-16', peso: 1, notaMaxima: 10, entregue: false });

  const itens = (await itensNoIntervalo('2026-12-14', '2026-12-20', db)).filter((i) => i.modulo === 'faculdade');
  expect(itens).toEqual([
    {
      chave: `faculdade:aula:${calc.id}:2026-12-14:08:00`, modulo: 'faculdade', titulo: 'Aula de Cálculo I (B12)',
      inicio: '2026-12-14T11:00:00.000Z', fim: '2026-12-14T12:40:00.000Z', diaInteiro: false,
      origem: { tabela: 'disciplinas', id: calc.id }, rota: `/faculdade/${calc.id}`,
    },
    {
      chave: `faculdade:aval:${p1.id}`, modulo: 'faculdade', titulo: 'Prova: P1 (Cálculo I)',
      inicio: '2026-12-16T11:00:00.000Z', diaInteiro: false,
      origem: { tabela: 'avaliacoes', id: p1.id }, rota: `/faculdade/${calc.id}`,
    },
  ]);
});
