import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { formatarReais } from '../../nucleo/dinheiro';
import { carregarFinancas } from './nucleo/dados';
import type { Categoria } from './nucleo/modelo';
import { ocorrenciasPendentes } from './nucleo/recorrencia';

interface Lancavel {
  tipo: string;
  valor: number;
  descricao: string;
  categoriaId?: string;
}

function titulo(l: Lancavel, categorias: Categoria[]): string {
  const base =
    l.descricao ||
    categorias.find((c) => c.id === l.categoriaId)?.nome ||
    (l.tipo === 'transferencia' ? 'Transferência' : 'Lançamento');
  return `${base} (${formatarReais(l.valor)})`;
}

/** Recorrências pendentes e movimentações previstas, calculadas a cada consulta (Hoje se atualiza via liveQuery). */
export const fonteFinancas: FonteDeAgenda = {
  modulo: 'financas',
  async itens(inicio, fim, db) {
    const dados = await carregarFinancas(db);
    const itens: ItemDeAgenda[] = ocorrenciasPendentes(dados, inicio, fim).map((o) => ({
      chave: `financas:rec:${o.regra.id}:${o.data}`,
      modulo: 'financas',
      titulo: titulo(o.regra, dados.categorias),
      inicio: o.data,
      diaInteiro: true,
      origem: { tabela: 'recorrencias', id: o.regra.id },
    }));
    for (const m of dados.movimentacoes) {
      if (m.situacao !== 'prevista' || m.data < inicio || m.data > fim) continue;
      itens.push({
        chave: `financas:mov:${m.id}`,
        modulo: 'financas',
        titulo: titulo(m, dados.categorias),
        inicio: m.data,
        diaInteiro: true,
        origem: { tabela: 'movimentacoes', id: m.id },
      });
    }
    return itens;
  },
};
