import { fonteEstagio } from '../../../src/modulos/estagio/agenda';
import type { ConfigEstagio } from '../../../src/modulos/estagio/modelo';
import { repositorioEstagio, salvarConfig } from '../../../src/modulos/estagio/repositorios';
import { repositoriosFaculdade } from '../../../src/modulos/faculdade/repositorios';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

const base = { estagio: 'III' as const, diasSemana: [1, 3], horasPorDia: 5, inicio: '2032-03-01', cargaTotal: 60, prazoRelatorioDias: 20 };

test('o Estágio sincroniza, sobe o arquivo para a versão 9 e substitui Relatórios', () => {
  expect(TABELAS_SINCRONIZAVEIS).toContain('estagio');
  expect(VERSAO_ESQUEMA).toBe(9);
  expect(areaPorId('estagio')).toMatchObject({ nome: 'Estágio', pronta: true });
});

test('configurar cria a disciplina na Faculdade, os documentos padrão e o relatório', async () => {
  const db = await bancoPronto();
  await salvarConfig(db, { ...base, orientadora: 'Prof.ª Andressa', aula: { diaSemana: 3, inicio: '18:00', fim: '20:00' } });
  const cfg = (await repositorioEstagio(db).obter('config')) as ConfigEstagio;
  const disc = await repositoriosFaculdade(db).disciplinas.obter(cfg.disciplinaId!);
  expect(disc).toMatchObject({ nome: 'Estágio III – Gestão Escolar', professor: 'Prof.ª Andressa', cargaHoraria: 60, arquivada: false, horarios: [{ diaSemana: 3, inicio: '18:00', fim: '20:00' }] });
  const itens = await repositorioEstagio(db).listar();
  expect(itens.filter((i) => i.tipo === 'documento')).toHaveLength(9);
  expect(itens.some((i) => i.id === 'relatorio-III')).toBe(true);

  // Salvar de novo não duplica nada.
  await salvarConfig(db, { ...base, orientadora: 'Prof.ª Andressa' });
  expect((await repositorioEstagio(db).listar()).filter((i) => i.tipo === 'documento')).toHaveLength(9);
  expect(await repositoriosFaculdade(db).disciplinas.listar()).toHaveLength(1);
});

test('trocar para o Estágio IV conclui a disciplina antiga e começa a documentação nova', async () => {
  const db = await bancoPronto();
  await salvarConfig(db, base);
  await salvarConfig(db, { ...base, estagio: 'IV' });
  const discs = await repositoriosFaculdade(db).disciplinas.listar();
  expect(discs.map((d) => [d.nome, d.arquivada])).toEqual(expect.arrayContaining([['Estágio III – Gestão Escolar', true], ['Estágio IV – Ambiente Não Escolar', false]]));
  const docs = (await repositorioEstagio(db).listar()).filter((i) => i.tipo === 'documento');
  expect(docs).toHaveLength(18);
});

test('dias de estágio, prazos de documentos e a entrega do relatório vão para o Calendário', async () => {
  const db = await bancoPronto();
  await salvarConfig(db, { ...base, horaEntrada: '07:00' });
  const repo = repositorioEstagio(db);
  const tce = (await repo.listar()).find((i) => i.tipo === 'documento' && i.nome.includes('TCE'))!;
  await repo.atualizar(tce.id, { prazo: '2032-03-05' });
  const marco = await fonteEstagio.itens('2032-03-01', '2032-03-07', db);
  expect(marco.map((i) => i.titulo)).toEqual(['Estágio III · Gestão Escolar', 'Estágio III · Gestão Escolar', 'Prazo: Termo de Compromisso de Estágio (TCE)']);
  expect(marco[0]).toMatchObject({ chave: 'estagio:dia:2032-03-01', diaInteiro: false, modulo: 'estagio' });
  const abril = await fonteEstagio.itens('2032-04-01', '2032-04-30', db);
  expect(abril.at(-1)).toMatchObject({ titulo: 'Entrega do relatório do Estágio III', inicio: '2032-04-27' });
});
