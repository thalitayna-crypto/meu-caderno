import { createContext, useContext } from 'react';
import type { Humor } from '../../../visual/componentes/Droide';
import type { Evento } from '../modelo';

export interface Reacao { texto: string; humor: Humor; chave: number }
export interface AcoesSaude {
  /** Abre a folha de nova consulta ou exame, já com alguns campos. */
  agendar: (predefinido?: Partial<Evento>) => void;
  reagir: (r: Omit<Reacao, 'chave'>) => void;
  reacao: Reacao | null;
}
export const ContextoSaude = createContext<AcoesSaude | null>(null);
export function useAcoesSaude(): AcoesSaude {
  const c = useContext(ContextoSaude);
  if (!c) throw new Error('Fora da área Saúde');
  return c;
}
