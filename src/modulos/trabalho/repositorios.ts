import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import { type Crianca, type DadosItem, ID_CRIANCA, ID_PERFIL, type ItemTrabalho, type PerfilTrabalho } from './modelo';

/** Repositório dos itens com os tipos certos para cada tipo de item (a união não passa pelo genérico). */
export interface RepositorioItens extends Omit<Repositorio<ItemTrabalho>, 'criar' | 'atualizar'> {
  criar(dados: DadosItem): Promise<ItemTrabalho>;
  atualizar(id: string, mudancas: Partial<DadosItem>): Promise<ItemTrabalho>;
}

export function repositorioItens(db: Banco): RepositorioItens {
  return criarRepositorio<ItemTrabalho>(db, 'trabalhoItens') as unknown as RepositorioItens;
}

const fichas = <T extends PerfilTrabalho | Crianca>(db: Banco) => criarRepositorio<T>(db, 'trabalhoFichas');

export const lerPerfil = (db: Banco) => fichas<PerfilTrabalho>(db).obter(ID_PERFIL);
export const lerCrianca = (db: Banco) => fichas<Crianca>(db).obter(ID_CRIANCA);

async function gravarFicha<T extends PerfilTrabalho | Crianca>(db: Banco, id: string, dados: Omit<T, 'id' | 'criadoEm' | 'atualizadoEm' | 'excluidoEm' | 'aparelho'>) {
  const repo = fichas<T>(db);
  if (await repo.obter(id)) await repo.atualizar(id, dados as never);
  else await repo.criar(dados as never, id);
}

export const salvarPerfil = (db: Banco, dados: Omit<PerfilTrabalho, 'id' | 'criadoEm' | 'atualizadoEm' | 'excluidoEm' | 'aparelho'>) => gravarFicha<PerfilTrabalho>(db, ID_PERFIL, dados);
export const salvarCrianca = (db: Banco, dados: Omit<Crianca, 'id' | 'criadoEm' | 'atualizadoEm' | 'excluidoEm' | 'aparelho'>) => gravarFicha<Crianca>(db, ID_CRIANCA, dados);
