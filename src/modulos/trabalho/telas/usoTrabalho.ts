import { useApp, useConsulta } from '../../../estado';
import type { Crianca, ItemTrabalho, PerfilTrabalho, TipoItem } from '../modelo';
import { lerCrianca, lerPerfil, repositorioItens } from '../repositorios';

export interface DadosTrabalho {
  perfil?: PerfilTrabalho;
  crianca?: Crianca;
  itens: ItemTrabalho[];
}

/** Perfil, criança e todos os itens do Trabalho, atualizados sozinhos. */
export function useDadosTrabalho(): DadosTrabalho | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const [perfil, crianca, itens] = await Promise.all([lerPerfil(db), lerCrianca(db), repositorioItens(db).listar()]);
    return { perfil, crianca, itens };
  }, [db]);
}

/** Itens de um tipo, com o tipo certo. */
export function doTipo<T extends TipoItem>(itens: ItemTrabalho[], tipo: T): Extract<ItemTrabalho, { tipo: T }>[] {
  return itens.filter((i): i is Extract<ItemTrabalho, { tipo: T }> => i.tipo === tipo);
}
