import type { Banco } from '../../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../../nucleo/banco/repositorio';
import type { Categoria, Conta, Movimentacao, Recorrencia } from './modelo';

export function repositoriosFinancas(db: Banco): {
  contas: Repositorio<Conta>;
  categorias: Repositorio<Categoria>;
  movimentacoes: Repositorio<Movimentacao>;
  recorrencias: Repositorio<Recorrencia>;
} {
  return {
    contas: criarRepositorio<Conta>(db, 'contas'),
    categorias: criarRepositorio<Categoria>(db, 'categorias'),
    movimentacoes: criarRepositorio<Movimentacao>(db, 'movimentacoes'),
    recorrencias: criarRepositorio<Recorrencia>(db, 'recorrencias'),
  };
}
