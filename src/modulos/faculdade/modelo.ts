import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

/** Uma aula fixa na semana. `diaSemana`: 0 = domingo … 6 = sábado. Horários de São Paulo, "HH:MM". */
export interface Horario {
  diaSemana: number;
  inicio: string;
  fim: string;
  sala?: string;
}

export interface Disciplina extends RegistroBase {
  nome: string;
  professor?: string;
  horarios: Horario[];
  /** Período das aulas. Sem início, as aulas valem desde sempre; sem fim, até a disciplina ser arquivada. */
  inicio?: DiaISO;
  fim?: DiaISO;
  /** Média para passar, de 0 a 10. */
  mediaMinima: number;
  faltas: number;
  /** Quantas faltas pode ter; sem limite, o contador só conta. */
  limiteFaltas?: number;
  /** Disciplina de semestres passados: some da agenda e vai para "Arquivadas". */
  arquivada: boolean;
}

export type TipoAvaliacao = 'prova' | 'trabalho' | 'atividade';

export interface Avaliacao extends RegistroBase {
  disciplinaId: string;
  titulo: string;
  tipo: TipoAvaliacao;
  data: DiaISO;
  /** "HH:MM", opcional. */
  hora?: string;
  peso: number;
  /** Sem nota ainda: undefined. */
  nota?: number;
  notaMaxima: number;
  /** Trabalho ou atividade já entregue (sai das próximas entregas mesmo sem nota). */
  entregue: boolean;
}

export type DadosDisciplina = Omit<Disciplina, keyof RegistroBase>;
export type DadosAvaliacao = Omit<Avaliacao, keyof RegistroBase>;

export const NOME_DO_TIPO: Record<TipoAvaliacao, string> = { prova: 'Prova', trabalho: 'Trabalho', atividade: 'Atividade' };
