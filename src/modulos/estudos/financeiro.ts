import type { Banco } from '../../nucleo/banco/banco';
import type { DiaISO } from '../../nucleo/datas';
import { repositoriosFinancas } from '../financas/nucleo/repositorios';
import type { Curso } from './modelo';
import { repositorioEstudos } from './repositorios';

/** Cria a despesa do curso nas Finanças (categoria Educação) e guarda o vínculo. Data futura entra como prevista. */
export async function lancarCurso(db: Banco, curso: Curso, contaId: string, data: DiaISO, hoje: DiaISO): Promise<void> {
  if (!curso.valor || curso.movimentacaoId) return;
  const fin = repositoriosFinancas(db);
  const categoria = await fin.categorias.obter('cat:educacao');
  const mov = await fin.movimentacoes.criar({
    tipo: 'despesa', valor: curso.valor, data, descricao: `Curso: ${curso.titulo}`, contaId,
    ...(categoria ? { categoriaId: categoria.id } : {}),
    situacao: data > hoje ? 'prevista' : 'efetivada', observacao: 'Estudos',
  });
  await repositorioEstudos(db).atualizar(curso.id, { movimentacaoId: mov.id });
}
