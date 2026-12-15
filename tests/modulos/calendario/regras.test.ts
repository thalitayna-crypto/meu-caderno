import type { Compromisso } from '../../../src/modulos/calendario/modelo';
import { gradeDoMes, linkGoogleAgenda, momento, ocorrencias, validarCompromisso } from '../../../src/modulos/calendario/regras';

const base = { id: 'c1', criadoEm: '', atualizadoEm: '', aparelho: 'a' };
const comp = (c: Partial<Compromisso>): Compromisso => ({ ...base, titulo: 'Dentista', dia: '2026-12-15', repeticao: 'nao', ...c });

test('sem repetição: só o próprio dia, se estiver no intervalo', () => {
  expect(ocorrencias(comp({}), '2026-12-01', '2026-12-31')).toEqual(['2026-12-15']);
  expect(ocorrencias(comp({}), '2026-12-16', '2026-12-31')).toEqual([]);
});

test('toda semana, a partir do dia e até o fim', () => {
  const c = comp({ dia: '2026-12-01', repeticao: 'semanal', ate: '2026-12-22' });
  expect(ocorrencias(c, '2026-12-10', '2027-01-31')).toEqual(['2026-12-15', '2026-12-22']);
  expect(ocorrencias(c, '2026-11-01', '2026-11-30')).toEqual([]);
});

test('todo mês no mesmo dia; dia 31 cai no último dia dos meses curtos', () => {
  const c = comp({ dia: '2026-01-31', repeticao: 'mensal' });
  expect(ocorrencias(c, '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('todo ano; 29 de fevereiro vira 28 nos anos não bissextos', () => {
  const niver = comp({ dia: '2024-02-29', repeticao: 'anual' });
  expect(ocorrencias(niver, '2025-01-01', '2028-12-31')).toEqual(['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  expect(ocorrencias(comp({ dia: '2026-03-10', repeticao: 'anual' }), '2026-01-01', '2026-02-28')).toEqual([]);
});

test('momento converte o horário de São Paulo para o instante exato', () => {
  expect(momento('2026-12-15', '09:30')).toBe('2026-12-15T12:30:00.000Z');
  expect(momento('2026-12-15', '22:00')).toBe('2026-12-16T01:00:00.000Z');
});

test('grade do mês começa no primeiro dia da semana escolhido e tem semanas inteiras', () => {
  const seg = gradeDoMes('2026-12', 'segunda');
  expect(seg[0]).toBe('2026-11-30');
  expect(seg.length % 7).toBe(0);
  expect(seg.at(-1)).toBe('2027-01-03');
  expect(gradeDoMes('2026-12', 'domingo')[0]).toBe('2026-11-29');
});

test('link do Google Agenda: dia todo, com hora e com repetição', () => {
  const dia = new URL(linkGoogleAgenda(comp({ local: 'Clínica', notas: 'Levar exames' }), '2026-12-15'));
  expect(dia.origin + dia.pathname).toBe('https://calendar.google.com/calendar/render');
  expect(dia.searchParams.get('action')).toBe('TEMPLATE');
  expect(dia.searchParams.get('text')).toBe('Dentista');
  expect(dia.searchParams.get('dates')).toBe('20261215/20261216');
  expect(dia.searchParams.get('location')).toBe('Clínica');
  expect(dia.searchParams.get('details')).toBe('Levar exames');

  const hora = new URL(linkGoogleAgenda(comp({ hora: '23:30' }), '2026-12-15'));
  expect(hora.searchParams.get('dates')).toBe('20261215T233000/20261216T003000');
  expect(hora.searchParams.get('ctz')).toBe('America/Sao_Paulo');

  const fim = new URL(linkGoogleAgenda(comp({ hora: '09:00', horaFim: '10:15', repeticao: 'semanal', ate: '2027-03-01' }), '2026-12-15'));
  expect(fim.searchParams.get('dates')).toBe('20261215T090000/20261215T101500');
  expect(fim.searchParams.get('recur')).toBe('RRULE:FREQ=WEEKLY;UNTIL=20270301');
});

test('validação do formulário', () => {
  expect(validarCompromisso({ titulo: '  ', dia: '2026-12-15', repeticao: 'nao' })).toBe('Dê um nome ao compromisso.');
  expect(validarCompromisso({ titulo: 'Aula', dia: '', repeticao: 'nao' })).toBe('Escolha o dia.');
  expect(validarCompromisso({ titulo: 'Aula', dia: '2026-12-15', hora: '10:00', horaFim: '09:00', repeticao: 'nao' })).toBe('O fim precisa ser depois do início.');
  expect(validarCompromisso({ titulo: 'Aula', dia: '2026-12-15', horaFim: '09:00', repeticao: 'nao' })).toBe('Para ter fim, escolha também o início.');
  expect(validarCompromisso({ titulo: 'Aula', dia: '2026-12-15', repeticao: 'semanal', ate: '2026-12-01' })).toBe('A repetição precisa terminar depois do primeiro dia.');
  expect(validarCompromisso({ titulo: 'Aula', dia: '2026-12-15', hora: '09:00', horaFim: '10:00', repeticao: 'semanal' })).toBeNull();
});
