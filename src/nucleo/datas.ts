/**
 * Datas do app. Um DiaISO ("AAAA-MM-DD") é uma data de calendário pura:
 * toda a aritmética acontece em UTC para o dia nunca "pular" por causa do fuso.
 */
export type DiaISO = string;

export const FUSO_PADRAO = 'America/Sao_Paulo';

const MS_DIA = 86_400_000;

function paraUTC(dia: DiaISO): number {
  const [a, m, d] = dia.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

function deUTC(ms: number): DiaISO {
  return new Date(ms).toISOString().slice(0, 10);
}

export function somarDias(dia: DiaISO, n: number): DiaISO {
  return deUTC(paraUTC(dia) + n * MS_DIA);
}

/** O dia de hoje no fuso indicado (São Paulo por padrão). */
export function hojeISO(agora: Date = new Date(), fuso: string = FUSO_PADRAO): DiaISO {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
}

/** A hora (0 a 23) no fuso indicado. */
export function horaLocal(agora: Date = new Date(), fuso: string = FUSO_PADRAO): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: fuso, hour: '2-digit', hourCycle: 'h23' }).format(agora));
}

/** Os sete dias da semana que contém `dia`. */
export function semanaDe(dia: DiaISO, inicio: 'segunda' | 'domingo'): DiaISO[] {
  const diaSemana = new Date(paraUTC(dia)).getUTCDay(); // 0 = domingo
  const recuo = inicio === 'domingo' ? diaSemana : (diaSemana + 6) % 7;
  const primeiro = somarDias(dia, -recuo);
  return Array.from({ length: 7 }, (_, i) => somarDias(primeiro, i));
}

export function saudacaoPara(hora: number): 'Bom dia!' | 'Boa tarde!' | 'Boa noite!' {
  if (hora >= 5 && hora < 12) return 'Bom dia!';
  if (hora >= 12 && hora < 18) return 'Boa tarde!';
  return 'Boa noite!';
}

const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function partes(dia: DiaISO) {
  const data = new Date(paraUTC(dia));
  return { semana: data.getUTCDay(), dia: data.getUTCDate(), mes: data.getUTCMonth() };
}

/** "Sexta, 12 de dezembro" */
export function formatarDiaLongo(dia: DiaISO): string {
  const p = partes(dia);
  return `${DIAS_LONGOS[p.semana]}, ${p.dia} de ${MESES[p.mes]}`;
}

/** "sex, 12 dez" */
export function formatarDiaCurto(dia: DiaISO): string {
  const p = partes(dia);
  return `${DIAS_CURTOS[p.semana]}, ${p.dia} ${MESES[p.mes].slice(0, 3)}`;
}

/** "sex" */
export function diaDaSemanaCurto(dia: DiaISO): string {
  return DIAS_CURTOS[partes(dia).semana];
}

/** Número do dia do mês ("12"). */
export function numeroDoDia(dia: DiaISO): number {
  return partes(dia).dia;
}

/** Diferença em dias de `a` até `b`. */
export function diasEntre(a: DiaISO, b: DiaISO): number {
  return Math.round((paraUTC(b) - paraUTC(a)) / MS_DIA);
}
