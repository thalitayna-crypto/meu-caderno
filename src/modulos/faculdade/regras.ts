import { type DiaISO, diasEntre, somarDias } from '../../nucleo/datas';
import { type Avaliacao, CORES_DISCIPLINA, type DadosAvaliacao, type DadosDisciplina, type Disciplina, type Horario, type Prioridade, type StatusTarefa } from './modelo';

/** Período letivo (o semestre ou o da disciplina). */
export interface Periodo { inicio: DiaISO; fim: DiaISO }

const diaDaSemana = (dia: DiaISO) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** Cada aula da disciplina entre `de` e `ate` (inclusive), dentro do período dela (ou do semestre), por dia e horário. */
export function aulasNoIntervalo(d: Disciplina, de: DiaISO, ate: DiaISO, semestre?: Periodo): { dia: DiaISO; horario: Horario }[] {
  if (d.arquivada || !d.horarios.length) return [];
  const comeco = d.inicio ?? semestre?.inicio;
  const termino = d.fim ?? semestre?.fim;
  const inicio = comeco && comeco > de ? comeco : de;
  const fim = termino && termino < ate ? termino : ate;
  const aulas: { dia: DiaISO; horario: Horario }[] = [];
  for (let i = 0, n = diasEntre(inicio, fim); i <= n; i++) {
    const dia = somarDias(inicio, i);
    const semana = diaDaSemana(dia);
    for (const h of d.horarios) if (h.diaSemana === semana) aulas.push({ dia, horario: h });
  }
  return aulas.sort((a, b) => (a.dia === b.dia ? a.horario.inicio.localeCompare(b.horario.inicio) : a.dia < b.dia ? -1 : 1));
}

/**
 * Média ponderada pelos pesos, só das avaliações com nota, em escala de 0 a 10 (arredondada a duas casas).
 * Pontos extras (questionários das híbridas) somam direto, até 10; sozinhos não formam média.
 */
export function mediaAtual(avaliacoes: Avaliacao[]): number | null {
  let soma = 0;
  let pesos = 0;
  let extras = 0;
  for (const a of avaliacoes) {
    if (a.nota === undefined) continue;
    if (a.extra) { extras += a.nota; continue; }
    if (a.peso <= 0) continue;
    soma += (a.nota / a.notaMaxima) * 10 * a.peso;
    pesos += a.peso;
  }
  return pesos ? Math.round(Math.min(10, soma / pesos + extras) * 100) / 100 : null;
}

/**
 * Nota (de 0 a 10) que precisa tirar em cada avaliação sem nota para fechar a média mínima.
 * Null quando não falta nenhuma avaliação com peso. Pode dar ≤ 0 (já garantiu) ou > 10 (não alcança mais).
 */
export function notaNecessaria(avaliacoes: Avaliacao[], minima: number): number | null {
  let soma = 0;
  let feito = 0;
  let falta = 0;
  let extras = 0;
  for (const a of avaliacoes) {
    if (a.extra) { extras += a.nota ?? 0; continue; }
    if (a.peso <= 0) continue;
    if (a.nota === undefined) falta += a.peso;
    else { soma += (a.nota / a.notaMaxima) * 10 * a.peso; feito += a.peso; }
  }
  if (!falta) return null;
  return Math.round((((minima - extras) * (feito + falta) - soma) / falta) * 100) / 100;
}

export type SituacaoDaMedia = 'sem-notas' | 'na-media' | 'abaixo';

export function situacaoDaMedia(media: number | null, minima: number): SituacaoDaMedia {
  if (media === null) return 'sem-notas';
  return media >= minima ? 'na-media' : 'abaixo';
}

/** Quantas faltas ainda pode ter (negativo: passou do limite). Sem limite: null. */
export function faltasRestantes(d: Pick<Disciplina, 'faltas' | 'limiteFaltas'>): number | null {
  return d.limiteFaltas === undefined ? null : d.limiteFaltas - d.faltas;
}

/** O que ainda falta fazer: sem nota e não entregue, por data e hora. Atrasadas = antes de hoje. */
export function proximasEntregas(avaliacoes: Avaliacao[], hoje: DiaISO): (Avaliacao & { atrasada: boolean })[] {
  return avaliacoes
    .filter(pendente)
    .map((a) => ({ ...a, atrasada: a.data < hoje }))
    .sort((a, b) => (a.data === b.data ? (a.hora ?? '').localeCompare(b.hora ?? '') : a.data < b.data ? -1 : 1));
}

/** Nota digitada: vírgula ou ponto. Vazio → undefined (sem nota). Fora de 0…máxima ou inválida → null. */
export function lerNota(texto: string, maxima: number): number | undefined | null {
  const t = texto.trim().replace(',', '.');
  if (!t) return undefined;
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= maxima ? n : null;
}

/** Média com uma casa e vírgula: 7,25 → "7,3"; 7 → "7,0". */
export function formatarNota(n: number): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function validarDisciplina(d: Pick<DadosDisciplina, 'nome' | 'horarios' | 'mediaMinima' | 'inicio' | 'fim'>): string | null {
  if (!d.nome.trim()) return 'Dê um nome à disciplina.';
  if (d.horarios.some((h) => !h.inicio || !h.fim)) return 'Em cada horário, escolha o início e o fim.';
  if (d.horarios.some((h) => h.fim <= h.inicio)) return 'Em cada horário, o fim precisa ser depois do início.';
  if (d.inicio && d.fim && d.fim <= d.inicio) return 'O semestre precisa terminar depois de começar.';
  if (!(d.mediaMinima >= 0 && d.mediaMinima <= 10)) return 'A média para passar vai de 0 a 10.';
  return null;
}

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/** Status de uma tarefa; registros antigos só têm `entregue`. */
export function statusDe(a: Pick<Avaliacao, 'status' | 'entregue'>): StatusTarefa {
  return a.status ?? (a.entregue ? 'entregue' : 'nao-iniciado');
}

/** Ainda por fazer: sem nota e não entregue. */
export const pendente = (a: Avaliacao) => a.nota === undefined && statusDe(a) !== 'entregue';

/** Quanto do semestre passou (0 a 1) e quantos dias faltam até o fim. */
export function progressoDoSemestre(s: Periodo, hoje: DiaISO): { fracao: number; diasRestantes: number; totalDias: number } {
  const totalDias = Math.max(1, diasEntre(s.inicio, s.fim));
  if (hoje <= s.inicio) return { fracao: 0, diasRestantes: totalDias, totalDias };
  if (hoje >= s.fim) return { fracao: 1, diasRestantes: 0, totalDias };
  return { fracao: diasEntre(s.inicio, hoje) / totalDias, diasRestantes: diasEntre(hoje, s.fim), totalDias };
}

/**
 * Carga horária do semestre (soma das disciplinas não concluídas) e quanto já foi cumprido:
 * pela fração de aulas já dadas; sem horários (online), pela fração do período que passou.
 */
export function cargaHoraria(disciplinas: Disciplina[], semestre: Periodo | undefined, hoje: DiaISO): { total: number; cumprida: number } {
  let total = 0;
  let cumprida = 0;
  for (const d of disciplinas) {
    if (d.arquivada || !d.cargaHoraria) continue;
    total += d.cargaHoraria;
    const inicio = d.inicio ?? semestre?.inicio;
    const fim = d.fim ?? semestre?.fim;
    if (!inicio || !fim) continue;
    let fracao: number;
    if (d.horarios.length) {
      const aulas = aulasNoIntervalo(d, inicio, fim);
      fracao = aulas.length ? aulas.filter((a) => a.dia < hoje).length / aulas.length : 0;
    } else {
      fracao = progressoDoSemestre({ inicio, fim }, hoje).fracao;
    }
    cumprida += d.cargaHoraria * fracao;
  }
  return { total, cumprida: Math.round(cumprida * 10) / 10 };
}

/** "Hoje", "Amanhã", "Faltam 3 dias", "Atrasada há 2 dias". */
export function lembrete(data: DiaISO, hoje: DiaISO): string {
  const n = diasEntre(hoje, data);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  if (n > 1) return `Faltam ${n} dias`;
  return `Atrasada há ${-n} ${n === -1 ? 'dia' : 'dias'}`;
}

export type FiltroDePrazo = 'todas' | 'hoje' | 'semana' | 'atrasadas' | 'entregues';

/** Tarefas por prazo (pendentes, exceto "entregues"), disciplina e prioridade, em ordem de data. */
export function filtrarTarefas(
  lista: Avaliacao[],
  f: { prazo: FiltroDePrazo; disciplinaId?: string; prioridade?: Prioridade },
  hoje: DiaISO,
): Avaliacao[] {
  const fimDaSemana = somarDias(hoje, 6);
  return lista
    .filter((a) => (f.prazo === 'entregues' ? !pendente(a) : pendente(a)))
    .filter((a) => f.prazo !== 'hoje' || a.data === hoje)
    .filter((a) => f.prazo !== 'semana' || a.data <= fimDaSemana)
    .filter((a) => f.prazo !== 'atrasadas' || a.data < hoje)
    .filter((a) => !f.disciplinaId || a.disciplinaId === f.disciplinaId)
    .filter((a) => !f.prioridade || (a.prioridade ?? 'media') === f.prioridade)
    .sort((a, b) => (a.data === b.data ? (a.hora ?? '').localeCompare(b.hora ?? '') : a.data < b.data ? -1 : 1));
}

/** Perto do limite de faltas: restam 20% do limite ou 2 faltas (o que for maior), ou já passou. */
export function perigoDeFaltas(d: Pick<Disciplina, 'faltas' | 'limiteFaltas'>): boolean {
  const restantes = faltasRestantes(d);
  if (restantes === null || d.limiteFaltas === undefined) return false;
  return restantes <= Math.max(2, Math.round(d.limiteFaltas * 0.2));
}

export type SituacaoDaDisciplina = 'em-dia' | 'atencao' | 'atrasada' | 'concluida';

/** Atrasada: entrega vencida ou passou do limite de faltas. Atenção: abaixo da média, faltas no limite ou média fora de alcance. */
export function situacaoDaDisciplina(d: Disciplina, avaliacoes: Avaliacao[], hoje: DiaISO): SituacaoDaDisciplina {
  if (d.arquivada) return 'concluida';
  const restantes = faltasRestantes(d);
  if ((restantes !== null && restantes < 0) || avaliacoes.some((a) => a.tipo !== 'prova' && pendente(a) && a.data < hoje)) return 'atrasada';
  const media = mediaAtual(avaliacoes);
  const precisa = notaNecessaria(avaliacoes, d.mediaMinima);
  if ((media !== null && media < d.mediaMinima) || perigoDeFaltas(d) || (precisa !== null && precisa > 10)) return 'atencao';
  return 'em-dia';
}

export interface AulaMarcada { disciplina: Disciplina; dia: DiaISO; horario: Horario }

/** Chave de uma aula para marcar presença ou falta. */
export const chaveDaAula = (dia: DiaISO, inicio: string) => `${dia} ${inicio}`;

/** Aulas de um dia, de todas as disciplinas não concluídas, por hora. */
export function aulasDoDia(disciplinas: Disciplina[], dia: DiaISO, semestre?: Periodo): AulaMarcada[] {
  return disciplinas
    .flatMap((d) => aulasNoIntervalo(d, dia, dia, semestre).map((a) => ({ disciplina: d, ...a })))
    .sort((a, b) => a.horario.inicio.localeCompare(b.horario.inicio));
}

/** A próxima aula que ainda não começou, procurando até duas semanas à frente. */
export function proximaAula(disciplinas: Disciplina[], hoje: DiaISO, agora: string, semestre?: Periodo): AulaMarcada | null {
  for (let i = 0; i <= 14; i++) {
    const dia = somarDias(hoje, i);
    const aula = aulasDoDia(disciplinas, dia, semestre).find((a) => i > 0 || a.horario.inicio > agora);
    if (aula) return aula;
  }
  return null;
}

export interface SlotDoAva { titulo: string; avaliacao?: Avaliacao; predefinido: Partial<DadosAvaliacao> }

/** Questionários do AVA esperados pela modalidade, com o que já foi cadastrado. Presencial: nenhum. */
export function slotsDoAva(d: Disciplina, avaliacoes: Avaliacao[]): SlotDoAva[] {
  const modelos: Partial<DadosAvaliacao>[] = [];
  if (d.modalidade === 'hibrida') {
    for (let i = 1; i <= 2; i++) modelos.push({ tipo: 'questionario', titulo: `Questionário ${i}`, notaMaxima: 1, peso: 1, extra: true, hora: '23:59' });
  } else if (d.modalidade === 'online') {
    for (let i = 1; i <= 4; i++) modelos.push({ tipo: 'questionario', titulo: `Questionário ${i}`, notaMaxima: 10, peso: 1, extra: false, hora: '23:59' });
    modelos.push({ tipo: 'prova', titulo: 'AV2', notaMaxima: 10, peso: 1, extra: false });
  }
  const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');
  return modelos.map((m) => ({
    titulo: m.titulo!,
    avaliacao: avaliacoes.find((a) => a.disciplinaId === d.id && igual(a.titulo, m.titulo!)),
    predefinido: m,
  }));
}

/** Primeira cor que nenhuma disciplina usa (ou a primeira, se todas estão em uso). */
export function proximaCorLivre(disciplinas: Pick<Disciplina, 'cor'>[]): string {
  const usadas = new Set(disciplinas.map((d) => d.cor));
  return (CORES_DISCIPLINA.find((c) => !usadas.has(c.id)) ?? CORES_DISCIPLINA[0]).id;
}

/** Valor da cor da disciplina; sem cor escolhida, a da área Faculdade. */
export function corDaDisciplina(d: Pick<Disciplina, 'cor'>): string {
  return CORES_DISCIPLINA.find((c) => c.id === d.cor)?.valor ?? CORES_DISCIPLINA[0].valor;
}

export function validarSemestre(s: { inicio: string; fim: string }): string | null {
  if (!s.inicio || !s.fim) return 'Escolha o começo e o fim do semestre.';
  if (s.fim <= s.inicio) return 'O semestre precisa terminar depois de começar.';
  return null;
}
