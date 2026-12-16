import { createContext, useContext } from 'react';
import type { Humor } from '../../../visual/componentes/Droide';
import type { Foco, Sessao } from '../modelo';

export interface Reacao { texto: string; humor: Humor; chave: number; festa?: boolean }
export interface AcoesEstudos {
  registrar: (predefinido?: Partial<Sessao>) => void;
  escolherFoco: (periodo: Foco['periodo'], areaId?: string) => void;
  /** O robô comenta algo (depois de salvar, por exemplo). */
  reagir: (r: Omit<Reacao, 'chave'>) => void;
  reacao: Reacao | null;
}
export const ContextoEstudos = createContext<AcoesEstudos | null>(null);
export function useAcoesEstudos(): AcoesEstudos {
  const c = useContext(ContextoEstudos);
  if (!c) throw new Error('Fora da área Estudos');
  return c;
}
