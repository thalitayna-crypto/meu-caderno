import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

export type TipoProducao =
  | 'resumo-simples' | 'resumo-expandido' | 'artigo-anais' | 'artigo-periodico' | 'capitulo' | 'ebook' | 'poster' | 'relato' | 'outro';
export type Veiculo = 'anais' | 'periodico' | 'livro' | 'outro';
export type Modalidade = 'presencial' | 'online' | 'hibrido';
export type Status = 'ideia' | 'escrita' | 'revisao' | 'submetido' | 'avaliacao' | 'aceito' | 'publicado' | 'rejeitado' | 'desistiu';
export type TipoPrazo = 'inscricao' | 'resumo' | 'completo' | 'final' | 'apresentacao' | 'evento' | 'publicacao' | 'outro';
export type SituacaoPagamento = 'pendente' | 'pago' | 'isento';

export interface Autor {
  id: string;
  nome: string;
  /** A própria usuária (aparece como "Você"). */
  eu?: boolean;
  correspondente?: boolean;
  /** Coautor ainda não confirmou participação. */
  aguardando?: boolean;
}

export interface Prazo {
  id: string;
  tipo: TipoPrazo;
  dia: DiaISO;
  /** Só para "outro" ou para detalhar. */
  rotulo?: string;
  feito: boolean;
}

export interface Custo {
  id: string;
  descricao: string;
  /** Centavos. */
  valor: number;
  vencimento?: DiaISO;
  situacao: SituacaoPagamento;
  /** Lançamento criado nas Finanças a partir deste custo. */
  movimentacaoId?: string;
}

export interface Producao extends RegistroBase {
  tipo: 'producao';
  titulo: string;
  formato: TipoProducao;
  /** Nome do evento, do periódico ou do livro. */
  evento?: string;
  veiculo: Veiculo;
  modalidade?: Modalidade;
  link?: string;
  /** DOI, link dos anais ou do certificado. */
  linkPublicacao?: string;
  status: Status;
  sozinha: boolean;
  autores: Autor[];
  prazos: Prazo[];
  custos: Custo[];
  /** Ano de referência (o do evento ou da submissão). */
  ano: number;
  notas?: string;
  /** O que os avaliadores disseram. */
  parecer?: string;
}

export interface IdeiaPesquisa extends RegistroBase {
  tipo: 'ideia';
  titulo: string;
  texto?: string;
}

export type CriterioMeta = 'submetidos' | 'aceitos' | 'publicados' | 'periodico';
export interface Meta extends RegistroBase {
  tipo: 'meta';
  criterio: CriterioMeta;
  alvo: number;
  ano: number;
}

export interface Fonte extends RegistroBase {
  tipo: 'fonte';
  nome: string;
  url: string;
  notas?: string;
}

export type ItemAcademico = Producao | IdeiaPesquisa | Meta | Fonte;
type SemBase<T> = T extends RegistroBase ? Omit<T, keyof RegistroBase> : never;
export type DadosAcademico = SemBase<ItemAcademico>;
export type DadosProducao = SemBase<Producao>;

export const NOME_DO_FORMATO: Record<TipoProducao, string> = {
  'resumo-simples': 'Resumo simples',
  'resumo-expandido': 'Resumo expandido',
  'artigo-anais': 'Artigo completo (anais)',
  'artigo-periodico': 'Artigo de periódico',
  capitulo: 'Capítulo de livro ou e-book',
  ebook: 'E-book ou livro',
  poster: 'Pôster',
  relato: 'Relato de experiência',
  outro: 'Outro',
};
/** Onde cada formato costuma sair; a usuária pode trocar. */
export const VEICULO_DO_FORMATO: Record<TipoProducao, Veiculo> = {
  'resumo-simples': 'anais', 'resumo-expandido': 'anais', 'artigo-anais': 'anais', 'artigo-periodico': 'periodico',
  capitulo: 'livro', ebook: 'livro', poster: 'anais', relato: 'anais', outro: 'outro',
};
export const NOME_DO_VEICULO: Record<Veiculo, string> = { anais: 'Anais de evento', periodico: 'Periódico', livro: 'Livro ou e-book', outro: 'Outro' };
export const NOME_DA_MODALIDADE: Record<Modalidade, string> = { presencial: 'Presencial', online: 'Online', hibrido: 'Híbrido' };

export const ETAPAS: Status[] = ['ideia', 'escrita', 'revisao', 'submetido', 'avaliacao', 'aceito', 'publicado'];
export const NOME_DO_STATUS: Record<Status, string> = {
  ideia: 'Ideia', escrita: 'Em escrita', revisao: 'Revisando', submetido: 'Submetido', avaliacao: 'Em avaliação',
  aceito: 'Aceito', publicado: 'Publicado', rejeitado: 'Rejeitado', desistiu: 'Desisti',
};
/** Tom de cada status: cinza rascunho, azul andamento, amarelo aguardando, verde aceito, vermelho rejeitado. */
export type Tom = 'cinza' | 'azul' | 'amarelo' | 'verde' | 'vermelho';
export const TOM_DO_STATUS: Record<Status, Tom> = {
  ideia: 'cinza', escrita: 'azul', revisao: 'azul', submetido: 'amarelo', avaliacao: 'amarelo',
  aceito: 'verde', publicado: 'verde', rejeitado: 'vermelho', desistiu: 'cinza',
};
/** O botão rápido do cartão: o próximo passo natural. */
export const PROXIMO_PASSO: Partial<Record<Status, { para: Status; texto: string }>> = {
  ideia: { para: 'escrita', texto: 'Comecei a escrever' },
  escrita: { para: 'revisao', texto: 'Passar para revisão' },
  revisao: { para: 'submetido', texto: 'Marcar como submetido' },
  submetido: { para: 'avaliacao', texto: 'Está em avaliação' },
  avaliacao: { para: 'aceito', texto: 'Foi aceito!' },
  aceito: { para: 'publicado', texto: 'Foi publicado' },
};

export const NOME_DO_PRAZO: Record<TipoPrazo, string> = {
  inscricao: 'Inscrição e pagamento', resumo: 'Submissão do resumo', completo: 'Submissão do trabalho completo',
  final: 'Envio da versão final', apresentacao: 'Apresentação', evento: 'Data do evento', publicacao: 'Previsão de publicação', outro: 'Outro prazo',
};
/** Grupos de cor no calendário: submissão, pagamento, evento e outros. */
export type GrupoPrazo = 'submissao' | 'pagamento' | 'evento' | 'outro';
export const GRUPO_DO_PRAZO: Record<TipoPrazo, GrupoPrazo> = {
  inscricao: 'pagamento', resumo: 'submissao', completo: 'submissao', final: 'submissao',
  apresentacao: 'evento', evento: 'evento', publicacao: 'outro', outro: 'outro',
};
export const COR_DO_GRUPO: Record<GrupoPrazo, string> = { submissao: '#7D6BB0', pagamento: '#C06640', evento: '#3F6E9E', outro: '#8C7B74' };
export const NOME_DO_GRUPO: Record<GrupoPrazo, string> = { submissao: 'Submissão', pagamento: 'Pagamento', evento: 'Evento', outro: 'Outros' };

export const NOME_DO_CRITERIO: Record<CriterioMeta, (n: number) => string> = {
  submetidos: (n) => `Submeter ${n} ${n === 1 ? 'trabalho' : 'trabalhos'}`,
  aceitos: (n) => `Ter ${n} ${n === 1 ? 'trabalho aceito' : 'trabalhos aceitos'}`,
  publicados: (n) => `Publicar ${n} ${n === 1 ? 'trabalho' : 'trabalhos'}`,
  periodico: (n) => `Publicar ${n} ${n === 1 ? 'artigo' : 'artigos'} em periódico`,
};
