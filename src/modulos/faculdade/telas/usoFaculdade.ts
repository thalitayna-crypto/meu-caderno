import { useApp, useConsulta } from '../../../estado';
import type { Avaliacao, Disciplina, Horario } from '../modelo';
import { DIAS_DA_SEMANA } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

export interface DadosFaculdade {
  disciplinas: Disciplina[];
  avaliacoes: Avaliacao[];
}

/** Disciplinas (por nome) e avaliações, atualizadas sozinhas. */
export function useDadosFaculdade(): DadosFaculdade | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const { disciplinas, avaliacoes } = repositoriosFaculdade(db);
    const [d, a] = await Promise.all([disciplinas.listar(), avaliacoes.listar()]);
    return { disciplinas: d.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')), avaliacoes: a };
  }, [db]);
}

/** "Seg 08:00–09:40" */
export function textoDoHorario(h: Horario): string {
  return `${DIAS_DA_SEMANA[h.diaSemana].slice(0, 3)} ${h.inicio}–${h.fim}`;
}

/** Horários em ordem de dia da semana (segunda primeiro) e hora. */
export function horariosOrdenados(horarios: Horario[]): Horario[] {
  const ordem = (d: number) => (d + 6) % 7;
  return [...horarios].sort((a, b) => ordem(a.diaSemana) - ordem(b.diaSemana) || a.inicio.localeCompare(b.inicio));
}
