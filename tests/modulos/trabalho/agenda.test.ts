import { itensNoIntervalo } from '../../../src/nucleo/agenda';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import '../../../src/modulos/trabalho';
import { repositorioItens } from '../../../src/modulos/trabalho/repositorios';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

test('o Trabalho sincroniza e o arquivo sobe para a versão 5', () => {
  expect(TABELAS_SINCRONIZAVEIS).toEqual(expect.arrayContaining(['trabalhoFichas', 'trabalhoItens']));
  expect(VERSAO_ESQUEMA).toBe(5);
  expect(areaPorId('trabalho').pronta).toBe(true);
});

test('eventos da escola, prazos e lembretes para os pais entram no calendário geral', async () => {
  const db = await bancoPronto();
  const repo = repositorioItens(db);
  await repo.criar({ tipo: 'evento', titulo: 'Festa de Natal', dia: '2026-12-18', hora: '14:00', horaFim: '16:00' });
  await repo.criar({ tipo: 'tarefa', titulo: 'Relatório', dia: '2026-12-17', prioridade: 'alta', status: 'a-fazer', relatorio: true });
  await repo.criar({ tipo: 'tarefa', titulo: 'Feita', dia: '2026-12-17', prioridade: 'media', status: 'feito' });
  await repo.criar({ tipo: 'lembrete', texto: 'Mandar fralda', dia: '2026-12-16', comunicado: false });
  await repo.criar({ tipo: 'lembrete', texto: 'Já avisei', dia: '2026-12-16', comunicado: true });
  await repo.criar({ tipo: 'nota', categoria: 'recado', titulo: 'Não entra' });
  const itens = (await itensNoIntervalo('2026-12-14', '2026-12-20', db)).filter((i) => i.modulo === 'trabalho');
  expect(itens.map((i) => [i.titulo, i.rota])).toEqual(expect.arrayContaining([
    ['Escola: Festa de Natal', '/trabalho/calendario'],
    ['Prazo de relatório: Relatório', '/trabalho/demandas'],
    ['Avisar os pais: Mandar fralda', '/trabalho/pais'],
  ]));
  expect(itens).toHaveLength(3);
  expect(itens.find((i) => i.titulo === 'Escola: Festa de Natal')).toMatchObject({ inicio: '2026-12-18T17:00:00.000Z', fim: '2026-12-18T19:00:00.000Z', diaInteiro: false });
});
