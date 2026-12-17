import { fonteEstagio } from '../../../src/modulos/estagio/agenda';
import { type ConfigEstagio, type Documento, ETAPAS_PORTAL, etapaAtual } from '../../../src/modulos/estagio/modelo';
import { datasDoChamado, falasDoPortal } from '../../../src/modulos/estagio/regras';
import { marcarPasso, repositorioEstagio, salvarConfig, salvarPortal } from '../../../src/modulos/estagio/repositorios';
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

test('chamado do portal: os passos marcam o checklist do TCE e o prazo de envio vai para o Calendário', async () => {
  const db = await bancoPronto();
  await salvarConfig(db, base);
  await salvarPortal(db, 'III', { geradoEm: '2032-02-02', prazoEnvioTce: '2032-02-20' });
  for (const p of ['g3', 'a2', 'a5', 'a6']) await marcarPasso(db, 'III', p, true);
  const tce = () => repositorioEstagio(db).listar().then((l) => l.find((i) => i.tipo === 'documento' && i.nome.includes('TCE')) as Documento);
  let doc = await tce();
  const marcado = (t: string) => doc.checklist.find((c) => c.texto === t)?.feito;
  expect([marcado('Gerado no portal'), marcado('Assinado pela Unidade Concedente'), marcado('Três carimbos')]).toEqual([true, true, false]);
  expect(doc.status).toBe('andamento');
  await marcarPasso(db, 'III', 'a7', true);
  doc = await tce();
  expect(marcado('Três carimbos')).toBe(true);

  expect((await fonteEstagio.itens('2032-02-16', '2032-02-22', db)).map((i) => i.titulo)).toContain('Enviar o TCE assinado no portal');
  await marcarPasso(db, 'III', 'e2', true);
  expect((await fonteEstagio.itens('2032-02-16', '2032-02-22', db)).map((i) => i.titulo)).not.toContain('Enviar o TCE assinado no portal');
});

test('datas do chamado contam dias úteis e o robô avisa quando o início fica cedo demais', () => {
  // Gerado numa segunda: 15 dias úteis depois cai na segunda três semanas à frente.
  expect(datasDoChamado('2032-02-02')).toEqual({ inicioMinimo: '2032-02-23', chegadaDe: '2032-02-11', chegadaAte: '2032-02-16' });
  const cfg = { tipo: 'config' as const, ...base, inicio: '2032-02-16' };
  const falas = falasDoPortal({ tipo: 'portal', estagio: 'III', feitos: ['g1'], geradoEm: '2032-02-02' }, cfg, '2032-02-03', false);
  expect(falas.map((f) => f.texto).join(' ')).toMatch(/menos de 15 dias úteis/);
  expect(etapaAtual(ETAPAS_PORTAL.flatMap((e) => e.passos.map((p) => p.id)))).toBeUndefined();
});
