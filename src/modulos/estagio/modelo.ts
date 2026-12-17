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
  /** Anotação geral (orientação da professora, lembrete, dúvida), fora do diário de campo. */
  geral?: boolean;
}
export const TAGS = ['Rotina', 'Interação', 'Conflito', 'Aprendizado', 'Gestão', 'Regência', 'Ideia para o relatório'];
export const TAGS_GERAIS = ['Orientação da professora', 'Lembrete', 'Dúvida', 'Contato', 'Ideia para o relatório'];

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

/** O caminho do chamado no Portal do Aluno, do TCE ao envio do relatório (id "portal-III" ou "portal-IV"). */
export interface Portal {
  tipo: 'portal';
  estagio: QualEstagio;
  /** Ids dos passos já feitos (de ETAPAS_PORTAL). */
  feitos: string[];
  numeroChamado?: string;
  /** Datas que mudam os prazos. */
  geradoEm?: DiaISO;
  prazoEnvioTce?: DiaISO;
  observacoes?: string;
}
export const idPortal = (e: QualEstagio) => `portal-${e}`;

export interface EtapaPortal { id: string; titulo: string; resumo: string; passos: { id: string; texto: string }[]; dicas: string[] }

/** As etapas do chamado, como estão no guia de estágio. */
export const ETAPAS_PORTAL: EtapaPortal[] = [
  {
    id: 'gerar', titulo: 'Abrir o chamado e gerar o TCE', resumo: 'No Portal do Aluno, de preferência pelo computador.',
    passos: [
      { id: 'g1', texto: 'Menu Solicitações → Abrir Chamado' },
      { id: 'g2', texto: 'Buscar por "TERMO DE COMPROMISSO" → Estágio Obrigatório' },
      { id: 'g3', texto: 'Gerar → TCE (modelo da instituição)' },
      { id: 'g4', texto: 'Conferir RG e CPF (se houver erro, procurar o CRA antes de gerar)' },
      { id: 'g5', texto: 'Deixar "Indicação de orientador" em branco' },
      { id: 'g6', texto: 'Preencher o Representante da IES' },
      { id: 'g7', texto: 'Unidade concedente: Pessoa Jurídica, dados da escola, representante, cargo e local de estágio' },
      { id: 'g8', texto: 'Seguro obrigatório: apólice e seguradora' },
      { id: 'g9', texto: 'Caracterização: horários, vigência e carga semanal (sem bater com as aulas)' },
      { id: 'g10', texto: 'Orientadora de estágio, e-mail e cargo' },
      { id: 'g11', texto: 'Descrição das atividades' },
      { id: 'g12', texto: 'Preencher a planilha da turma para validação do TCE' },
    ],
    dicas: [
      'O início da vigência precisa ficar pelo menos 15 dias úteis depois da geração (tempo para o TCE chegar e coletar as assinaturas).',
      'Tire feriados nacionais e municipais da contagem. No 1º semestre, atenção à Páscoa (quinta e sexta não contam).',
      'Na data de encerramento, dá para acrescentar 2 dias de margem de segurança.',
      'O horário do estágio NÃO pode coincidir com o das suas disciplinas.',
    ],
  },
  {
    id: 'receber', titulo: 'Receber o TCE por e-mail', resumo: 'A devolutiva leva de 7 a 10 dias úteis, a partir do dia seguinte ao envio.',
    passos: [
      { id: 'r1', texto: 'TCE recebido por e-mail (com o link)' },
      { id: 'r2', texto: 'Anotar a data limite de envio' },
    ],
    dicas: ['O chamado fica salvo no Portal do Aluno, na seção "Chamados".'],
  },
  {
    id: 'assinar', titulo: 'Imprimir e coletar as assinaturas', resumo: 'Três vias, impressas só na frente da folha.',
    passos: [
      { id: 'a1', texto: 'Imprimir 3 vias (aluno, escola e relatório), só frente' },
      { id: 'a2', texto: 'Assinatura da Unidade Concedente' },
      { id: 'a3', texto: 'Minha assinatura (estagiária)' },
      { id: 'a4', texto: 'Entregar à professora para a assinatura da IES (ela devolve as 3 vias)' },
      { id: 'a5', texto: 'Carimbo da IES (coordenadora acadêmica)' },
      { id: 'a6', texto: 'Carimbo da Unidade Concedente (com CNPJ)' },
      { id: 'a7', texto: 'Carimbo do representante (diretor(a) ou coordenador(a))' },
    ],
    dicas: ['Sem o TCE assinado e carimbado, o estágio não tem validade.'],
  },
  {
    id: 'enviar-tce', titulo: 'Escanear e enviar o TCE no portal', resumo: 'Completo, com todas as assinaturas, antes da data limite.',
    passos: [
      { id: 'e1', texto: 'Escanear em PDF com menos de 5 MB' },
      { id: 'e2', texto: 'Enviar no Portal do Aluno, no chamado' },
    ],
    dicas: ['Guarde a 3ª via: ela vai anexada no relatório final.'],
  },
  {
    id: 'liberar', titulo: 'Aguardar o processamento', resumo: 'Depois do retorno, o portal libera o link para enviar o relatório e a frequência.',
    passos: [
      { id: 'l1', texto: 'Retorno do envio recebido' },
      { id: 'l2', texto: 'Link para anexar o relatório liberado' },
    ],
    dicas: [],
  },
  {
    id: 'enviar-final', titulo: 'Enviar o relatório no portal', resumo: 'Em até 20 dias corridos depois do fim do estágio.',
    passos: [
      { id: 'f1', texto: 'Relatório final em PDF' },
      { id: 'f2', texto: 'Avaliação de Desempenho' },
      { id: 'f3', texto: 'Ficha de Frequência' },
      { id: 'f4', texto: 'Enviado no portal' },
    ],
    dicas: ['A não entrega do relatório reprova automaticamente: não há segunda chamada nem prova final.'],
  },
];

/** Em qual etapa o chamado está: a primeira com passo por fazer (ou "fim" quando tudo foi feito). */
export function etapaAtual(feitos: string[]): EtapaPortal | undefined {
  return ETAPAS_PORTAL.find((e) => e.passos.some((p) => !feitos.includes(p.id)));
}

export type ItemEstagio = (ConfigEstagio | Documento | DiaDeEstagio | Anotacao | Relatorio | Portal) & RegistroBase;
export type DadosEstagio = ConfigEstagio | Documento | DiaDeEstagio | Anotacao | Relatorio | Portal;

export interface ModeloDocumento { nome: string; checklist: string[]; aMao: boolean; carimbo: string; dicas: string[] }

/** Documentos de todo estágio, com checklist e as regras do guia. Ordem: a dos anexos do relatório (o TCE primeiro, porque tudo começa nele). */
export const DOCUMENTOS_PADRAO: ModeloDocumento[] = [
  { nome: 'Termo de Compromisso de Estágio (TCE)', aMao: false, carimbo: 'Três carimbos: da IES, da Unidade Concedente (com CNPJ) e do representante',
    checklist: ['Gerado no portal', 'Assinado pela Unidade Concedente', 'Assinado por mim', 'Assinado pela IES', 'Três carimbos', 'Escaneado em PDF (menos de 5 MB)', 'Enviado no portal'],
    dicas: ['Três vias impressas só na frente: uma minha, uma da escola e uma para o relatório.', 'Acompanhe o passo a passo em "Chamado do portal".'] },
  { nome: 'Ficha de Frequência', aMao: true, carimbo: 'Carimbo da escola com CNPJ, legível, nas DUAS páginas (pode ficar sobre as linhas)',
    checklist: ['Preenchida a cada dia', 'Assinada pelo preceptor', 'Carimbada nas duas páginas', 'Escaneada', 'Cópia para entregar (a original fica comigo)'],
    dicas: ['Coordenador de área: deixar em branco.', 'Preceptor: o professor da sala.', 'Setor: o nível em que você está.', 'Período: conforme o TCE.', 'Teste o carimbo numa folha antes.'] },
  { nome: 'Avaliação de Desempenho', aMao: true, carimbo: 'Apenas o CNPJ da Unidade Concedente',
    checklist: ['Primeira página preenchida por mim', 'Entregue ao preceptor nos últimos dias', 'Avaliação preenchida pelo preceptor', 'Carimbada', 'Assinatura da IES'],
    dicas: ['Nome completo da preceptora; função: pedagoga ou professora.', 'Telefone e e-mail: de preferência os da escola.', 'Resumo das atividades: pode repetir as do TCE e acrescentar outras.', 'Leve frequência e avaliação para as assinaturas da IES assim que o estágio acabar.'] },
  { nome: 'Termo de Aceite', aMao: false, carimbo: 'Carimbo com CNPJ e o da representante',
    checklist: ['Digitado com meu nome completo e o estágio', 'Data do primeiro dia de estágio (conforme o TCE)', 'Município da instituição', 'Assinado pela representante', 'Carimbado'],
    dicas: ['Pode digitar o nome da representante e levar para ela assinar.'] },
  { nome: 'Formulário de Caracterização da Instituição', aMao: false, carimbo: 'Apenas o CNPJ',
    checklist: ['Dados coletados na escola', 'Preenchido', 'Carimbado'],
    dicas: ['GRE: não precisa. Use um tracinho (-) no que não se aplicar.', 'Pavimentos: quantidade de andares. Salas para agrupamentos: total de salas de aula.', 'Adequado: estrutura para o nível de ensino. Adaptado: para crianças com deficiência.', 'Efetivo: concursados. Contratado: rede privada ou contratados da pública. Designado: temporários.', 'Atendimento pedagógico: psicopedagoga, foco nos alunos.'] },
  { nome: 'Registro de Atividades Desenvolvidas', aMao: true, carimbo: 'Com CNPJ (pode ficar sobre as linhas)',
    checklist: ['Datas iguais às da Ficha de Frequência', 'Atividades breves de cada dia', 'Assinatura do preceptor em cada data', 'Carimbado'],
    dicas: ['A data ocupa uma linha e a assinatura também; a descrição pode usar mais linhas.', 'Período: o semestre em que você está na faculdade.', 'Use os registros da Agenda para não esquecer nada.'] },
  { nome: 'Plano Diário (planos de aula)', aMao: false, carimbo: 'Não precisa',
    checklist: ['Plano da 1ª regência', 'Plano da 2ª regência', 'Plano da 3ª regência', 'Duas fotos por plano (Fonte: arquivo pessoal)'],
    dicas: ['Mínimo de 3 regências, mesmo que não tenha sido uma aula completa.', 'Modelo Joaquim Nabuco.', 'Foto do rosto dos alunos só com autorização da instituição.'] },
  { nome: 'Projeto de Intervenção', aMao: false, carimbo: 'Não precisa',
    checklist: ['Tema definido', 'Escrito', 'Aplicado na escola', 'Resultados anotados'],
    dicas: ['Pode usar o modelo da própria instituição como base.', 'Sugestões: palestra sobre higiene bucal, Dia da Árvore ou outra data comemorativa.'] },
  { nome: 'Relatório Final', aMao: false, carimbo: 'Não precisa',
    checklist: ['Seções escritas', 'Formatação conferida', 'Anexos na ordem', 'Impresso e encadernado', 'PDF enviado no portal', 'Atas assinadas na entrega'],
    dicas: ['Entrega em até 20 dias corridos depois do fim do estágio.', 'Sem relatório, reprovação automática (sem segunda chamada).'] },
];
export const modeloDoDocumento = (nome: string) => DOCUMENTOS_PADRAO.find((d) => d.nome === nome || nome.startsWith(d.nome.split(' (')[0]));

/** Ordem dos anexos no relatório impresso, como está no guia. */
export const ANEXOS = [
  'Ficha de frequência individual',
  'Avaliação realizada pela instituição',
  'TCE (devidamente assinado e carimbado)',
  'Termo de aceite do estagiário',
  'Formulário de caracterização da escola',
  'Registro das atividades desenvolvidas em campo de estágio',
  'Planos de aula',
  'Projeto de intervenção',
];

/** Montagem do relatório impresso, na ordem das folhas. */
export const MONTAGEM = [
  'Capa',
  'Folha de rosto',
  'Sumário',
  'Seções 1 a 6 (a introdução, se tiver, começa na página 04)',
  'Anexos, na ordem acima',
  'Papel A4 branco, impresso só na frente',
  'Encadernado em espiral',
  'Capa de plástico transparente na frente',
  'Contracapa preta ou azul no verso',
];

export interface SecaoRelatorio { id: string; titulo: string; orientacao: string; itens?: string[]; escrita: boolean }

/** Estrutura do relatório, pelo guia. As Seções 1 e 2 se ajustam ao estágio. */
export function secoesDoRelatorio(e: QualEstagio): SecaoRelatorio[] {
  const gestao = e === 'III';
  const dados = ['Nome da instituição e unidade', 'Curso', 'Meu nome completo', 'Turma', `Nome da disciplina (${ESTAGIOS[e].titulo})`, 'Nome do professor da disciplina'];
  return [
    { id: 'capa', titulo: 'Capa e Folha de Rosto', escrita: false, orientacao: 'A capa e a folha de rosto levam os mesmos dados; a folha de rosto tem também um texto curto dizendo do que trata o relatório.',
      itens: [...dados, 'Folha de rosto: texto descritivo sobre o relatório'] },
    { id: 'sumario', titulo: 'Sumário', escrita: false, orientacao: 'Conforme a ABNT. Se houver introdução, ela entra no sumário (e começa na página 04).',
      itens: ['Todas as seções listadas', 'Introdução (se tiver)', 'Anexos listados', 'Números de página conferidos'] },
    { id: 's1', titulo: 'Seção 1 – Análise do Estágio', escrita: true,
      orientacao: `Texto corrido: relatório em tópicos não é avaliado. Use o material da professora e as perguntas do Roteiro de Observação e Participação. Subitens do guia: 1.1 Caracterização da Instituição (em texto, a partir do formulário, não a ficha); 1.2 Rotina; 1.3 ${gestao ? 'Organização da gestão' : 'Atividades educativas do espaço'}; 1.4 Planejamento; 1.5 Interações no espaço; 1.6 Avaliação. O guia é do Estágio I: confirme os subitens do ${ESTAGIOS[e].nome} com a orientadora.` },
    { id: 's2', titulo: gestao ? 'Seção 2 – Relatório sobre a Gestão Escolar' : 'Seção 2 – Relatório sobre a Pedagogia em espaços não escolares', escrita: true,
      orientacao: gestao
        ? 'Cerca de uma lauda e meia sobre as bases legais da gestão escolar: como está instituída e em que pilares se fundamenta (LDB, arts. 14 e 15: gestão democrática e autonomia; PPP; conselhos). Todas as fontes referenciadas.'
        : 'Cerca de uma lauda e meia sobre as bases legais da atuação do pedagogo em espaços não escolares (as Diretrizes Curriculares do curso de Pedagogia e outros documentos pertinentes). Todas as fontes referenciadas.' },
    { id: 's3', titulo: 'Seção 3 – Relatório do Estágio de Regência', escrita: true,
      orientacao: '3.1 Características da sala (ou do espaço): aspectos gerais do professor e participação. 3.2 Sequência didática: as regências realizadas. 3.3 Planos de aula (modelo Joaquim Nabuco): um plano por intervenção, com 2 fotos cada (legenda: Fonte: arquivo pessoal). Pelo menos 3 planos, que vão também nos Anexos.' },
    { id: 's4', titulo: 'Seção 4 – Projeto de Intervenção', escrita: true,
      orientacao: 'Descreva o projeto desenvolvido, como ocorreu, as considerações e os resultados. O projeto vai também nos Anexos.' },
    { id: 's5', titulo: 'Seção 5 – Considerações Finais', escrita: true,
      orientacao: 'O fechamento do trabalho, sem dados novos: síntese das Seções 1, 2 e 3, afirmações baseadas no que foi observado, dificuldades, pontos positivos e o que o estágio representou para a sua formação.' },
    { id: 's6', titulo: 'Seção 6 – Referências', escrita: true,
      orientacao: 'Todas as referências usadas no relatório, nas normas da ABNT.' },
    { id: 'anexos', titulo: 'Anexos', escrita: false, orientacao: 'Nesta ordem, como está no guia:', itens: ANEXOS },
  ];
}

/** Formatação do guia. */
export const FORMATACAO = [
  'Papel A4 branco, somente frente',
  'Fonte Arial ou Times New Roman, tamanho 12',
  'Espaçamento 1,5 entre linhas',
  'Margens: esquerda e superior 3 cm; direita e inferior 2 cm',
  'Parágrafo com recuo de 1,25 cm na primeira linha e primeira letra maiúscula',
  'Páginas numeradas no canto inferior direito (a página 04 é a introdução)',
  'Nenhum título de seção sozinho no fim da página',
  'Nenhuma linha sozinha no início da página',
  'Referências nas normas da ABNT',
];

/** Dicas de escrita do guia. */
export const DICAS_ESCRITA = [
  'Parágrafos com no mínimo 5 a 7 linhas.',
  'A linha não pode terminar com uma única palavra isolada.',
  'Citação direta longa: autor, ano e página, mesmo que o autor já tenha sido citado antes.',
  'Texto corrido: relatório em tópicos não é avaliado.',
];

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
