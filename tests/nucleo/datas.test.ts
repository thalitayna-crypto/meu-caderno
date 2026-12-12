import {
  hojeISO, semanaDe, saudacaoPara, formatarDiaLongo, formatarDiaCurto, diaDaSemanaCurto, diasEntre,
  mesDe, primeiroDiaDoMes, ultimoDiaDoMes, somarMeses, formatarMes,
} from '../../src/nucleo/datas';

test('hojeISO usa o fuso de São Paulo', () => {
  expect(hojeISO(new Date('2026-12-13T02:30:00Z'))).toBe('2026-12-12');
  expect(hojeISO(new Date('2026-12-13T03:30:00Z'))).toBe('2026-12-13');
});

test('semanaDe começando na segunda', () => {
  // 12/12/2026 é sábado
  const s = semanaDe('2026-12-12', 'segunda');
  expect(s).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
});

test('semanaDe quando hoje é domingo e a semana começa na segunda', () => {
  const s = semanaDe('2026-12-13', 'segunda');
  expect(s[0]).toBe('2026-12-07');
  expect(s[6]).toBe('2026-12-13');
});

test('semanaDe começando no domingo', () => {
  expect(semanaDe('2026-12-12', 'domingo')[0]).toBe('2026-12-06');
  expect(semanaDe('2026-12-13', 'domingo')[0]).toBe('2026-12-13');
});

test('saudacaoPara nas fronteiras', () => {
  expect(saudacaoPara(4)).toBe('Boa noite!');
  expect(saudacaoPara(5)).toBe('Bom dia!');
  expect(saudacaoPara(11)).toBe('Bom dia!');
  expect(saudacaoPara(12)).toBe('Boa tarde!');
  expect(saudacaoPara(17)).toBe('Boa tarde!');
  expect(saudacaoPara(18)).toBe('Boa noite!');
  expect(saudacaoPara(0)).toBe('Boa noite!');
});

test('formatos de dia', () => {
  expect(formatarDiaLongo('2026-12-11')).toBe('Sexta, 11 de dezembro');
  expect(formatarDiaLongo('2026-12-12')).toBe('Sábado, 12 de dezembro');
  expect(formatarDiaLongo('2026-12-14')).toBe('Segunda, 14 de dezembro');
  expect(formatarDiaCurto('2026-12-11')).toBe('sex, 11 dez');
  expect(diaDaSemanaCurto('2026-12-13')).toBe('dom');
});

test('dia sem horário não muda de dia em outro fuso', () => {
  const tz = process.env.TZ;
  process.env.TZ = 'Pacific/Honolulu';
  try {
    expect(formatarDiaLongo('2026-12-15')).toContain('15');
    expect(semanaDe('2026-12-15', 'segunda')[1]).toBe('2026-12-15');
  } finally {
    process.env.TZ = tz;
  }
});

test('diasEntre', () => {
  expect(diasEntre('2026-12-12', '2026-12-15')).toBe(3);
  expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
  expect(diasEntre('2026-12-15', '2026-12-12')).toBe(-3);
});

test('último dia do mês considera fevereiro bissexto', () => {
  expect(ultimoDiaDoMes('2028-02')).toBe('2028-02-29');
  expect(ultimoDiaDoMes('2027-02')).toBe('2027-02-28');
  expect(primeiroDiaDoMes('2026-12')).toBe('2026-12-01');
  expect(somarMeses('2026-12', 1)).toBe('2027-01');
  expect(somarMeses('2026-01', -1)).toBe('2025-12');
  expect(mesDe('2026-12-12')).toBe('2026-12');
  expect(formatarMes('2026-12')).toBe('dezembro de 2026');
});
