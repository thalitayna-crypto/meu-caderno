import type { Avaliacao, Disciplina } from '../../../src/modulos/faculdade/modelo';
import {
  aulasNoIntervalo, faltasRestantes, lerNota, mediaAtual, proximasEntregas, situacaoDaMedia, validarDisciplina,
} from '../../../src/modulos/faculdade/regras';

const base = { criadoEm: '', atualizadoEm: '', aparelho: 'a' };
const disc = (d: Partial<Disciplina> = {}): Disciplina => ({
  ...base, id: 'd1', nome: 'Cálculo I', horarios: [], mediaMinima: 6, faltas: 0, arquivada: false, ...d,
});
const aval = (a: Partial<Avaliacao>): Avaliacao => ({
  ...base, id: `a${Math.random()}`, disciplinaId: 'd1', titulo: 'P1', tipo: 'prova', data: '2026-12-15', peso: 1, notaMaxima: 10, entregue: false, ...a,
});

test('aulas: os dias da semana dos horários, dentro do período do semestre', () => {
  // 2026-12-14 é segunda (1); 2026-12-16, quarta (3).
  const d = disc({ horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40', sala: 'B12' }, { diaSemana: 3, inicio: '10:00', fim: '11:40' }], inicio: '2026-12-10', fim: '2026-12-21' });
  expect(aulasNoIntervalo(d, '2026-12-01', '2026-12-31').map((a) => [a.dia, a.horario.inicio])).toEqual([
    ['2026-12-14', '08:00'], ['2026-12-16', '10:00'], ['2026-12-21', '08:00'],
  ]);
  expect(aulasNoIntervalo(disc({ horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40' }] }), '2026-12-14', '2026-12-20')).toHaveLength(1);
  expect(aulasNoIntervalo(disc({ horarios: [{ diaSemana: 1, inicio: '08:00', fim: '09:40' }], arquivada: true }), '2026-12-14', '2026-12-20')).toEqual([]);
});

test('média ponderada pelas notas lançadas, em escala de 0 a 10', () => {
  expect(mediaAtual([aval({ nota: 8, peso: 2 }), aval({ nota: 5, peso: 1 }), aval({ peso: 3 })])).toBe(7);
  expect(mediaAtual([aval({ nota: 18, notaMaxima: 20 })])).toBe(9);
  expect(mediaAtual([aval({})])).toBeNull();
});

test('situação da média', () => {
  expect(situacaoDaMedia(null, 6)).toBe('sem-notas');
  expect(situacaoDaMedia(6, 6)).toBe('na-media');
  expect(situacaoDaMedia(5.9, 6)).toBe('abaixo');
});

test('faltas restantes até o limite', () => {
  expect(faltasRestantes(disc({ faltas: 3, limiteFaltas: 15 }))).toBe(12);
  expect(faltasRestantes(disc({ faltas: 16, limiteFaltas: 15 }))).toBe(-1);
  expect(faltasRestantes(disc({ faltas: 3 }))).toBeNull();
});

test('próximas entregas: sem nota e não entregues, por data, com as atrasadas primeiro', () => {
  const lista = [
    aval({ id: 'futura', data: '2026-12-20' }),
    aval({ id: 'atrasada', data: '2026-12-10' }),
    aval({ id: 'com-nota', data: '2026-12-16', nota: 7 }),
    aval({ id: 'entregue', data: '2026-12-17', entregue: true }),
    aval({ id: 'hoje', data: '2026-12-15' }),
  ];
  expect(proximasEntregas(lista, '2026-12-15').map((a) => [a.id, a.atrasada])).toEqual([['atrasada', true], ['hoje', false], ['futura', false]]);
});

test('lerNota aceita vírgula e recusa o que não é nota', () => {
  expect(lerNota('7,5', 10)).toBe(7.5);
  expect(lerNota(' 10 ', 10)).toBe(10);
  expect(lerNota('', 10)).toBeUndefined();
  expect(lerNota('11', 10)).toBeNull();
  expect(lerNota('-1', 10)).toBeNull();
  expect(lerNota('abc', 10)).toBeNull();
});

test('validação da disciplina', () => {
  expect(validarDisciplina({ nome: ' ', horarios: [], mediaMinima: 6 })).toBe('Dê um nome à disciplina.');
  expect(validarDisciplina({ nome: 'Física', horarios: [{ diaSemana: 1, inicio: '10:00', fim: '09:00' }], mediaMinima: 6 })).toBe('Em cada horário, o fim precisa ser depois do início.');
  expect(validarDisciplina({ nome: 'Física', horarios: [], mediaMinima: 6, inicio: '2026-12-10', fim: '2026-12-01' })).toBe('O semestre precisa terminar depois de começar.');
  expect(validarDisciplina({ nome: 'Física', horarios: [], mediaMinima: 11 })).toBe('A média para passar vai de 0 a 10.');
  expect(validarDisciplina({ nome: 'Física', horarios: [{ diaSemana: 2, inicio: '08:00', fim: '09:40' }], mediaMinima: 7 })).toBeNull();
});
