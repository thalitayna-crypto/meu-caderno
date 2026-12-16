import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import { type Ajustes, type DadosEstudo, ID_AJUSTES, type ItemEstudo } from './modelo';

/** Repositório com os tipos certos para cada tipo de item (a união não passa pelo genérico). */
export interface RepositorioEstudos extends Omit<Repositorio<ItemEstudo>, 'criar' | 'atualizar'> {
  criar(dados: DadosEstudo, id?: string): Promise<ItemEstudo>;
  atualizar(id: string, mudancas: Partial<DadosEstudo>): Promise<ItemEstudo>;
}

export function repositorioEstudos(db: Banco): RepositorioEstudos {
  return criarRepositorio<ItemEstudo>(db, 'estudos') as unknown as RepositorioEstudos;
}

export async function salvarMeta(db: Banco, minutos: number): Promise<void> {
  const repo = repositorioEstudos(db);
  if (await repo.obter(ID_AJUSTES)) await repo.atualizar(ID_AJUSTES, { metaSemanal: minutos } as Partial<Ajustes>);
  else await repo.criar({ tipo: 'ajustes', metaSemanal: minutos }, ID_AJUSTES);
}
