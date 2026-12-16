import { useApp, useConsulta } from '../../../estado';
import type { Avaliacao, Disciplina, Horario, Ideia, Semestre } from '../modelo';
import { DIAS_DA_SEMANA } from '../regras';
import { lerSemestre, repositoriosFaculdade } from '../repositorios';

export interface DadosFaculdade {
  disciplinas: Disciplina[];
  avaliacoes: Avaliacao[];
  semestre?: Semestre;
  ideias: Ideia[];
}

/** Disciplinas (por nome), avaliações, semestre e ideias, atualizados sozinhos. */
export function useDadosFaculdade(): DadosFaculdade | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const { disciplinas, avaliacoes, ideias } = repositoriosFaculdade(db);
    const [d, a, s, i] = await Promise.all([disciplinas.listar(), avaliacoes.listar(), lerSemestre(db), ideias.listar()]);
    return {
      disciplinas: d.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')),
      avaliacoes: a,
      semestre: s,
      ideias: i.sort((x, y) => y.criadoEm.localeCompare(x.criadoEm)),
    };
  }, [db]);
}

/** Disciplinas em curso e um mapa id → disciplina (inclui as concluídas, para nomes). */
export function separar(dados: DadosFaculdade) {
  return {
    ativas: dados.disciplinas.filter((d) => !d.arquivada),
    concluidas: dados.disciplinas.filter((d) => d.arquivada),
    porId: new Map(dados.disciplinas.map((d) => [d.id, d])),
  };
}

/** Hora de São Paulo agora, "HH:MM". */
export function horaAgora(agora = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);
}

/** Número com vírgula e até duas casas: 7.25 → "7,25". */
export const decimal = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** "Seg 08:00–09:40" */
export function textoDoHorario(h: Horario): string {
  return `${DIAS_DA_SEMANA[h.diaSemana].slice(0, 3)} ${h.inicio}–${h.fim}`;
}

/** Horários em ordem de dia da semana (segunda primeiro) e hora. */
export function horariosOrdenados(horarios: Horario[]): Horario[] {
  const ordem = (d: number) => (d + 6) % 7;
  return [...horarios].sort((a, b) => ordem(a.diaSemana) - ordem(b.diaSemana) || a.inicio.localeCompare(b.inicio));
}
