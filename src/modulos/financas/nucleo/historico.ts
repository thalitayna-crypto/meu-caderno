import { primeiroDiaDoMes, mesDe, somarMeses, ultimoDiaDoMes, type DiaISO } from '../../../nucleo/datas';
import type { DadosFinancas } from './dados';
import type { Movimentacao, Ocorrencia, TipoMov } from './modelo';
import { ocorrenciasPendentes } from './recorrencia';

export interface FiltroHistorico {
  de: DiaISO;
  ate: DiaISO;
  categoriaId?: string;
  contaId?: string;
  tipo?: TipoMov;
  situacao?: 'efetivada' | 'prevista';
  fixa?: boolean;
  texto?: string;
}

export type Linha = { tipo: 'mov'; mov: Movimentacao } | { tipo: 'ocorrencia'; oc: Ocorrencia };

export interface DiaDoHistorico {
  dia: DiaISO;
  linhas: Linha[];
  /** Receitas menos despesas das linhas, sem transferências. */
  total: number;
}

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface Campos {
  tipo: TipoMov;
  contaId: string;
  contaDestinoId?: string;
  categoriaId?: string;
  descricao: string;
  observacao?: string;
}

export function historico(dados: DadosFinancas, f: FiltroHistorico): DiaDoHistorico[] {
  const categoriasAceitas = f.categoriaId
    ? new Set([f.categoriaId, ...dados.categorias.filter((c) => c.paiId === f.categoriaId).map((c) => c.id)])
    : undefined;
  const busca = f.texto ? normalizar(f.texto.trim()) : '';

  const casa = (c: Campos): boolean => {
    if (f.tipo && c.tipo !== f.tipo) return false;
    if (f.contaId && c.contaId !== f.contaId && c.contaDestinoId !== f.contaId) return false;
    if (categoriasAceitas && !(c.categoriaId && categoriasAceitas.has(c.categoriaId))) return false;
    if (busca && !normalizar(`${c.descricao}\n${c.observacao ?? ''}`).includes(busca)) return false;
    return true;
  };

  const movs = dados.movimentacoes
    .filter((m) => m.situacao !== 'ignorada' && m.data >= f.de && m.data <= f.ate)
    .filter((m) => !f.situacao || m.situacao === f.situacao)
    .filter((m) => f.fixa === undefined || (m.recorrenciaId !== undefined) === f.fixa)
    .filter(casa)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  const incluiOcorrencias = (f.situacao === undefined || f.situacao === 'prevista') && f.fixa !== false;
  const ocs = incluiOcorrencias ? ocorrenciasPendentes(dados, f.de, f.ate).filter((o) => casa(o.regra)) : [];

  const porDia = new Map<DiaISO, Linha[]>();
  const empilhar = (dia: DiaISO, l: Linha) => porDia.set(dia, [...(porDia.get(dia) ?? []), l]);
  movs.forEach((mov) => empilhar(mov.data, { tipo: 'mov', mov }));
  ocs.forEach((oc) => empilhar(oc.data, { tipo: 'ocorrencia', oc }));

  return [...porDia.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dia, linhas]) => ({ dia, linhas, total: totalDasLinhas(linhas) }));
}

function totalDasLinhas(linhas: Linha[]): number {
  let total = 0;
  for (const l of linhas) {
    const { tipo, valor } = l.tipo === 'mov' ? l.mov : l.oc.regra;
    if (tipo === 'receita') total += valor;
    else if (tipo === 'despesa') total -= valor;
  }
  return total;
}

export function periodoPreDefinido(
  nome: 'este-mes' | 'mes-passado' | 'ultimos-3-meses',
  hoje: DiaISO,
): { de: DiaISO; ate: DiaISO } {
  const mes = mesDe(hoje);
  if (nome === 'este-mes') return { de: primeiroDiaDoMes(mes), ate: ultimoDiaDoMes(mes) };
  if (nome === 'mes-passado') {
    const anterior = somarMeses(mes, -1);
    return { de: primeiroDiaDoMes(anterior), ate: ultimoDiaDoMes(anterior) };
  }
  return { de: primeiroDiaDoMes(somarMeses(mes, -2)), ate: ultimoDiaDoMes(mes) };
}
