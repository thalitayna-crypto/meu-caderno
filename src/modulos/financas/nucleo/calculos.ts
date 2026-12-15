import { type DiaISO, type MesISO, mesDe, primeiroDiaDoMes, somarMeses, ultimoDiaDoMes } from '../../../nucleo/datas';
import type { DadosFinancas } from './dados';
import type { Categoria, Conta, Movimentacao, Ocorrencia } from './modelo';
import { ocorrenciasPendentes } from './recorrencia';

type Efeito = Pick<Movimentacao, 'tipo' | 'valor' | 'contaId' | 'contaDestinoId'>;
export interface Totais {
  receitas: number;
  despesas: number;
}

const COR_SEM_CATEGORIA = '#8C7B74';
const INICIO_DOS_TEMPOS: DiaISO = '0000-01-01';

/** Quanto a movimentação soma (ou tira) do saldo da conta; 0 se a conta não participa. */
export function efeitoNaConta(m: Efeito, contaId: string): number {
  if (m.tipo === 'receita') return m.contaId === contaId ? m.valor : 0;
  if (m.tipo === 'despesa') return m.contaId === contaId ? -m.valor : 0;
  let efeito = 0;
  if (m.contaId === contaId) efeito -= m.valor;
  if (m.contaDestinoId === contaId) efeito += m.valor;
  return efeito;
}

export function saldoDaConta(conta: Conta, movs: Movimentacao[], ate: DiaISO): number {
  if (ate < conta.dataSaldoInicial) return 0;
  let saldo = conta.saldoInicial;
  for (const m of movs) {
    if (m.situacao !== 'efetivada' || m.data < conta.dataSaldoInicial || m.data > ate) continue;
    saldo += efeitoNaConta(m, conta.id);
  }
  return saldo;
}

function somarContas(contas: Conta[], porConta: Record<string, number>) {
  let total = 0;
  let disponivel = 0;
  for (const c of contas) {
    if (c.arquivada) continue;
    total += porConta[c.id];
    if (c.noDisponivel) disponivel += porConta[c.id];
  }
  return { total, disponivel };
}

export function saldos(dados: DadosFinancas, ate: DiaISO): { total: number; disponivel: number; porConta: Record<string, number> } {
  const porConta: Record<string, number> = {};
  for (const c of dados.contas) porConta[c.id] = saldoDaConta(c, dados.movimentacoes, ate);
  return { ...somarContas(dados.contas, porConta), porConta };
}

export function totaisDoPeriodo(movs: Movimentacao[], de: DiaISO, ate: DiaISO): Totais {
  const t: Totais = { receitas: 0, despesas: 0 };
  for (const m of movs) {
    if (m.situacao !== 'efetivada' || m.data < de || m.data > ate) continue;
    if (m.tipo === 'receita') t.receitas += m.valor;
    else if (m.tipo === 'despesa') t.despesas += m.valor;
  }
  return t;
}

const variacao = (atual: number, anterior: number) => (anterior === 0 ? null : Math.round(((atual - anterior) / anterior) * 100));

export function comparacaoMensal(
  movs: Movimentacao[],
  mes: MesISO,
  hoje: DiaISO,
): { atual: Totais; anterior: Totais; percentual: { receitas: number | null; despesas: number | null } } {
  const corte = mes === mesDe(hoje) ? hoje : ultimoDiaDoMes(mes);
  const anteriorMes = somarMeses(mes, -1);
  const ultimoAnterior = ultimoDiaDoMes(anteriorMes);
  const corteAnterior = `${anteriorMes}-${corte.slice(8)}`;
  const atual = totaisDoPeriodo(movs, primeiroDiaDoMes(mes), corte);
  const anterior = totaisDoPeriodo(movs, primeiroDiaDoMes(anteriorMes), corteAnterior < ultimoAnterior ? corteAnterior : ultimoAnterior);
  return {
    atual,
    anterior,
    percentual: { receitas: variacao(atual.receitas, anterior.receitas), despesas: variacao(atual.despesas, anterior.despesas) },
  };
}

export function previsaoFimDoMes(
  dados: DadosFinancas,
  hoje: DiaISO,
): { total: number; disponivel: number; atrasadas: Ocorrencia[]; aConfirmar: Ocorrencia[] } {
  const fim = ultimoDiaDoMes(mesDe(hoje));
  // Parte confirmada: tudo o que está efetivado até o fim do mês, inclusive com data depois de hoje.
  const porConta = { ...saldos(dados, fim).porConta };
  const inicioDe = new Map(dados.contas.map((c) => [c.id, c.dataSaldoInicial]));
  const aplicar = (m: Efeito, data: DiaISO) => {
    for (const id of new Set([m.contaId, m.contaDestinoId])) {
      if (id !== undefined && id in porConta && data >= inicioDe.get(id)!) porConta[id] += efeitoNaConta(m, id);
    }
  };
  for (const m of dados.movimentacoes) if (m.situacao === 'prevista' && m.data <= fim) aplicar(m, m.data);
  const pendentes = ocorrenciasPendentes(dados, INICIO_DOS_TEMPOS, fim);
  for (const o of pendentes) aplicar(o.regra, o.data);
  return {
    ...somarContas(dados.contas, porConta),
    atrasadas: pendentes.filter((o) => o.data < hoje),
    aConfirmar: pendentes.filter((o) => o.data <= hoje),
  };
}

function ultimosMeses(mesFinal: MesISO, meses: number): MesISO[] {
  return Array.from({ length: meses }, (_, i) => somarMeses(mesFinal, i - meses + 1));
}

export function serieReceitasDespesas(movs: Movimentacao[], mesFinal: MesISO, meses = 6): { mes: MesISO; receitas: number; despesas: number }[] {
  return ultimosMeses(mesFinal, meses).map((mes) => ({ mes, ...totaisDoPeriodo(movs, primeiroDiaDoMes(mes), ultimoDiaDoMes(mes)) }));
}

export function gastosPorCategoria(
  movs: Movimentacao[],
  categorias: Categoria[],
  mes: MesISO,
): { categoriaId: string | null; nome: string; cor: string; valor: number }[] {
  const porId = new Map(categorias.map((c) => [c.id, c]));
  const grupos = new Map<string | null, { categoriaId: string | null; nome: string; cor: string; valor: number }>();
  for (const m of movs) {
    if (m.tipo !== 'despesa' || m.situacao !== 'efetivada' || mesDe(m.data) !== mes) continue;
    const propria = m.categoriaId ? porId.get(m.categoriaId) : undefined;
    const raiz = propria?.paiId ? (porId.get(propria.paiId) ?? propria) : propria;
    const chave = raiz?.id ?? null;
    const grupo = grupos.get(chave) ?? { categoriaId: chave, nome: raiz?.nome ?? 'Sem categoria', cor: raiz?.cor ?? COR_SEM_CATEGORIA, valor: 0 };
    grupo.valor += m.valor;
    grupos.set(chave, grupo);
  }
  return [...grupos.values()].sort((a, b) => b.valor - a.valor);
}

export function evolucaoSaldo(dados: DadosFinancas, mesFinal: MesISO, hoje: DiaISO, meses = 12): { mes: MesISO; saldo: number }[] {
  return ultimosMeses(mesFinal, meses).map((mes) => ({
    mes,
    saldo: saldos(dados, mes === mesDe(hoje) ? hoje : ultimoDiaDoMes(mes)).total,
  }));
}
