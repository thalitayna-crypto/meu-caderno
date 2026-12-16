import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { DadosAcademico, ItemAcademico } from './modelo';

/** Repositório com os tipos certos para cada tipo de item (a união não passa pelo genérico). */
export interface RepositorioAcademico extends Omit<Repositorio<ItemAcademico>, 'criar' | 'atualizar'> {
  criar(dados: DadosAcademico, id?: string): Promise<ItemAcademico>;
  atualizar(id: string, mudancas: Partial<DadosAcademico>): Promise<ItemAcademico>;
}

export function repositorioAcademico(db: Banco): RepositorioAcademico {
  return criarRepositorio<ItemAcademico>(db, 'academico') as unknown as RepositorioAcademico;
}
