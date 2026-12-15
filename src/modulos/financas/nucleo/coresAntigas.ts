import { type Banco, EVENTO_ALTERADO } from '../../../nucleo/banco/banco';
import type { Categoria } from './modelo';

/** Cor padrão da paleta rosa (em maiúsculas) → cor da paleta Puff, na mesma posição da tabela de áreas. */
export const TROCA_DE_CORES: Readonly<Record<string, string>> = {
  '#7A1F3D': '#8E1825',
  '#E46F8E': '#3F6E9E',
  '#F2A3B8': '#AD6B7D',
  '#E8B64C': '#A87A12',
  '#A88BD0': '#7D6BB0',
  '#8DB38A': '#4E8A76',
  '#EE9873': '#C06640',
  '#BFA79B': '#8C7B74',
};

/**
 * Repinta as categorias que ainda têm uma cor padrão antiga; cores escolhidas à mão ficam.
 * Repinta no lugar, com o carimbo que a categoria já tinha e sem marcar sincronização: a
 * sincronização guarda o registro inteiro mais novo, e um carimbo de "agora" aqui poderia apagar
 * uma edição feita noutro aparelho. Cada aparelho repinta a sua cópia; uma cópia antiga que chegue
 * depois é repintada na próxima abertura. Devolve quantas mudaram. Rodar de novo não muda nada.
 */
export async function migrarCoresAntigas(db: Banco): Promise<number> {
  const tabela = db.table<Categoria, string>('categorias');
  let mudou = 0;
  for (const c of await tabela.toArray()) {
    const nova = TROCA_DE_CORES[c.cor.toUpperCase()];
    if (!nova) continue;
    await tabela.put({ ...c, cor: nova });
    mudou++;
  }
  // Avisa as telas abertas para recarregar, sem marcar nada para sincronizar.
  if (mudou > 0 && typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_ALTERADO));
  return mudou;
}
