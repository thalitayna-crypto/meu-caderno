/**
 * Contrato do calendário. Cada módulo registra uma fonte que devolve seus compromissos e prazos
 * como ItemDeAgenda, derivados dos próprios registros (nunca copiados). O Calendário e a tela
 * Hoje só leem por aqui.
 */
import type { AreaId } from '../visual/areas';
import type { Banco } from './banco/banco';
import { type DiaISO, hojeISO } from './datas';

export interface ItemDeAgenda {
  /** Única entre todas as fontes, por exemplo "saude:consulta:<id>". */
  chave: string;
  modulo: AreaId;
  titulo: string;
  /** DiaISO quando diaInteiro; senão um momento ISO 8601. */
  inicio: string;
  fim?: string;
  diaInteiro: boolean;
  /** Registro de onde o item veio, para abrir a tela de edição certa. */
  origem: { tabela: string; id: string };
  /** Onde abrir o item (rota do app). Sem ela, o Calendário abre a área. */
  rota?: string;
}

export interface FonteDeAgenda {
  modulo: AreaId;
  itens(inicio: DiaISO, fim: DiaISO, db: Banco): Promise<ItemDeAgenda[]>;
}

const fontes = new Set<FonteDeAgenda>();

/** Registra uma fonte e devolve a função que a remove. */
export function registrarFonte(f: FonteDeAgenda): () => void {
  fontes.add(f);
  return () => fontes.delete(f);
}

/** Dia (em São Paulo) em que o item começa. */
export function diaDoItem(item: ItemDeAgenda): DiaISO {
  return item.inicio.length === 10 ? item.inicio : hojeISO(new Date(item.inicio));
}

/** Todos os itens de todas as fontes entre os dois dias (inclusive), ordenados por início. */
export async function itensNoIntervalo(inicio: DiaISO, fim: DiaISO, db: Banco): Promise<ItemDeAgenda[]> {
  const listas = await Promise.all([...fontes].map((f) => f.itens(inicio, fim, db)));
  const unicos = new Map<string, ItemDeAgenda>();
  for (const item of listas.flat()) if (!unicos.has(item.chave)) unicos.set(item.chave, item);
  const chaveDeOrdem = (i: ItemDeAgenda) => (i.diaInteiro || i.inicio.length === 10 ? `${diaDoItem(i)}T00:00:00.000Z` : new Date(i.inicio).toISOString());
  return [...unicos.values()].sort((a, b) => chaveDeOrdem(a).localeCompare(chaveDeOrdem(b)));
}

/** Para a faixa da semana: em cada dia, a área de cada item. */
export function contarPorDia(itens: ItemDeAgenda[]): Record<DiaISO, AreaId[]> {
  const porDia: Record<DiaISO, AreaId[]> = {};
  for (const item of itens) (porDia[diaDoItem(item)] ??= []).push(item.modulo);
  return porDia;
}
