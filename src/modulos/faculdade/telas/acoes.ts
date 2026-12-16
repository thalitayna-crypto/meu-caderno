import type { Banco } from '../../../nucleo/banco/banco';
import type { Avaliacao, Disciplina, Presenca } from '../modelo';
import { statusDe } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

/** Marca ou desmarca a tarefa como entregue. */
export function alternarEntrega(db: Banco, a: Avaliacao): Promise<unknown> {
  const entregue = statusDe(a) !== 'entregue';
  return repositoriosFaculdade(db).avaliacoes.atualizar(a.id, { entregue, status: entregue ? 'entregue' : 'nao-iniciado' });
}

/** Marca presença ou falta numa aula; tocar de novo na mesma opção desmarca. Faltas acompanham o contador. */
export function marcarAula(db: Banco, d: Disciplina, chave: string, valor: Presenca): Promise<unknown> {
  const presencas = { ...(d.presencas ?? {}) };
  const antes = presencas[chave];
  if (antes === valor) delete presencas[chave];
  else presencas[chave] = valor;
  const depois = presencas[chave];
  const delta = (depois === 'falta' ? 1 : 0) - (antes === 'falta' ? 1 : 0);
  return repositoriosFaculdade(db).disciplinas.atualizar(d.id, { presencas, faltas: Math.max(0, d.faltas + delta) });
}
