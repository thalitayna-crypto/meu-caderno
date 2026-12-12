import type { Banco } from '../../../nucleo/banco/banco';
import type { Categoria, Conta, Movimentacao, Recorrencia } from './modelo';

export interface DadosFinancas {
  contas: Conta[];
  categorias: Categoria[];
  movimentacoes: Movimentacao[];
  recorrencias: Recorrencia[];
  /** Ids `rec:…` de todas as movimentações, lápides incluídas: a ocorrência não volta a ficar pendente. */
  resolvidas: Set<string>;
}

const vivos = <T extends { excluidoEm?: string }>(lista: T[]) => lista.filter((r) => !r.excluidoEm);

export async function carregarFinancas(db: Banco): Promise<DadosFinancas> {
  const [contas, categorias, todasMovs, recorrencias] = await Promise.all([
    db.contas.toArray(),
    db.categorias.toArray(),
    db.movimentacoes.toArray(),
    db.recorrencias.toArray(),
  ]);
  return {
    contas: vivos(contas),
    categorias: vivos(categorias),
    movimentacoes: vivos(todasMovs),
    recorrencias: vivos(recorrencias),
    resolvidas: new Set(todasMovs.map((m) => m.id).filter((id) => id.startsWith('rec:'))),
  };
}
