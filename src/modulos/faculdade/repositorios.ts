import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import { type Avaliacao, type Disciplina, ID_SEMESTRE, type Ideia, type Semestre } from './modelo';

export interface RepositoriosFaculdade {
  disciplinas: Repositorio<Disciplina>;
  avaliacoes: Repositorio<Avaliacao>;
  semestres: Repositorio<Semestre>;
  ideias: Repositorio<Ideia>;
}

export function repositoriosFaculdade(db: Banco): RepositoriosFaculdade {
  return {
    disciplinas: criarRepositorio<Disciplina>(db, 'disciplinas'),
    avaliacoes: criarRepositorio<Avaliacao>(db, 'avaliacoes'),
    semestres: criarRepositorio<Semestre>(db, 'semestres'),
    ideias: criarRepositorio<Ideia>(db, 'ideias'),
  };
}

/** O semestre atual (registro único), ou undefined se ainda não tem datas. */
export async function lerSemestre(db: Banco): Promise<Semestre | undefined> {
  return repositoriosFaculdade(db).semestres.obter(ID_SEMESTRE);
}

export async function salvarSemestre(db: Banco, dados: { nome?: string; inicio: string; fim: string }): Promise<void> {
  const { semestres } = repositoriosFaculdade(db);
  if (await semestres.obter(ID_SEMESTRE)) await semestres.atualizar(ID_SEMESTRE, dados);
  else await semestres.criar(dados, ID_SEMESTRE);
}
