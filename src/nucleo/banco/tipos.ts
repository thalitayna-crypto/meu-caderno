import type { AreaId } from '../../visual/areas';

/** Formato comum de todo registro que sincroniza entre aparelhos. */
export interface RegistroBase {
  id: string;
  criadoEm: string;
  atualizadoEm: string;
  /** Exclusão suave: o registro vira lápide para a exclusão chegar aos outros aparelhos. */
  excluidoEm?: string;
  /** Aparelho que fez a última edição. */
  aparelho: string;
}

export type { AreaId };

export interface Preferencias extends RegistroBase {
  nome?: string;
  primeiroDia: 'segunda' | 'domingo';
  areasOcultas: AreaId[];
}

/** Retrato de todos os dados sincronizáveis: é o formato do arquivo no Dropbox e do backup. */
export interface Instantaneo {
  formato: 'meu-caderno';
  versaoEsquema: number;
  geradoEm: string;
  tabelas: Record<string, RegistroBase[]>;
}

/**
 * 3: Calendário (compromissos). 4: Faculdade (disciplinas, avaliações, semestre, ideias).
 * 5: Trabalho (perfil, criança e itens). 6: Vida acadêmica (produções, ideias, metas e fontes).
 * 7: Estudos (interesses, cursos, mini-projetos, recursos, registros e hiperfocos).
 * 8: Saúde (médicos, consultas e exames, rotinas e plano). 9: Estágio (configuração, documentos, dias, diário e relatório).
 * (O banco local tem a própria numeração do Dexie: hoje, versão 10.)
 * Um app mais antigo pede para atualizar em vez de sincronizar pela metade.
 */
export const VERSAO_ESQUEMA = 9;
