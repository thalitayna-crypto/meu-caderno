import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

export type Setor = 'infantil' | 'fundamental';
export type Cargo = 'apoio' | 'sala';
export type Turno = 'manha' | 'tarde' | 'integral';

/** Perfil de trabalho: muda as seções da área. Registro único (id ID_PERFIL) na tabela trabalhoFichas. */
export interface PerfilTrabalho extends RegistroBase {
  escola?: string;
  setor: Setor;
  cargo: Cargo;
  turno: Turno;
  /** "HH:MM" */
  entrada?: string;
  saida?: string;
  /** Dias de trabalho: 0 = domingo … 6 = sábado. */
  dias: number[];
}

/** A criança acompanhada (auxiliar de apoio). Registro único (id ID_CRIANCA). Só o necessário: fica no aparelho e no Dropbox da pessoa. */
export interface Crianca extends RegistroBase {
  nome: string;
  turma?: string;
  necessidades?: string;
  preferencias?: string;
  gatilhos?: string;
}

export const ID_PERFIL = 'perfil';
export const ID_CRIANCA = 'crianca';

export type Prioridade = 'baixa' | 'media' | 'alta';
export type StatusDemanda = 'a-fazer' | 'fazendo' | 'feito';
export type MarcaDoDia = 'positivo' | 'atencao' | 'comunicar';
export type CategoriaNota = 'reuniao' | 'recado' | 'observacao' | 'estrategia' | 'ideia';

interface Base extends RegistroBase { notas?: string }

/** Evento do calendário mensal da escola. */
export interface EventoEscola extends Base { tipo: 'evento'; titulo: string; dia: DiaISO; hora?: string; horaFim?: string }
/** Demanda/tarefa; com `relatorio`, é um prazo de relatório ou devolutiva. */
export interface Demanda extends Base { tipo: 'tarefa'; titulo: string; dia?: DiaISO; prioridade: Prioridade; status: StatusDemanda; relatorio?: boolean }
/** Recado a passar para os responsáveis da criança. */
export interface LembretePais extends Base { tipo: 'lembrete'; texto: string; dia: DiaISO; comunicado: boolean; comunicadoEm?: DiaISO }
/** Registro do turno: o que aconteceu, com marcas. Um por dia. */
export interface RegistroDoDia extends Base { tipo: 'registro'; dia: DiaISO; texto: string; marcas: MarcaDoDia[] }
export interface Contato extends Base { tipo: 'contato'; nome: string; papel: string; telefone?: string }
/** Anotação: reunião/formação, recado da escola, observação, estratégia que funciona ou ideia de atividade. */
export interface Nota extends Base { tipo: 'nota'; categoria: CategoriaNota; titulo: string; texto?: string; dia?: DiaISO }
export interface Etapa { texto: string; prazo?: DiaISO; feita: boolean }
export interface Projeto extends Base { tipo: 'projeto'; titulo: string; prazo?: DiaISO; etapas: Etapa[] }
/** Material para separar ou repor. */
export interface Material extends Base { tipo: 'material'; nome: string; quantidade?: string; resolvido: boolean }

export type ItemTrabalho = EventoEscola | Demanda | LembretePais | RegistroDoDia | Contato | Nota | Projeto | Material;
export type TipoItem = ItemTrabalho['tipo'];
/** Dados de um item sem os campos do registro. */
export type DadosItem<T extends ItemTrabalho = ItemTrabalho> = T extends ItemTrabalho ? Omit<T, keyof RegistroBase> : never;

export const NOME_DO_SETOR: Record<Setor, string> = { infantil: 'Educação Infantil', fundamental: 'Ensino Fundamental' };
export const NOME_DO_CARGO: Record<Cargo, string> = { apoio: 'Auxiliar de apoio', sala: 'Auxiliar de sala' };
export const NOME_DO_TURNO: Record<Turno, string> = { manha: 'Manhã', tarde: 'Tarde', integral: 'Integral' };
export const NOME_DA_MARCA: Record<MarcaDoDia, string> = { positivo: 'Positivo', atencao: 'Atenção', comunicar: 'Comunicar aos pais' };
export const NOME_DA_CATEGORIA: Record<CategoriaNota, string> = {
  reuniao: 'Reunião ou formação', recado: 'Recado da escola', observacao: 'Observação', estrategia: 'Estratégia que funciona', ideia: 'Ideia de atividade',
};
export const NOME_DA_PRIORIDADE: Record<Prioridade, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
export const NOME_DO_STATUS: Record<StatusDemanda, string> = { 'a-fazer': 'A fazer', fazendo: 'Fazendo', feito: 'Feito' };

/** Cores por tipo de item no calendário do Trabalho. */
export const COR_DO_TIPO = { evento: '#3F6E9E', tarefa: '#A87A12', lembrete: '#7559A0' } as const;
