import { formatarReais } from '../../nucleo/dinheiro';

/** Teto "redondo" (1, 2, 5 x 10^n) para o eixo de valores, em centavos. */
export function tetoRedondo(maximo: number): number {
  if (maximo <= 0) return 100;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  for (const m of [1, 2, 5, 10]) if (m * potencia >= maximo) return m * potencia;
  return 10 * potencia;
}

/** Reais sem centavos, para os rótulos do eixo. */
export function reaisCurto(centavos: number): string {
  return formatarReais(Math.round(centavos / 100) * 100).replace(/,00$/, '');
}

export function cortar(texto: string, max: number): string {
  return texto.length > max ? `${texto.slice(0, max - 1)}…` : texto;
}
