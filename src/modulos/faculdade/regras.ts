import { type DiaISO, diasEntre, somarDias } from '../../nucleo/datas';
import type { Avaliacao, DadosDisciplina, Disciplina, Horario } from './modelo';

const diaDaSemana = (dia: DiaISO) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** Cada aula da disciplina entre `de` e `ate` (inclusive), dentro do período do semestre, por dia e horário. */
export function aulasNoIntervalo(d: Disciplina, de: DiaISO, ate: DiaISO): { dia: DiaISO; horario: Horario }[] {
  if (d.arquivada || !d.horarios.length) return [];
  const inicio = d.inicio && d.inicio > de ? d.inicio : de;
  const fim = d.fim && d.fim < ate ? d.fim : ate;
  const aulas: { dia: DiaISO; horario: Horario }[] = [];
  for (let i = 0, n = diasEntre(inicio, fim); i <= n; i++) {
    const dia = somarDias(inicio, i);
    const semana = diaDaSemana(dia);
    for (const h of d.horarios) if (h.diaSemana === semana) aulas.push({ dia, horario: h });
  }
  return aulas.sort((a, b) => (a.dia === b.dia ? a.horario.inicio.localeCompare(b.horario.inicio) : a.dia < b.dia ? -1 : 1));
}

/** Média ponderada pelos pesos, só das avaliações com nota, em escala de 0 a 10 (arredondada a duas casas). */
export function mediaAtual(avaliacoes: Avaliacao[]): number | null {
  let soma = 0;
  let pesos = 0;
  for (const a of avaliacoes) {
    if (a.nota === undefined || a.peso <= 0) continue;
    soma += (a.nota / a.notaMaxima) * 10 * a.peso;
    pesos += a.peso;
  }
  return pesos ? Math.round((soma / pesos) * 100) / 100 : null;
}

export type SituacaoDaMedia = 'sem-notas' | 'na-media' | 'abaixo';

export function situacaoDaMedia(media: number | null, minima: number): SituacaoDaMedia {
  if (media === null) return 'sem-notas';
  return media >= minima ? 'na-media' : 'abaixo';
}

/** Quantas faltas ainda pode ter (negativo: passou do limite). Sem limite: null. */
export function faltasRestantes(d: Pick<Disciplina, 'faltas' | 'limiteFaltas'>): number | null {
  return d.limiteFaltas === undefined ? null : d.limiteFaltas - d.faltas;
}

/** O que ainda falta fazer: sem nota e não entregue, por data e hora. Atrasadas = antes de hoje. */
export function proximasEntregas(avaliacoes: Avaliacao[], hoje: DiaISO): (Avaliacao & { atrasada: boolean })[] {
  return avaliacoes
    .filter((a) => a.nota === undefined && !a.entregue)
    .map((a) => ({ ...a, atrasada: a.data < hoje }))
    .sort((a, b) => (a.data === b.data ? (a.hora ?? '').localeCompare(b.hora ?? '') : a.data < b.data ? -1 : 1));
}

/** Nota digitada: vírgula ou ponto. Vazio → undefined (sem nota). Fora de 0…máxima ou inválida → null. */
export function lerNota(texto: string, maxima: number): number | undefined | null {
  const t = texto.trim().replace(',', '.');
  if (!t) return undefined;
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= maxima ? n : null;
}

/** Média com uma casa e vírgula: 7,25 → "7,3"; 7 → "7,0". */
export function formatarNota(n: number): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function validarDisciplina(d: Pick<DadosDisciplina, 'nome' | 'horarios' | 'mediaMinima' | 'inicio' | 'fim'>): string | null {
  if (!d.nome.trim()) return 'Dê um nome à disciplina.';
  if (d.horarios.some((h) => !h.inicio || !h.fim)) return 'Em cada horário, escolha o início e o fim.';
  if (d.horarios.some((h) => h.fim <= h.inicio)) return 'Em cada horário, o fim precisa ser depois do início.';
  if (d.inicio && d.fim && d.fim <= d.inicio) return 'O semestre precisa terminar depois de começar.';
  if (!(d.mediaMinima >= 0 && d.mediaMinima <= 10)) return 'A média para passar vai de 0 a 10.';
  return null;
}

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
