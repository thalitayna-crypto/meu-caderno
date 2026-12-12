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

/** Áreas do app. Substituído pela lista definitiva em src/visual/areas.ts. */
export type AreaId = string;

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

export const VERSAO_ESQUEMA = 1;
