import type { Banco } from '../../nucleo/banco/banco';
import type { DiaISO } from '../../nucleo/datas';
import { repositoriosFinancas } from '../financas/nucleo/repositorios';
import type { Custo, Producao } from './modelo';
import { repositorioAcademico } from './repositorios';

/** Categoria inicial "Educação" das Finanças, se ainda existir. */
export const CATEGORIA_EDUCACAO = 'cat:educacao';

async function trocarCusto(db: Banco, p: Producao, custoId: string, mudar: (c: Custo) => Custo): Promise<void> {
  await repositorioAcademico(db).atualizar(p.id, { custos: p.custos.map((c) => (c.id === custoId ? mudar(c) : c)) });
}

/**
 * Cria a despesa nas Finanças a partir de um custo do trabalho e guarda o vínculo.
 * Pendente entra como prevista (no vencimento, ou hoje); pago entra efetivado hoje.
 */
export async function lancarCusto(db: Banco, p: Producao, custoId: string, contaId: string, hoje: DiaISO): Promise<void> {
  const custo = p.custos.find((c) => c.id === custoId);
  if (!custo || custo.movimentacaoId) return;
  const fin = repositoriosFinancas(db);
  const categoria = await fin.categorias.obter(CATEGORIA_EDUCACAO);
  const pago = custo.situacao === 'pago';
  const mov = await fin.movimentacoes.criar({
    tipo: 'despesa',
    valor: custo.valor,
    data: pago ? hoje : (custo.vencimento ?? hoje),
    descricao: `${custo.descricao}: ${p.evento || p.titulo}`,
    contaId,
    ...(categoria ? { categoriaId: categoria.id } : {}),
    situacao: pago ? 'efetivada' : 'prevista',
    observacao: 'Vida acadêmica',
  });
  await trocarCusto(db, p, custoId, (c) => ({ ...c, movimentacaoId: mov.id }));
}

/** Marca como pago; antes, efetiva o lançamento vinculado nas Finanças (se houver). */
export async function registrarPagamento(db: Banco, p: Producao, custoId: string, hoje: DiaISO): Promise<void> {
  const custo = p.custos.find((c) => c.id === custoId);
  if (!custo) return;
  if (custo.movimentacaoId) {
    const movs = repositoriosFinancas(db).movimentacoes;
    const mov = await movs.obter(custo.movimentacaoId);
    if (mov) await movs.atualizar(mov.id, { situacao: 'efetivada', data: mov.data > hoje ? hoje : mov.data });
  }
  await trocarCusto(db, p, custoId, (c) => ({ ...c, situacao: 'pago' }));
}

/** Volta para pendente; antes, o lançamento vinculado volta a ser previsto. */
export async function desfazerPagamento(db: Banco, p: Producao, custoId: string): Promise<void> {
  const custo = p.custos.find((c) => c.id === custoId);
  if (!custo) return;
  if (custo.movimentacaoId) {
    const movs = repositoriosFinancas(db).movimentacoes;
    if (await movs.obter(custo.movimentacaoId)) await movs.atualizar(custo.movimentacaoId, { situacao: 'prevista' });
  }
  await trocarCusto(db, p, custoId, (c) => ({ ...c, situacao: 'pendente' }));
}
