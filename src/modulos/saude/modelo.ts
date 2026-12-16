import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

export type Atendimento = 'plano' | 'particular' | 'ambos';
export interface Medico extends RegistroBase {
  tipo: 'medico';
  nome: string;
  especialidade: string;
  /** Unidade do plano ou consultório. */
  unidade?: string;
  endereco?: string;
  telefone?: string;
  whatsapp?: string;
  atendimento: Atendimento;
  /** "Meu de confiança". */
  confianca: boolean;
  /** Quem indicou, onde viu, por que é bom. */
  referencias?: string;
  notas?: string;
}

export type CategoriaEvento = 'consulta' | 'exame' | 'retorno';
export type StatusEvento = 'agendado' | 'realizado' | 'cancelado';
export interface ItemChecklist { id: string; texto: string; feito: boolean; nota?: string }
/** Uma consulta, exame ou retorno: agendado, depois realizado (com notas, checklist e avaliação). */
export interface Evento extends RegistroBase {
  tipo: 'evento';
  categoria: CategoriaEvento;
  /** Nome do exame, ou motivo da consulta. */
  titulo?: string;
  medicoId?: string;
  especialidade?: string;
  dia: DiaISO;
  /** HH:MM */
  hora?: string;
  local?: string;
  /** Preparo (jejum, levar exames…). */
  preparo?: string;
  status: StatusEvento;
  /** Rotina que este evento cumpre (ao realizar, atualiza a última vez). */
  rotinaId?: string;
  checklist: ItemChecklist[];
  notas?: string;
  /** 1 a 5 estrelas. */
  avaliacao?: number;
}

/** Exame ou consulta de rotina, com frequência. */
export interface Rotina extends RegistroBase {
  tipo: 'rotina';
  nome: string;
  /** De quantos em quantos meses. */
  frequenciaMeses: number;
  ultima?: DiaISO;
  especialidade?: string;
  notas?: string;
}

export interface Plano extends RegistroBase {
  tipo: 'plano';
  nome: string;
  carteirinha?: string;
  unidades?: string;
  observacoes?: string;
  /** Perguntas e itens que aparecem em toda consulta nova. */
  checklistPadrao: string[];
}
export const ID_PLANO = 'plano';
export const PLANO_PADRAO = 'Hapvida Nosso Plano Amplo';
export const CHECKLIST_PADRAO = ['Sintomas atuais', 'Dúvidas que quero tirar', 'Medicamentos em uso', 'Exames recentes', 'O que o médico orientou', 'Próximos passos'];

export type ItemSaude = Medico | Evento | Rotina | Plano;
type SemBase<T> = T extends RegistroBase ? Omit<T, keyof RegistroBase> : never;
export type DadosSaude = SemBase<ItemSaude>;

export const NOME_DA_CATEGORIA: Record<CategoriaEvento, string> = { consulta: 'Consulta', exame: 'Exame', retorno: 'Retorno' };
export const NOME_DO_ATENDIMENTO: Record<Atendimento, string> = { plano: 'Plano', particular: 'Particular', ambos: 'Plano e particular' };
export const FREQUENCIAS: { meses: number; nome: string }[] = [
  { meses: 3, nome: 'A cada 3 meses' }, { meses: 6, nome: 'Semestral' }, { meses: 12, nome: 'Anual' }, { meses: 24, nome: 'A cada 2 anos' },
];
/** Sugestões para começar as rotinas (a pessoa escolhe quais quer). */
export const ROTINAS_SUGERIDAS: { nome: string; frequenciaMeses: number; especialidade?: string }[] = [
  { nome: 'Check-up / clínico geral', frequenciaMeses: 12, especialidade: 'Clínica geral' },
  { nome: 'Exame de sangue (hemograma)', frequenciaMeses: 12 },
  { nome: 'Ginecologista + preventivo', frequenciaMeses: 12, especialidade: 'Ginecologia' },
  { nome: 'Dentista (limpeza)', frequenciaMeses: 6, especialidade: 'Odontologia' },
  { nome: 'Oftalmologista', frequenciaMeses: 12, especialidade: 'Oftalmologia' },
  { nome: 'Dermatologista', frequenciaMeses: 12, especialidade: 'Dermatologia' },
];
