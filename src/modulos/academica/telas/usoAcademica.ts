import { useApp, useConsulta } from '../../../estado';
import type { Conta } from '../../financas/nucleo/modelo';
import { repositoriosFinancas } from '../../financas/nucleo/repositorios';
import type { Fonte, IdeiaPesquisa, ItemAcademico, Meta, Producao } from '../modelo';
import { repositorioAcademico } from '../repositorios';

export interface DadosAcademica {
  producoes: Producao[];
  ideias: IdeiaPesquisa[];
  metas: Meta[];
  fontes: Fonte[];
  /** Contas ativas das Finanças, para lançar custos. */
  contas: Conta[];
  /** Lançamentos vinculados que ainda existem nas Finanças. */
  lancados: Set<string>;
}

const doTipo = <T extends ItemAcademico['tipo']>(itens: ItemAcademico[], tipo: T) =>
  itens.filter((i): i is Extract<ItemAcademico, { tipo: T }> => i.tipo === tipo);

export function useDadosAcademica(): DadosAcademica | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const itens = await repositorioAcademico(db).listar();
    const producoes = doTipo(itens, 'producao');
    const fin = repositoriosFinancas(db);
    const contas = (await fin.contas.listar()).filter((c) => !c.arquivada).sort((a, b) => a.ordem - b.ordem);
    const ids = producoes.flatMap((p) => p.custos.map((c) => c.movimentacaoId)).filter((x): x is string => Boolean(x));
    const movs = ids.length ? await db.movimentacoes.bulkGet(ids) : [];
    const lancados = new Set(movs.filter((m) => m && !m.excluidoEm && m.situacao !== 'ignorada').map((m) => m!.id));
    return {
      producoes: producoes.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
      ideias: doTipo(itens, 'ideia').sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      metas: doTipo(itens, 'meta'),
      fontes: doTipo(itens, 'fonte').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      contas,
      lancados,
    };
  }, [db]);
}
