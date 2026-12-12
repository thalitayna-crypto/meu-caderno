import { paraCentavos, formatarReais } from '../../src/nucleo/dinheiro';

const semNbsp = (s: string) => s.replace(/ /g, ' ');

describe('paraCentavos', () => {
  test('lê valores no formato brasileiro', () => {
    expect(paraCentavos('1.234,56')).toBe(123456);
    expect(paraCentavos('0,1')).toBe(10);
    expect(paraCentavos('R$ 10')).toBe(1000);
    expect(paraCentavos('-3,20')).toBe(-320);
    expect(paraCentavos('1234,5')).toBe(123450);
  });
  test('recusa texto que não é valor', () => {
    expect(() => paraCentavos('abc')).toThrow('Valor inválido: abc');
    expect(() => paraCentavos('')).toThrow();
    expect(() => paraCentavos('1,234')).toThrow();
  });
});

describe('formatarReais', () => {
  test('formata centavos em reais', () => {
    expect(semNbsp(formatarReais(123456))).toBe('R$ 1.234,56');
    expect(semNbsp(formatarReais(-5))).toBe('-R$ 0,05');
    expect(semNbsp(formatarReais(0))).toBe('R$ 0,00');
  });
  test('recusa valor que não é inteiro', () => {
    expect(() => formatarReais(1.5)).toThrow();
  });
});
