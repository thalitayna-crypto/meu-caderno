import type { Banco } from './banco';
import { criarRepositorio } from './repositorio';
import type { Preferencias } from './tipos';

export const ID_PREFERENCIAS = 'preferencias';

type Editaveis = Partial<Pick<Preferencias, 'nome' | 'primeiroDia' | 'areasOcultas'>>;

const PADRAO = { primeiroDia: 'segunda', areasOcultas: [] } as const;

/** Lê as preferências. Se ainda não existem, devolve o padrão sem gravar nada. */
export async function lerPreferencias(db: Banco): Promise<Preferencias> {
  const repo = criarRepositorio<Preferencias>(db, 'preferencias');
  const atual = await repo.obter(ID_PREFERENCIAS);
  if (atual) return atual;
  return { id: ID_PREFERENCIAS, criadoEm: '', atualizadoEm: '', aparelho: '', ...PADRAO, areasOcultas: [] };
}

export async function salvarPreferencias(db: Banco, mudancas: Editaveis): Promise<Preferencias> {
  const repo = criarRepositorio<Preferencias>(db, 'preferencias');
  const atual = await repo.obter(ID_PREFERENCIAS);
  if (atual) return repo.atualizar(ID_PREFERENCIAS, mudancas);
  return repo.criar({ ...PADRAO, areasOcultas: [], ...mudancas }, ID_PREFERENCIAS);
}
