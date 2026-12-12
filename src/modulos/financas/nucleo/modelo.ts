import type { RegistroBase } from '../../../nucleo/banco/tipos';
import type { DiaISO } from '../../../nucleo/datas';

export type TipoConta = 'corrente' | 'poupanca' | 'carteira' | 'investimento' | 'outra';
export type TipoMov = 'receita' | 'despesa' | 'transferencia';
export type Situacao = 'efetivada' | 'prevista' | 'ignorada';
export type Frequencia = 'mensal' | 'semanal' | 'anual';

export interface Conta extends RegistroBase {
  nome: string;
  tipo: TipoConta;
  /** Centavos. */
  saldoInicial: number;
  dataSaldoInicial: DiaISO;
  noDisponivel: boolean;
  arquivada: boolean;
  ordem: number;
}

export interface Categoria extends RegistroBase {
  nome: string;
  natureza: 'despesa' | 'receita';
  paiId?: string;
  cor: string;
  ordem: number;
  arquivada: boolean;
}

export interface Movimentacao extends RegistroBase {
  tipo: TipoMov;
  /** Centavos, sempre positivo. */
  valor: number;
  data: DiaISO;
  descricao: string;
  contaId: string;
  contaDestinoId?: string;
  categoriaId?: string;
  situacao: Situacao;
  recorrenciaId?: string;
  observacao?: string;
}

export interface Recorrencia extends RegistroBase {
  tipo: TipoMov;
  valor: number;
  descricao: string;
  contaId: string;
  contaDestinoId?: string;
  categoriaId?: string;
  frequencia: Frequencia;
  inicio: DiaISO;
  /** Primeiro dia em que a regra gera ocorrências. */
  geraDesde: DiaISO;
  /** Último dia da regra (encerrada). */
  fim?: DiaISO;
  /** Dia a partir do qual a regra está pausada. */
  pausadaDesde?: DiaISO;
}

/** Uma data em que uma regra recorrente vale; calculada, nunca guardada. */
export interface Ocorrencia {
  /** `rec:${regra.id}:${data}` */
  id: string;
  data: DiaISO;
  regra: Recorrencia;
}

/** Corrente, carteira e outra entram no disponível; poupança e investimento não. */
export function noDisponivelPadrao(tipo: TipoConta): boolean {
  return tipo === 'corrente' || tipo === 'carteira' || tipo === 'outra';
}

export function idDaOcorrencia(regraId: string, data: DiaISO): string {
  return `rec:${regraId}:${data}`;
}
