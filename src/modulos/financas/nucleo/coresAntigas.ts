import type { Banco } from '../../../nucleo/banco/banco';
import { CARIMBO_INICIAL } from './categoriasIniciais';
import type { Categoria } from './modelo';
import { repositoriosFinancas } from './repositorios';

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
 * Uma categoria inicial nunca editada é repintada no lugar, com o carimbo antigo: cada aparelho
 * repinta a sua, e uma renomeação feita noutro aparelho continua vencendo na sincronização.
 * Devolve quantas categorias mudaram. Rodar de novo não muda nada.
 */
export async function migrarCoresAntigas(db: Banco): Promise<number> {
  const repo = repositoriosFinancas(db).categorias;
  let mudou = 0;
  for (const c of await repo.listar()) {
    const nova = TROCA_DE_CORES[c.cor.toUpperCase()];
    if (!nova) continue;
    if (c.atualizadoEm === CARIMBO_INICIAL) await db.table<Categoria, string>('categorias').put({ ...c, cor: nova });
    else await repo.atualizar(c.id, { cor: nova });
    mudou++;
  }
  return mudou;
}
