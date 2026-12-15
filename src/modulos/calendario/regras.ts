import { type DiaISO, type MesISO, diasEntre, primeiroDiaDoMes, semanaDe, somarDias, somarMeses, ultimoDiaDoMes } from '../../nucleo/datas';
import type { Compromisso, DadosCompromisso } from './modelo';

/** O dia `dia` do mês, ou o último dia do mês quando ele é mais curto (31 → 30, 29/02 → 28/02). */
function diaNoMes(mes: MesISO, dia: number): DiaISO {
  const ultimo = ultimoDiaDoMes(mes);
  return Number(ultimo.slice(8)) < dia ? ultimo : `${mes}-${String(dia).padStart(2, '0')}`;
}

/** Os dias, entre `de` e `ate` (inclusive), em que o compromisso acontece. */
export function ocorrencias(c: Pick<Compromisso, 'dia' | 'repeticao' | 'ate'>, de: DiaISO, ate: DiaISO): DiaISO[] {
  const inicio = c.dia > de ? c.dia : de;
  const fim = c.repeticao !== 'nao' && c.ate && c.ate < ate ? c.ate : ate;
  if (c.repeticao === 'nao') return c.dia >= de && c.dia <= ate ? [c.dia] : [];
  if (inicio > fim) return [];

  const dias: DiaISO[] = [];
  if (c.repeticao === 'semanal') {
    const passos = Math.ceil(diasEntre(c.dia, inicio) / 7);
    for (let d = somarDias(c.dia, passos * 7); d <= fim; d = somarDias(d, 7)) dias.push(d);
    return dias;
  }
  const numero = Number(c.dia.slice(8));
  const passo = c.repeticao === 'anual' ? 12 : 1;
  // Primeiro mês candidato: o mês do compromisso, avançado de `passo` em `passo` até alcançar o intervalo.
  let mes = c.dia.slice(0, 7);
  while (ultimoDiaDoMes(mes) < inicio) mes = somarMeses(mes, passo);
  for (; primeiroDiaDoMes(mes) <= fim; mes = somarMeses(mes, passo)) {
    const d = diaNoMes(mes, numero);
    if (d >= inicio && d <= fim) dias.push(d);
  }
  return dias;
}

/** São Paulo não tem horário de verão desde 2019: o fuso é sempre -03:00. */
const FUSO_SP = '-03:00';

/** O instante exato (ISO, UTC) de um horário de São Paulo. */
export function momento(dia: DiaISO, hora: string): string {
  return new Date(`${dia}T${hora}:00${FUSO_SP}`).toISOString();
}

/** Os dias da grade de um mês: semanas inteiras, começando no dia escolhido nas preferências. */
export function gradeDoMes(mes: MesISO, primeiroDia: 'segunda' | 'domingo'): DiaISO[] {
  const inicio = semanaDe(primeiroDiaDoMes(mes), primeiroDia)[0];
  const fim = semanaDe(ultimoDiaDoMes(mes), primeiroDia)[6];
  return Array.from({ length: diasEntre(inicio, fim) + 1 }, (_, i) => somarDias(inicio, i));
}

const semTraco = (dia: DiaISO) => dia.replaceAll('-', '');
const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const hhmmss = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`;
const REGRA_GOOGLE = { semanal: 'WEEKLY', mensal: 'MONTHLY', anual: 'YEARLY' } as const;

/**
 * Link que abre o Google Agenda com o compromisso preenchido, para a pessoa salvar lá e ganhar
 * lembretes no celular. Não precisa de conta conectada nem de servidor.
 */
export function linkGoogleAgenda(c: DadosCompromisso, dia: DiaISO): string {
  let datas: string;
  if (!c.hora) {
    datas = `${semTraco(dia)}/${semTraco(somarDias(dia, 1))}`;
  } else {
    const inicio = minutos(c.hora);
    const fim = c.horaFim ? minutos(c.horaFim) : inicio + 60;
    const diaFim = fim >= 24 * 60 ? somarDias(dia, 1) : dia;
    datas = `${semTraco(dia)}T${hhmmss(inicio)}/${semTraco(diaFim)}T${hhmmss(fim % (24 * 60))}`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: c.titulo, dates: datas, ctz: 'America/Sao_Paulo' });
  if (c.local) p.set('location', c.local);
  if (c.notas) p.set('details', c.notas);
  if (c.repeticao !== 'nao') p.set('recur', `RRULE:FREQ=${REGRA_GOOGLE[c.repeticao]}${c.ate ? `;UNTIL=${semTraco(c.ate)}` : ''}`);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** A mensagem do primeiro problema do formulário, ou null se está tudo certo. */
export function validarCompromisso(c: Pick<DadosCompromisso, 'titulo' | 'dia' | 'hora' | 'horaFim' | 'repeticao' | 'ate'>): string | null {
  if (!c.titulo.trim()) return 'Dê um nome ao compromisso.';
  if (!c.dia) return 'Escolha o dia.';
  if (c.horaFim && !c.hora) return 'Para ter fim, escolha também o início.';
  if (c.hora && c.horaFim && c.horaFim <= c.hora) return 'O fim precisa ser depois do início.';
  if (c.repeticao !== 'nao' && c.ate && c.ate <= c.dia) return 'A repetição precisa terminar depois do primeiro dia.';
  return null;
}
