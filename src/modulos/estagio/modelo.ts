import type { RegistroBase } from '../../nucleo/banco/tipos';
import type { DiaISO } from '../../nucleo/datas';

/** III: Gestão Escolar (7º semestre). IV: Ambiente Não Escolar (8º semestre). */
export type QualEstagio = 'III' | 'IV';

export const ESTAGIOS: Record<QualEstagio, { nome: string; foco: string; semestre: number; titulo: string }> = {
  III: { nome: 'Estágio III', foco: 'Gestão Escolar', semestre: 7, titulo: 'Estágio III – Gestão Escolar' },
  IV: { nome: 'Estágio IV', foco: 'Ambiente Não Escolar', semestre: 8, titulo: 'Estágio IV – Ambiente Não Escolar' },
};

/** Aula obrigatória da disciplina de estágio na faculdade (vira uma disciplina na aba Faculdade). */
export interface AulaObrigatoria {
  /** 0 = domingo … 6 = sábado. */
  diaSemana: number;
  inicio: string;
  fim: string;
  local?: string;
}

/** Configuração e informações fixas. Um registro só, de id fixo. */
export interface ConfigEstagio {
  tipo: 'config';
  estagio: QualEstagio;
  /** Dias da semana em que vou à instituição (0 = domingo … 6 = sábado). */
  diasSemana: number[];
  /** Carga prevista por dia, de 4 a 6 horas. */
  horasPorDia: number;
  /** Horário de chegada de costume, "HH:MM" (opcional: sem ele, o dia aparece como dia inteiro). */
  horaEntrada?: string;
  inicio?: DiaISO;
  cargaTotal: number;
  aula?: AulaObrigatoria;
  /** Disciplina criada na Faculdade para este estágio. */
  disciplinaId?: string;
  /** Prazo do relatório: dias corridos depois do fim. */
  prazoRelatorioDias: number;
  unidade?: string;
  enderecoUnidade?: string;
  supervisor?: string;
  orientadora?: string;
  emailOrientadora?: string;
  seguradora?: string;
  apolice?: string;
  representanteIes?: string;
  observacoes?: string;
}
export const ID_CONFIG = 'config';

export type StatusDocumento = 'pendente' | 'andamento' | 'assinatura-aluno' | 'assinatura-unidade' | 'assinatura-ies' | 'carimbo' | 'concluido' | 'nao-se-aplica';

export const STATUS: Record<StatusDocumento, { nome: string; curto: string; tom: 'vermelho' | 'laranja' | 'amarelo' | 'verde' | 'cinza' }> = {
  pendente: { nome: 'Pendente', curto: 'Pendente', tom: 'vermelho' },
  andamento: { nome: 'Em andamento', curto: 'Em andamento', tom: 'laranja' },
  'assinatura-aluno': { nome: 'Falta assinatura – Aluno', curto: 'Falta minha assinatura', tom: 'amarelo' },
  'assinatura-unidade': { nome: 'Falta assinatura – Unidade Concedente', curto: 'Falta assinatura da Unidade', tom: 'amarelo' },
  'assinatura-ies': { nome: 'Falta assinatura – IES', curto: 'Falta assinatura da IES', tom: 'amarelo' },
  carimbo: { nome: 'Falta carimbo', curto: 'Falta carimbo', tom: 'amarelo' },
  concluido: { nome: 'Concluído', curto: 'Concluído', tom: 'verde' },
  'nao-se-aplica': { nome: 'Não se aplica', curto: 'Não se aplica', tom: 'cinza' },
};
export const ORDEM_STATUS = Object.keys(STATUS) as StatusDocumento[];
export const FALTA_ASSINATURA: StatusDocumento[] = ['assinatura-aluno', 'assinatura-unidade', 'assinatura-ies', 'carimbo'];

export interface ItemChecklist { id: string; texto: string; feito: boolean }

export interface Documento {
  tipo: 'documento';
  estagio: QualEstagio;
  nome: string;
  status: StatusDocumento;
  checklist: ItemChecklist[];
  observacoes?: string;
  /** Link do arquivo (Drive, portal…). */
  link?: string;
  prazo?: DiaISO;
  ordem: number;
}

/** Um dia de estágio registrado (fui). */
export interface DiaDeEstagio {
  tipo: 'dia';
  estagio: QualEstagio;
  dia: DiaISO;
  entrada?: string;
  saida?: string;
  atividades?: string;
  regencia: boolean;
  observacoes?: string;
}

/** Anotação do diário de campo. */
export interface Anotacao {
  tipo: 'nota';
  estagio: QualEstagio;
  dia: DiaISO;
  texto: string;
  tags: string[];
  usarNoRelatorio: boolean;
}
export const TAGS = ['Rotina', 'Interação', 'Conflito', 'Aprendizado', 'Gestão', 'Regência', 'Ideia para o relatório'];

export interface EstadoSecao { texto?: string; info?: string; orientacao?: string; marcados?: string[]; concluida?: boolean }

/** O relatório final de um estágio (id "relatorio-III" ou "relatorio-IV"). */
export interface Relatorio {
  tipo: 'relatorio';
  estagio: QualEstagio;
  secoes: Record<string, EstadoSecao>;
  formatacao: string[];
  entregue?: boolean;
}
export const idRelatorio = (e: QualEstagio) => `relatorio-${e}`;

export type ItemEstagio = (ConfigEstagio | Documento | DiaDeEstagio | Anotacao | Relatorio) & RegistroBase;
export type DadosEstagio = ConfigEstagio | Documento | DiaDeEstagio | Anotacao | Relatorio;

/** Documentos de todo estágio, com o checklist de cada um. */
export const DOCUMENTOS_PADRAO: { nome: string; checklist: string[] }[] = [
  { nome: 'Termo de Compromisso de Estágio (TCE)', checklist: ['Gerado e preenchido', 'Assinado por mim', 'Assinado pela Unidade Concedente', 'Assinado pela IES', 'Enviado no portal'] },
  { nome: 'Termo de Aceite', checklist: ['Preenchido', 'Assinado pela Unidade Concedente', 'Carimbado', 'Entregue'] },
  { nome: 'Ficha de Frequência', checklist: ['Preenchida a cada dia', 'Assinada pela supervisão', 'Carimbada', 'Entregue'] },
  { nome: 'Formulário de Caracterização da Instituição', checklist: ['Dados coletados', 'Preenchido', 'Assinado pela Unidade Concedente', 'Anexado ao relatório'] },
  { nome: 'Plano Diário', checklist: ['Planos escritos', 'Revisados', 'Anexados ao relatório'] },
  { nome: 'Registro de Atividades Desenvolvidas', checklist: ['Atividades registradas', 'Assinado pela supervisão', 'Entregue'] },
  { nome: 'Projeto de Intervenção', checklist: ['Tema definido', 'Escrito', 'Aplicado', 'Anexado ao relatório'] },
  { nome: 'Avaliação de Desempenho', checklist: ['Entregue à supervisão', 'Preenchida pela Unidade Concedente', 'Assinada e carimbada', 'Entregue à IES'] },
  { nome: 'Relatório Final', checklist: ['Seções escritas', 'Formatação conferida', 'Anexos na ordem', 'Entregue'] },
];

export interface SecaoRelatorio { id: string; titulo: string; orientacao: string; itens?: string[]; escrita: boolean }

/** Estrutura do relatório. A Seção 2 muda conforme o estágio. */
export function secoesDoRelatorio(e: QualEstagio): SecaoRelatorio[] {
  const gestao = e === 'III';
  return [
    { id: 'capa', titulo: 'Capa e Folha de Rosto', escrita: false, orientacao: 'Confira se tudo o que precisa constar está lá.',
      itens: ['Nome da instituição, centro e curso', 'Meu nome completo', `Título: Relatório de ${ESTAGIOS[e].titulo}`, 'Cidade e ano', 'Folha de rosto com a natureza do trabalho', 'Nome da orientadora'] },
    { id: 'sumario', titulo: 'Sumário', escrita: false, orientacao: 'Faça por último, com as seções e anexos e a página de cada um.',
      itens: ['Todas as seções listadas', 'Anexos listados', 'Números de página conferidos'] },
    { id: 's1', titulo: 'Seção 1 – Análise do Estágio', escrita: true,
      orientacao: 'Apresente a instituição (Unidade Concedente), o período, a carga horária e como o estágio aconteceu. Use o Formulário de Caracterização: estrutura, público, equipe, rotina e proposta pedagógica. Relacione o que viu com autores das disciplinas.' },
    { id: 's2', titulo: gestao ? 'Seção 2 – Relatório sobre a Gestão Escolar' : 'Seção 2 – Relatório sobre o Ambiente Não Escolar', escrita: true,
      orientacao: gestao
        ? 'Descreva a gestão da escola: organização (direção, coordenação, secretaria), gestão democrática, PPP, conselhos, documentos e o papel do pedagogo gestor. Traga situações observadas e analise com a teoria.'
        : 'Descreva o espaço não escolar: o que a instituição faz, quem atende, como o pedagogo atua ali e quais práticas educativas acontecem fora da escola. Traga situações observadas e analise com a teoria.' },
    { id: 's3', titulo: 'Seção 3 – Relatório do Estágio de Regência', escrita: true,
      orientacao: 'Conte as atividades que você conduziu: o que planejou, como aplicou, como o público respondeu e o que aprendeu. Use os Planos Diários e o Registro de Atividades.' },
    { id: 's4', titulo: 'Seção 4 – Projeto de Intervenção', escrita: true,
      orientacao: 'Apresente o problema observado, a justificativa, os objetivos, a metodologia, como foi aplicado e os resultados.' },
    { id: 's5', titulo: 'Seção 5 – Considerações Finais', escrita: true,
      orientacao: 'Retome os objetivos, diga o que o estágio acrescentou à sua formação, os desafios e as aprendizagens.' },
    { id: 's6', titulo: 'Seção 6 – Referências', escrita: true,
      orientacao: 'Liste só o que foi citado no texto, em ordem alfabética, no padrão ABNT (NBR 6023).' },
    { id: 'anexos', titulo: 'Anexos', escrita: false, orientacao: 'Coloque na ordem abaixo, cada um com o título “ANEXO A”, “ANEXO B”…',
      itens: ['Termo de Compromisso de Estágio (TCE)', 'Termo de Aceite', 'Ficha de Frequência', 'Formulário de Caracterização da Instituição', 'Planos Diários', 'Registro de Atividades Desenvolvidas', 'Projeto de Intervenção', 'Avaliação de Desempenho'] },
  ];
}

export const FORMATACAO = [
  'Fonte Arial ou Times New Roman, tamanho 12',
  'Espaçamento 1,5 entre linhas',
  'Margens: superior e esquerda 3 cm; inferior e direita 2 cm',
  'Recuo de 1,25 cm no início dos parágrafos',
  'Citações longas: tamanho 10, recuo de 4 cm, espaço simples',
  'Títulos das seções numerados e em negrito',
  'Páginas numeradas no canto superior direito',
  'Referências em ABNT, alinhadas à esquerda',
  'Anexos na ordem certa',
];

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
