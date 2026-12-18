import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

/** Prateleiras da tier list, de cima para baixo. */
export type Nivel = 'hiperfoco' | 'aprendendo' | 'medio' | 'um-dia' | 'dominado' | 'baixo';
export const NIVEIS: Nivel[] = ['hiperfoco', 'aprendendo', 'medio', 'um-dia', 'dominado', 'baixo'];
export const NOME_DO_NIVEL: Record<Nivel, string> = {
  hiperfoco: 'Hiperfoco', aprendendo: 'Aprendendo agora', medio: 'Interesse médio', 'um-dia': 'Quero um dia', dominado: 'Já dominei o básico', baixo: 'Baixo',
};
export const DICA_DO_NIVEL: Record<Nivel, string> = {
  hiperfoco: 'Obcecada agora', aprendendo: 'Estudando ativamente', medio: 'Quero aprofundar em breve', 'um-dia': 'Curiosidade para o futuro',
  dominado: 'Tenho base, posso revisar', baixo: 'Pouco interesse no momento',
};
export const COR_DO_NIVEL: Record<Nivel, string> = {
  hiperfoco: '#E0603A', aprendendo: '#3F7BD9', medio: '#D9A521', 'um-dia': '#9B7BD4', dominado: '#5E1428', baixo: '#A99C97',
};

/** Cores para as áreas de interesse. */
export const CORES_DE_AREA = ['#E0603A', '#3F7BD9', '#7D6BB0', '#D0566C', '#D9A521', '#C0517A', '#5E1428', '#8C7B74'];

export interface Area extends RegistroBase {
  tipo: 'area';
  nome: string;
  cor: string;
  nivel: Nivel;
}

export type StatusCurso = 'quero' | 'ativo' | 'pausado' | 'concluido';
export type Certificado = 'nao' | 'gratuito' | 'pago';
export type ModalidadeCurso = 'gravado' | 'ao-vivo' | 'presencial' | 'hibrido';
export interface Curso extends RegistroBase {
  tipo: 'curso';
  titulo: string;
  plataforma?: string;
  areaId?: string;
  modalidade?: ModalidadeCurso;
  cargaHoras?: number;
  certificado: Certificado;
  /** Centavos; vazio quando é gratuito. */
  valor?: number;
  /** Lançamento criado nas Finanças para o valor. */
  movimentacaoId?: string;
  /** 0 a 100. */
  progresso: number;
  status: StatusCurso;
  link?: string;
  notas?: string;
}

export interface Topico { id: string; texto: string; feito: boolean; /** Dia em que foi concluído. */ feitoEm?: DiaISO }
export type StatusProjeto = 'ativo' | 'pausado' | 'concluido';
/** Mini-projeto da "Faculdade particular": uma ementa curta com tópicos. */
export interface Projeto extends RegistroBase {
  tipo: 'projeto';
  titulo: string;
  areaId?: string;
  /** De onde veio a ementa (curso, universidade, livro). */
  origem?: string;
  modo: 'sequencial' | 'livre';
  topicos: Topico[];
  status: StatusProjeto;
  notas?: string;
}

export type FormatoRecurso = 'video' | 'leitura' | 'livro' | 'autor' | 'playlist' | 'podcast' | 'drive' | 'outro';
export interface Recurso extends RegistroBase {
  tipo: 'recurso';
  titulo: string;
  url?: string;
  formato: FormatoRecurso;
  areaId?: string;
  cursoId?: string;
  projetoId?: string;
  notas?: string;
}

/** Um registro de estudo: tempo e diário juntos (qualquer um dos dois pode ficar vazio). */
export interface Sessao extends RegistroBase {
  tipo: 'sessao';
  dia: DiaISO;
  minutos: number;
  areaId?: string;
  cursoId?: string;
  projetoId?: string;
  estudei?: string;
  aprendi?: string;
  duvida?: string;
  /** 1 cansada, 2 ok, 3 com energia. */
  energia?: 1 | 2 | 3;
}

/** Hiperfoco escolhido para uma semana ou um mês. Trocar cria outro (o histórico guarda as trocas). */
export interface Foco extends RegistroBase {
  tipo: 'foco';
  periodo: 'semana' | 'mes';
  /** Primeiro dia da semana ou do mês. */
  inicio: DiaISO;
  areaId: string;
  /** O que pretende estudar (só na semana). */
  checklist: Topico[];
}

export interface Ajustes extends RegistroBase {
  tipo: 'ajustes';
  /** Meta de estudo por semana, em minutos. */
  metaSemanal: number;
}
export const ID_AJUSTES = 'ajustes';
export const META_PADRAO = 300;

export type ItemEstudo = Area | Curso | Projeto | Recurso | Sessao | Foco | Ajustes;
type SemBase<T> = T extends RegistroBase ? Omit<T, keyof RegistroBase> : never;
export type DadosEstudo = SemBase<ItemEstudo>;

export const NOME_DO_STATUS_CURSO: Record<StatusCurso, string> = { quero: 'Quero fazer', ativo: 'Fazendo', pausado: 'Pausado', concluido: 'Concluído' };
export const NOME_DO_CERTIFICADO: Record<Certificado, string> = { nao: 'Sem certificado', gratuito: 'Certificado gratuito', pago: 'Certificado pago' };
export const NOME_DA_MODALIDADE: Record<ModalidadeCurso, string> = { gravado: 'Gravado', 'ao-vivo': 'Ao vivo', presencial: 'Presencial', hibrido: 'Híbrido' };
export const NOME_DO_STATUS_PROJETO: Record<StatusProjeto, string> = { ativo: 'Em andamento', pausado: 'Pausado', concluido: 'Concluído' };
export const NOME_DO_FORMATO: Record<FormatoRecurso, string> = {
  video: 'Vídeo', leitura: 'Leitura', livro: 'Livro', autor: 'Autor', playlist: 'Playlist', podcast: 'Podcast', drive: 'Google Drive', outro: 'Outro',
};
export const NOME_DA_ENERGIA: Record<1 | 2 | 3, string> = { 1: 'Cansada', 2: 'Ok', 3: 'Com energia' };
