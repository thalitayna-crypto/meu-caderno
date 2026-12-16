import type { Avaliacao, Disciplina } from '../../../src/modulos/faculdade/modelo';
import {
  aulasDoDia, aulasNoIntervalo, cargaHoraria, filtrarTarefas, lembrete, mediaAtual, notaNecessaria, perigoDeFaltas,
  progressoDoSemestre, proximaAula, proximaCorLivre, situacaoDaDisciplina, slotsDoAva, statusDe,
} from '../../../src/modulos/faculdade/regras';

const base = { criadoEm: '', atualizadoEm: '', aparelho: 'a' };
const disc = (d: Partial<Disciplina> = {}): Disciplina => ({
  ...base, id: 'd1', nome: 'Cálculo I', horarios: [], mediaMinima: 6, faltas: 0, arquivada: false, ...d,
});
let n = 0;
const aval = (a: Partial<Avaliacao>): Avaliacao => ({
  ...base, id: `a${n++}`, disciplinaId: 'd1', titulo: 'P1', tipo: 'prova', data: '2026-12-15', peso: 1, notaMaxima: 10, entregue: false, ...a,
});
const semestre = { inicio: '2026-08-03', fim: '2026-12-19' };

test('progresso do semestre: porcentagem do período e dias que faltam', () => {
  // 138 dias no período; 2026-12-16 é o dia 135.
  const p = progressoDoSemestre(semestre, '2026-12-16');
  expect(p.diasRestantes).toBe(3);
  expect(p.fracao).toBeCloseTo(135 / 138, 3);
  expect(progressoDoSemestre(semestre, '2026-07-01')).toMatchObject({ fracao: 0, diasRestantes: 138 });
  expect(progressoDoSemestre(semestre, '2027-01-10')).toMatchObject({ fracao: 1, diasRestantes: 0 });
});

test('aulas sem período próprio seguem as datas do semestre', () => {
  const d = disc({ horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40' }] });
  expect(aulasNoIntervalo(d, '2026-12-01', '2026-12-31', semestre).map((a) => a.dia)).toEqual(['2026-12-07', '2026-12-14']);
});

test('carga horária cumprida: proporcional às aulas já dadas, ou ao tempo do semestre sem horários', () => {
  // Segundas de 2026-12-01 a 2026-12-28: 7, 14, 21, 28 → em 16/12, 2 de 4 aulas.
  const comAulas = disc({ cargaHoraria: 60, horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40' }], inicio: '2026-12-01', fim: '2026-12-28' });
  const online = disc({ id: 'd2', cargaHoraria: 40, modalidade: 'online' });
  const semCarga = disc({ id: 'd3' });
  const c = cargaHoraria([comAulas, online, semCarga], semestre, '2026-12-16');
  expect(c.total).toBe(100);
  expect(c.cumprida).toBeCloseTo(30 + 40 * (135 / 138), 1);
  expect(cargaHoraria([comAulas], undefined, '2026-12-16')).toEqual({ total: 60, cumprida: 30 });
});

test('ponto extra soma direto na média, até 10', () => {
  expect(mediaAtual([aval({ nota: 7 }), aval({ tipo: 'questionario', extra: true, nota: 1, notaMaxima: 1 }), aval({ tipo: 'questionario', extra: true, nota: 0.5, notaMaxima: 1 })])).toBe(8.5);
  expect(mediaAtual([aval({ nota: 9.5 }), aval({ extra: true, nota: 1, notaMaxima: 1 })])).toBe(10);
  expect(mediaAtual([aval({ extra: true, nota: 1, notaMaxima: 1 })])).toBeNull();
});

test('nota necessária nas avaliações que faltam para chegar à média', () => {
  // (8×2 + x×2) / 4 ≥ 6 → x ≥ 4
  expect(notaNecessaria([aval({ nota: 8, peso: 2 }), aval({ peso: 2 })], 6)).toBe(4);
  // com 1 ponto extra garantido: (8×2 + x×2)/4 + 1 ≥ 6 → x ≥ 2
  expect(notaNecessaria([aval({ nota: 8, peso: 2 }), aval({ peso: 2 }), aval({ extra: true, nota: 1, notaMaxima: 1 })], 6)).toBe(2);
  expect(notaNecessaria([aval({ nota: 8 })], 6)).toBeNull();
  expect(notaNecessaria([aval({ nota: 1, peso: 3 }), aval({ peso: 1 })], 6)).toBeGreaterThan(10);
});

test('status das tarefas: registros antigos usam "entregue"', () => {
  expect(statusDe(aval({ entregue: true }))).toBe('entregue');
  expect(statusDe(aval({}))).toBe('nao-iniciado');
  expect(statusDe(aval({ status: 'em-andamento' }))).toBe('em-andamento');
});

test('lembretes por prazo', () => {
  expect(lembrete('2026-12-16', '2026-12-16')).toBe('Hoje');
  expect(lembrete('2026-12-17', '2026-12-16')).toBe('Amanhã');
  expect(lembrete('2026-12-19', '2026-12-16')).toBe('Faltam 3 dias');
  expect(lembrete('2026-12-15', '2026-12-16')).toBe('Atrasada há 1 dia');
  expect(lembrete('2026-12-10', '2026-12-16')).toBe('Atrasada há 6 dias');
});

test('filtros de tarefas: prazo, disciplina e prioridade', () => {
  const hoje = '2026-12-16';
  const lista = [
    aval({ titulo: 'atrasada', tipo: 'lista', data: '2026-12-10' }),
    aval({ titulo: 'hoje', tipo: 'trabalho', data: hoje, prioridade: 'alta' }),
    aval({ titulo: 'semana', tipo: 'projeto', data: '2026-12-22', disciplinaId: 'd2' }),
    aval({ titulo: 'longe', tipo: 'atividade', data: '2027-01-30' }),
    aval({ titulo: 'feita', tipo: 'atividade', data: '2026-12-12', status: 'entregue', entregue: true }),
  ];
  const nomes = (f: Parameters<typeof filtrarTarefas>[1]) => filtrarTarefas(lista, f, hoje).map((a) => a.titulo);
  expect(nomes({ prazo: 'todas' })).toEqual(['atrasada', 'hoje', 'semana', 'longe']);
  expect(nomes({ prazo: 'hoje' })).toEqual(['hoje']);
  expect(nomes({ prazo: 'semana' })).toEqual(['atrasada', 'hoje', 'semana']);
  expect(nomes({ prazo: 'atrasadas' })).toEqual(['atrasada']);
  expect(nomes({ prazo: 'entregues' })).toEqual(['feita']);
  expect(nomes({ prazo: 'todas', disciplinaId: 'd2' })).toEqual(['semana']);
  expect(nomes({ prazo: 'todas', prioridade: 'alta' })).toEqual(['hoje']);
});

test('situação da disciplina: em dia, atenção, atrasada, concluída', () => {
  const hoje = '2026-12-16';
  expect(situacaoDaDisciplina(disc({}), [aval({ nota: 8 })], hoje)).toBe('em-dia');
  expect(situacaoDaDisciplina(disc({}), [aval({ nota: 4 })], hoje)).toBe('atencao');
  expect(situacaoDaDisciplina(disc({ faltas: 9, limiteFaltas: 10 }), [], hoje)).toBe('atencao');
  expect(situacaoDaDisciplina(disc({}), [aval({ tipo: 'trabalho', data: '2026-12-01' })], hoje)).toBe('atrasada');
  expect(situacaoDaDisciplina(disc({ faltas: 11, limiteFaltas: 10 }), [], hoje)).toBe('atrasada');
  expect(situacaoDaDisciplina(disc({ arquivada: true }), [aval({ tipo: 'trabalho', data: '2026-12-01' })], hoje)).toBe('concluida');
});

test('perigo de faltas: perto do limite (20% ou 2 faltas)', () => {
  expect(perigoDeFaltas(disc({ faltas: 5, limiteFaltas: 15 }))).toBe(false);
  expect(perigoDeFaltas(disc({ faltas: 12, limiteFaltas: 15 }))).toBe(true);
  expect(perigoDeFaltas(disc({ faltas: 3, limiteFaltas: 4 }))).toBe(true);
  expect(perigoDeFaltas(disc({ faltas: 3 }))).toBe(false);
});

test('aulas de hoje e próxima aula', () => {
  const calc = disc({ horarios: [{ diaSemana: 3, inicio: '10:00', fim: '11:40' }, { diaSemana: 3, inicio: '08:00', fim: '09:40' }] });
  const fis = disc({ id: 'd2', nome: 'Física', horarios: [{ diaSemana: 4, inicio: '19:00', fim: '20:40' }] });
  // 2026-12-16 é quarta.
  expect(aulasDoDia([calc, fis], '2026-12-16').map((a) => a.horario.inicio)).toEqual(['08:00', '10:00']);
  expect(proximaAula([calc, fis], '2026-12-16', '09:00')).toMatchObject({ dia: '2026-12-16', horario: { inicio: '10:00' } });
  expect(proximaAula([calc, fis], '2026-12-16', '12:00')).toMatchObject({ dia: '2026-12-17', disciplina: { nome: 'Física' } });
  expect(proximaAula([], '2026-12-16', '12:00')).toBeNull();
});

test('questionários do AVA: 2 nas híbridas (ponto extra), 4 e a AV2 nas online', () => {
  const hib = disc({ modalidade: 'hibrida' });
  const feito = aval({ tipo: 'questionario', titulo: 'Questionário 1', extra: true, notaMaxima: 1 });
  const slots = slotsDoAva(hib, [feito]);
  expect(slots.map((s) => [s.titulo, Boolean(s.avaliacao)])).toEqual([['Questionário 1', true], ['Questionário 2', false]]);
  expect(slots[1].predefinido).toMatchObject({ tipo: 'questionario', notaMaxima: 1, extra: true, hora: '23:59' });

  const dol = slotsDoAva(disc({ modalidade: 'online' }), []);
  expect(dol.map((s) => s.titulo)).toEqual(['Questionário 1', 'Questionário 2', 'Questionário 3', 'Questionário 4', 'AV2']);
  expect(dol[0].predefinido).toMatchObject({ notaMaxima: 10, extra: false });
  expect(dol[4].predefinido).toMatchObject({ tipo: 'prova' });
  expect(slotsDoAva(disc({}), [])).toEqual([]);
});

test('cor livre para a próxima disciplina', () => {
  expect(proximaCorLivre([])).toBe('rosa');
  expect(proximaCorLivre([disc({ cor: 'rosa' }), disc({ cor: 'azul' })])).toBe('verde');
});
