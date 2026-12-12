import { mesclar, restaurar, vence } from '../../../src/nucleo/sincronizacao/mesclar';
import type { Instantaneo, RegistroBase } from '../../../src/nucleo/banco/tipos';

type R = RegistroBase & { v?: string };
const r = (id: string, atualizadoEm: string, extra: Partial<R> = {}): R =>
  ({ id, criadoEm: '2026-01-01T00:00:00.000Z', atualizadoEm, aparelho: 'a', ...extra });
const inst = (regs: R[], tabela = 'notas'): Instantaneo =>
  ({ formato: 'meu-caderno', versaoEsquema: 1, geradoEm: 'x', tabelas: { [tabela]: regs } });
const pega = (i: Instantaneo, id: string, tabela = 'notas') => i.tabelas[tabela].find((x) => x.id === id) as R;

test('edição mais nova vence', () => {
  const m = mesclar(inst([r('1', '2026-12-01T10:00:00.000Z', { v: 'velho' })]), inst([r('1', '2026-12-01T11:00:00.000Z', { v: 'novo' })]));
  expect(pega(m, '1').v).toBe('novo');
});

test('lápide nova vence edição antiga', () => {
  const m = mesclar(
    inst([r('1', '2026-12-01T10:00:00.000Z', { v: 'x' })]),
    inst([r('1', '2026-12-01T11:00:00.000Z', { excluidoEm: '2026-12-01T11:00:00.000Z' })]),
  );
  expect(pega(m, '1').excluidoEm).toBeTruthy();
});

test('edição nova vence lápide antiga', () => {
  const m = mesclar(
    inst([r('1', '2026-12-01T10:00:00.000Z', { excluidoEm: '2026-12-01T10:00:00.000Z' })]),
    inst([r('1', '2026-12-01T12:00:00.000Z', { v: 'voltou' })]),
  );
  expect(pega(m, '1').excluidoEm).toBeUndefined();
  expect(pega(m, '1').v).toBe('voltou');
});

test('registros novos dos dois lados aparecem', () => {
  const m = mesclar(inst([r('1', '2026-12-01T10:00:00.000Z')]), inst([r('2', '2026-12-01T10:00:00.000Z')]));
  expect(m.tabelas.notas.map((x) => x.id).sort()).toEqual(['1', '2']);
});

test('tabela que só existe num lado entra inteira', () => {
  const m = mesclar(inst([r('1', 't')], 'notas'), inst([r('9', 't')], 'outra'));
  expect(Object.keys(m.tabelas).sort()).toEqual(['notas', 'outra']);
});

test('empate é decidido pelo aparelho, igual nos dois sentidos', () => {
  const a = r('1', '2026-12-01T10:00:00.000Z', { aparelho: 'aaa', v: 'A' });
  const b = r('1', '2026-12-01T10:00:00.000Z', { aparelho: 'bbb', v: 'B' });
  expect(vence(a, b)).toBe(b);
  expect(vence(b, a)).toBe(b);
  expect(pega(mesclar(inst([a]), inst([b])), '1').v).toBe('B');
  expect(pega(mesclar(inst([b]), inst([a])), '1').v).toBe('B');
});

describe('restaurar', () => {
  const copia = inst([r('1', '2026-12-01T10:00:00.000Z', { v: 'original' }), r('2', '2026-12-01T10:00:00.000Z', { v: 'existia' })]);
  const atual = inst([
    r('1', '2026-12-05T10:00:00.000Z', { v: 'editado' }),
    r('2', '2026-12-05T10:00:00.000Z', { excluidoEm: '2026-12-05T10:00:00.000Z' }),
    r('3', '2026-12-05T10:00:00.000Z', { v: 'novo' }),
  ]);
  const agora = '2026-12-12T15:00:00.000Z';
  const res = restaurar(atual, copia, agora, 'eu');

  test('registro editado volta ao valor da cópia', () => {
    expect(pega(res, '1')).toMatchObject({ v: 'original', atualizadoEm: agora, aparelho: 'eu' });
  });
  test('registro excluído depois volta a existir', () => {
    expect(pega(res, '2').excluidoEm).toBeUndefined();
    expect(pega(res, '2').v).toBe('existia');
  });
  test('registro criado depois vira lápide', () => {
    expect(pega(res, '3')).toMatchObject({ excluidoEm: agora, atualizadoEm: agora });
  });
  test('a restauração vence a versão antiga numa sincronização', () => {
    const m = mesclar(res, atual);
    expect(pega(m, '1').v).toBe('original');
    expect(pega(m, '3').excluidoEm).toBe(agora);
  });
});
