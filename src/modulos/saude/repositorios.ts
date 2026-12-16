import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { DiaISO } from '../../nucleo/datas';
import { CHECKLIST_PADRAO, type DadosSaude, type Evento, ID_PLANO, type ItemSaude, type Plano, PLANO_PADRAO, type Rotina } from './modelo';

export interface RepositorioSaude extends Omit<Repositorio<ItemSaude>, 'criar' | 'atualizar'> {
  criar(dados: DadosSaude, id?: string): Promise<ItemSaude>;
  atualizar(id: string, mudancas: Partial<DadosSaude>): Promise<ItemSaude>;
}

export function repositorioSaude(db: Banco): RepositorioSaude {
  return criarRepositorio<ItemSaude>(db, 'saude') as unknown as RepositorioSaude;
}

export async function salvarPlano(db: Banco, m: Partial<Omit<Plano, keyof import('../../nucleo/banco/tipos').RegistroBase | 'tipo'>>): Promise<void> {
  const repo = repositorioSaude(db);
  if (await repo.obter(ID_PLANO)) await repo.atualizar(ID_PLANO, m as Partial<DadosSaude>);
  else await repo.criar({ tipo: 'plano', nome: PLANO_PADRAO, checklistPadrao: CHECKLIST_PADRAO, ...m }, ID_PLANO);
}

/**
 * Fecha uma consulta ou exame: guarda notas, checklist e estrelas e, se cumpre uma rotina,
 * atualiza a última vez da rotina (quando a data é mais nova).
 */
export async function finalizarEvento(db: Banco, evento: Evento, m: Pick<Evento, 'checklist'> & Partial<Pick<Evento, 'notas' | 'avaliacao'>>): Promise<void> {
  const repo = repositorioSaude(db);
  await repo.atualizar(evento.id, { ...m, status: 'realizado' } as Partial<DadosSaude>);
  if (evento.rotinaId) await marcarRotina(db, evento.rotinaId, evento.dia);
}

export async function marcarRotina(db: Banco, rotinaId: string, dia: DiaISO): Promise<void> {
  const repo = repositorioSaude(db);
  const r = (await repo.obter(rotinaId)) as Rotina | undefined;
  if (r && (!r.ultima || dia > r.ultima)) await repo.atualizar(r.id, { ultima: dia } as Partial<DadosSaude>);
}
