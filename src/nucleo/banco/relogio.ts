/**
 * Carimbo de tempo que nunca anda para trás em relação à versão anterior do registro.
 * Protege contra aparelhos com relógio adiantado: uma edição feita depois sempre vence.
 */
export function proximoCarimbo(anterior?: string, agora: Date = new Date()): string {
  const atual = agora.getTime();
  if (!anterior) return new Date(atual).toISOString();
  const minimo = Date.parse(anterior) + 1;
  return new Date(Math.max(atual, minimo)).toISOString();
}
