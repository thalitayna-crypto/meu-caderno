import { createContext, useContext } from 'react';
import type { Humor } from '../../../visual/componentes/Droide';
import type { DiaISO } from '../../../nucleo/datas';

export interface Reacao { texto: string; humor: Humor; chave: number }
export interface AcoesEstagio {
  /** Abre a folha do dia (registrar entrada, saída e atividades). */
  abrirDia: (dia: DiaISO) => void;
  reagir: (r: Omit<Reacao, 'chave'>) => void;
  reacao: Reacao | null;
}
export const ContextoEstagio = createContext<AcoesEstagio | null>(null);
export function useAcoesEstagio(): AcoesEstagio {
  const c = useContext(ContextoEstagio);
  if (!c) throw new Error('Fora da área Estágio');
  return c;
}
