import { type DiaISO, diasEntre, mesDe, somarDias, somarMeses, ultimoDiaDoMes } from '../../../nucleo/datas';
import type { DadosFinancas } from './dados';
import { type Ocorrencia, type Recorrencia, idDaOcorrencia } from './modelo';

const maior = (a: DiaISO, b: DiaISO) => (a > b ? a : b);
const menor = (a: DiaISO, b: DiaISO) => (a < b ? a : b);

/** O dia `dia` do mês, preso ao último dia quando o mês é curto. */
function diaNoMes(mes: string, dia: number): DiaISO {
  const ultimo = ultimoDiaDoMes(mes);
  return Number(ultimo.slice(8)) < dia ? ultimo : `${mes}-${String(dia).padStart(2, '0')}`;
}

/** Datas em que a regra vale entre `de` e `ate`, inclusive. */
export function datasDaRegra(regra: Recorrencia, de: DiaISO, ate: DiaISO): DiaISO[] {
  const inicio = maior(maior(de, regra.geraDesde), regra.inicio);
  let fim = ate;
  if (regra.fim) fim = menor(fim, regra.fim);
  if (regra.pausadaDesde) fim = menor(fim, somarDias(regra.pausadaDesde, -1));
  if (inicio > fim) return [];

  const datas: DiaISO[] = [];
  const dentro = (d: DiaISO) => d >= inicio && d <= fim;

  if (regra.frequencia === 'semanal') {
    const passos = Math.ceil(diasEntre(regra.inicio, inicio) / 7);
    for (let d = somarDias(regra.inicio, passos * 7); d <= fim; d = somarDias(d, 7)) datas.push(d);
    return datas;
  }

  const dia = Number(regra.inicio.slice(8));
  const passo = regra.frequencia === 'anual' ? 12 : 1;
  // Para anual, o primeiro candidato é o mês de `inicio` no ano de `inicio` do intervalo.
  let mes = regra.frequencia === 'anual' ? `${inicio.slice(0, 4)}${regra.inicio.slice(4, 7)}` : mesDe(inicio);
  for (; mes <= mesDe(fim); mes = somarMeses(mes, passo)) {
    const d = diaNoMes(mes, dia);
    if (dentro(d)) datas.push(d);
  }
  return datas;
}

/** Ocorrências ainda não confirmadas, puladas nem excluídas, ordenadas por data. */
export function ocorrenciasPendentes(dados: DadosFinancas, de: DiaISO, ate: DiaISO): Ocorrencia[] {
  const lista: Ocorrencia[] = [];
  for (const regra of dados.recorrencias) {
    for (const data of datasDaRegra(regra, de, ate)) {
      const id = idDaOcorrencia(regra.id, data);
      if (!dados.resolvidas.has(id)) lista.push({ id, data, regra });
    }
  }
  return lista.sort((a, b) => (a.data === b.data ? a.id.localeCompare(b.id) : a.data < b.data ? -1 : 1));
}

/** Quantos anos à frente procurar quando a regra não tem fim; uma regra viva sempre gera dentro disso. */
const HORIZONTE_ANOS = 100;

/** A primeira data da regra a partir de `aPartirDe` que ainda não foi resolvida. */
export function proximaOcorrencia(regra: Recorrencia, resolvidas: Set<string>, aPartirDe: DiaISO): DiaISO | undefined {
  let de = aPartirDe;
  for (let ano = 0; ano < HORIZONTE_ANOS; ano++) {
    const ate = somarDias(de, 365);
    const achada = datasDaRegra(regra, de, ate).find((d) => !resolvidas.has(idDaOcorrencia(regra.id, d)));
    if (achada) return achada;
    if ((regra.fim && ate >= regra.fim) || (regra.pausadaDesde && ate >= regra.pausadaDesde)) return undefined;
    de = somarDias(ate, 1);
  }
  return undefined;
}
