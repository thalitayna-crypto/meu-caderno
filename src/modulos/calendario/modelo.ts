import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

export type Repeticao = 'nao' | 'semanal' | 'mensal' | 'anual';

/** Um compromisso do Calendário. Os horários são de São Paulo; sem `hora`, vale o dia todo. */
export interface Compromisso extends RegistroBase {
  titulo: string;
  /** Primeiro (ou único) dia. */
  dia: DiaISO;
  /** "HH:MM". Sem hora = dia todo. */
  hora?: string;
  /** "HH:MM", no mesmo dia, depois de `hora`. */
  horaFim?: string;
  local?: string;
  notas?: string;
  repeticao: Repeticao;
  /** Último dia em que a repetição vale (inclusive). Sem ele, repete para sempre. */
  ate?: DiaISO;
}

export type DadosCompromisso = Omit<Compromisso, keyof RegistroBase>;
