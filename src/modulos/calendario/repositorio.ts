import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { Compromisso } from './modelo';

export function repositorioCompromissos(db: Banco): Repositorio<Compromisso> {
  return criarRepositorio<Compromisso>(db, 'compromissos');
}
