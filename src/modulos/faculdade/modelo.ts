import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

/** Uma aula fixa na semana. `diaSemana`: 0 = domingo … 6 = sábado. Horários de São Paulo, "HH:MM". */
export interface Horario {
  diaSemana: number;
  inicio: string;
  fim: string;
  sala?: string;
}

/** Presencial; híbrida (aulas + 2 questionários do AVA que somam até 2 pontos); online, a DOL (4 questionários + AV2). */
export type Modalidade = 'presencial' | 'hibrida' | 'online';

export type AreaDoConhecimento = 'exatas' | 'humanas' | 'biologicas' | 'saude' | 'sociais' | 'linguagens' | 'outra';

/** Marcação de uma aula: chave "AAAA-MM-DD HH:MM" (dia e início). */
export type Presenca = 'presenca' | 'falta';

export interface Disciplina extends RegistroBase {
  nome: string;
  professor?: string;
  horarios: Horario[];
  /** Período das aulas. Sem início, valem desde o início do semestre (ou sempre); sem fim, até o fim do semestre. */
  inicio?: DiaISO;
  fim?: DiaISO;
  /** Média para passar, de 0 a 10. */
  mediaMinima: number;
  faltas: number;
  /** Quantas faltas pode ter; sem limite, o contador só conta. */
  limiteFaltas?: number;
  /** Concluída (semestre que acabou): some da agenda e vai para "Concluídas". */
  arquivada: boolean;
  /** Campos a partir da segunda versão da área; registros antigos não têm. */
  modalidade?: Modalidade;
  /** Id de uma das CORES_DISCIPLINA. */
  cor?: string;
  area?: AreaDoConhecimento;
  /** Carga horária total, em horas. */
  cargaHoraria?: number;
  /** Sala virtual, AVA ou plataforma da aula. */
  link?: string;
  /** Progresso de conteúdo: feito de total (capítulos, unidades…). */
  conteudoTotal?: number;
  conteudoFeito?: number;
  presencas?: Record<string, Presenca>;
}

export type TipoAvaliacao = 'prova' | 'trabalho' | 'lista' | 'projeto' | 'atividade' | 'questionario';
export type StatusTarefa = 'nao-iniciado' | 'em-andamento' | 'entregue';
export type Prioridade = 'baixa' | 'media' | 'alta';

export interface Avaliacao extends RegistroBase {
  disciplinaId: string;
  titulo: string;
  tipo: TipoAvaliacao;
  /** Dia da prova ou prazo de entrega. */
  data: DiaISO;
  /** "HH:MM", opcional. */
  hora?: string;
  peso: number;
  /** Sem nota ainda: undefined. */
  nota?: number;
  notaMaxima: number;
  /** Já entregue (sai das pendências mesmo sem nota). Mantido junto com `status` para registros antigos. */
  entregue: boolean;
  status?: StatusTarefa;
  prioridade?: Prioridade;
  /** Ponto extra: a nota soma direto na média (questionários das híbridas), sem entrar no peso. */
  extra?: boolean;
  /** Prova: pontos já garantidos por trabalhos. */
  pontosGuardados?: number;
  /** Prova: o que estudar. */
  topicos?: string;
  /** Depois da nota: comentário rápido. */
  feedback?: string;
}

/** Ideia de TCC ou de projeto futuro. */
export interface Ideia extends RegistroBase {
  titulo: string;
  tipo: 'tcc' | 'projeto';
  notas?: string;
}

/** O semestre atual: datas do período letivo. Um registro só, de id fixo. */
export interface Semestre extends RegistroBase {
  nome?: string;
  inicio: DiaISO;
  fim: DiaISO;
}
export const ID_SEMESTRE = 'semestre-atual';

export type DadosDisciplina = Omit<Disciplina, keyof RegistroBase>;
export type DadosAvaliacao = Omit<Avaliacao, keyof RegistroBase>;
export type DadosIdeia = Omit<Ideia, keyof RegistroBase>;

export const NOME_DO_TIPO: Record<TipoAvaliacao, string> = {
  prova: 'Prova', trabalho: 'Trabalho', lista: 'Lista', projeto: 'Projeto', atividade: 'Atividade', questionario: 'Questionário',
};
export const NOME_DO_STATUS: Record<StatusTarefa, string> = { 'nao-iniciado': 'Não iniciado', 'em-andamento': 'Em andamento', entregue: 'Entregue' };
export const NOME_DA_PRIORIDADE: Record<Prioridade, string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
export const NOME_DA_MODALIDADE: Record<Modalidade, string> = { presencial: 'Presencial', hibrida: 'Híbrida', online: 'Online (DOL)' };
export const NOME_DA_AREA: Record<AreaDoConhecimento, string> = {
  exatas: 'Exatas', humanas: 'Humanas', biologicas: 'Biológicas', saude: 'Saúde', sociais: 'Sociais aplicadas', linguagens: 'Linguagens', outra: 'Outra',
};

/** Cores das disciplinas: tons médios, que seguram texto branco e funcionam como faixa e bolinha. */
export const CORES_DISCIPLINA: { id: string; nome: string; valor: string }[] = [
  { id: 'rosa', nome: 'Rosa antigo', valor: '#AD6B7D' },
  { id: 'azul', nome: 'Azul', valor: '#3F6E9E' },
  { id: 'verde', nome: 'Verde', valor: '#2E6B55' },
  { id: 'mostarda', nome: 'Mostarda', valor: '#9A7420' },
  { id: 'lilas', nome: 'Lilás', valor: '#7559A0' },
  { id: 'terracota', nome: 'Terracota', valor: '#B0533A' },
  { id: 'petroleo', nome: 'Petróleo', valor: '#24707A' },
  { id: 'grafite', nome: 'Grafite', valor: '#5B6472' },
];
