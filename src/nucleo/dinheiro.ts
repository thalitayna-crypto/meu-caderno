/** Utilitários de dinheiro. Todo valor é guardado em centavos inteiros. */

const FORMATO_VALOR = /^-?\d{1,3}(\.\d{3})*(,\d{1,2})?$|^-?\d+(,\d{1,2})?$/;

/** Converte texto no formato brasileiro ("1.234,56", "R$ 10", "-3,20") em centavos. */
export function paraCentavos(texto: string): number {
  const limpo = texto.replace(/R\$/g, '').replace(/\s| /g, '');
  if (!FORMATO_VALOR.test(limpo)) throw new Error(`Valor inválido: ${texto}`);
  const negativo = limpo.startsWith('-');
  const [inteiro, fracao = ''] = limpo.replace('-', '').replace(/\./g, '').split(',');
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
  return negativo ? -centavos : centavos;
}

const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata centavos como "R$ 1.234,56". */
export function formatarReais(centavos: number): string {
  if (!Number.isInteger(centavos)) throw new Error(`Centavos precisam ser inteiros: ${centavos}`);
  return formatador.format(centavos / 100);
}
