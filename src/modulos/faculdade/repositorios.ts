import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { Avaliacao, Disciplina } from './modelo';

export function repositoriosFaculdade(db: Banco): { disciplinas: Repositorio<Disciplina>; avaliacoes: Repositorio<Avaliacao> } {
  return {
    disciplinas: criarRepositorio<Disciplina>(db, 'disciplinas'),
    avaliacoes: criarRepositorio<Avaliacao>(db, 'avaliacoes'),
  };
}
