import { useApp, useConsulta, usePreferencias } from '../../../estado';
import { type DiaISO, hojeISO, mesDe, primeiroDiaDoMes, semanaDe, somarDias, ultimoDiaDoMes } from '../../../nucleo/datas';
import type { Conta } from '../../financas/nucleo/modelo';
import { repositoriosFinancas } from '../../financas/nucleo/repositorios';
import { type Area, type Curso, type Foco, ID_AJUSTES, type ItemEstudo, META_PADRAO, NIVEIS, type Projeto, type Recurso, type Sessao } from '../modelo';
import { repositorioEstudos } from '../repositorios';

export interface DadosEstudos {
  areas: Area[];
  cursos: Curso[];
  projetos: Projeto[];
  recursos: Recurso[];
  sessoes: Sessao[];
  focos: Foco[];
  /** Meta semanal em minutos. */
  meta: number;
  contas: Conta[];
  /** Lançamentos de cursos que ainda existem nas Finanças. */
  lancados: Set<string>;
}

const doTipo = <T extends ItemEstudo['tipo']>(itens: ItemEstudo[], tipo: T) =>
  itens.filter((i): i is Extract<ItemEstudo, { tipo: T }> => i.tipo === tipo);

export function useDadosEstudos(): DadosEstudos | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const itens = await repositorioEstudos(db).listar();
    const cursos = doTipo(itens, 'curso').sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
    const contas = (await repositoriosFinancas(db).contas.listar()).filter((c) => !c.arquivada).sort((a, b) => a.ordem - b.ordem);
    const ids = cursos.map((c) => c.movimentacaoId).filter((x): x is string => Boolean(x));
    const movs = ids.length ? await db.movimentacoes.bulkGet(ids) : [];
    return {
      areas: doTipo(itens, 'area').sort((a, b) => NIVEIS.indexOf(a.nivel) - NIVEIS.indexOf(b.nivel) || a.nome.localeCompare(b.nome, 'pt-BR')),
      cursos,
      projetos: doTipo(itens, 'projeto').sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
      recursos: doTipo(itens, 'recurso').sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
      sessoes: doTipo(itens, 'sessao').sort((a, b) => b.dia.localeCompare(a.dia) || b.criadoEm.localeCompare(a.criadoEm)),
      focos: doTipo(itens, 'foco'),
      meta: doTipo(itens, 'ajustes').find((a) => a.id === ID_AJUSTES)?.metaSemanal ?? META_PADRAO,
      contas,
      lancados: new Set(movs.filter((m) => m && !m.excluidoEm && m.situacao !== 'ignorada').map((m) => m!.id)),
    };
  }, [db]);
}

export interface Periodos { hoje: DiaISO; ontem: DiaISO; semana: DiaISO; fimSemana: DiaISO; mes: DiaISO; fimMes: DiaISO }
/** Hoje, a semana (pela preferência de primeiro dia) e o mês. */
export function usePeriodos(): Periodos {
  const prefs = usePreferencias();
  const hoje = hojeISO();
  const semana = semanaDe(hoje, prefs?.primeiroDia ?? 'segunda')[0];
  return { hoje, ontem: somarDias(hoje, -1), semana, fimSemana: somarDias(semana, 6), mes: primeiroDiaDoMes(mesDe(hoje)), fimMes: ultimoDiaDoMes(mesDe(hoje)) };
}

export const nomeDaArea = (d: DadosEstudos, id?: string) => d.areas.find((a) => a.id === id);
