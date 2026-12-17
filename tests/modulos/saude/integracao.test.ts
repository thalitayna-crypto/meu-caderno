import { fonteSaude } from '../../../src/modulos/saude/agenda';
import type { Evento, Rotina } from '../../../src/modulos/saude/modelo';
import { finalizarEvento, repositorioSaude, salvarPlano } from '../../../src/modulos/saude/repositorios';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

test('a Saúde sincroniza e o arquivo sobe para a versão 8', () => {
  expect(TABELAS_SINCRONIZAVEIS).toContain('saude');
  expect(VERSAO_ESQUEMA).toBeGreaterThanOrEqual(8);
  expect(areaPorId('saude').pronta).toBe(true);
});

test('consultas agendadas vão para o Calendário; realizadas e canceladas não', async () => {
  const db = await bancoPronto();
  const repo = repositorioSaude(db);
  const m = await repo.criar({ tipo: 'medico', nome: 'Dra. Mariana', especialidade: 'Dermatologia', atendimento: 'plano', confianca: true });
  const e = await repo.criar({ tipo: 'evento', categoria: 'consulta', medicoId: m.id, dia: '2026-12-20', hora: '15:00', status: 'agendado', checklist: [] });
  await repo.criar({ tipo: 'evento', categoria: 'exame', titulo: 'Hemograma', dia: '2026-12-21', status: 'agendado', checklist: [] });
  await repo.criar({ tipo: 'evento', categoria: 'exame', titulo: 'Raio X', dia: '2026-12-22', status: 'cancelado', checklist: [] });
  const itens = await fonteSaude.itens('2026-12-01', '2026-12-31', db);
  expect(itens).toEqual([
    expect.objectContaining({ chave: `saude:evento:${e.id}`, titulo: 'Consulta com Dra. Mariana', diaInteiro: false, rota: `/saude/consulta/${e.id}` }),
    expect.objectContaining({ titulo: 'Hemograma', inicio: '2026-12-21', diaInteiro: true }),
  ]);
});

test('finalizar um exame de rotina guarda as notas e atualiza a última vez da rotina', async () => {
  const db = await bancoPronto();
  const repo = repositorioSaude(db);
  const r = (await repo.criar({ tipo: 'rotina', nome: 'Exame de sangue', frequenciaMeses: 12, ultima: '2025-01-10' })) as Rotina;
  const e = (await repo.criar({ tipo: 'evento', categoria: 'exame', titulo: 'Hemograma', dia: '2026-12-16', status: 'agendado', rotinaId: r.id, checklist: [] })) as Evento;
  await finalizarEvento(db, e, { checklist: [{ id: '1', texto: 'Levar pedido', feito: true }], notas: 'Tudo certo', avaliacao: 5 });
  expect(await repo.obter(e.id)).toMatchObject({ status: 'realizado', notas: 'Tudo certo', avaliacao: 5 });
  expect(await repo.obter(r.id)).toMatchObject({ ultima: '2026-12-16' });
});

test('o plano começa com o Hapvida e o checklist padrão', async () => {
  const db = await bancoPronto();
  await salvarPlano(db, { carteirinha: '123' });
  expect(await repositorioSaude(db).obter('plano')).toMatchObject({ nome: 'Hapvida Nosso Plano Amplo', carteirinha: '123', checklistPadrao: expect.arrayContaining(['Sintomas atuais']) });
});
