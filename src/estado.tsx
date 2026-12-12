import { liveQuery } from 'dexie';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Banco } from './nucleo/banco/banco';
import { lerPreferencias } from './nucleo/banco/preferencias';
import type { Preferencias } from './nucleo/banco/tipos';
import type { EstadoSync, Motor } from './nucleo/sincronizacao/motor';

interface ContextoApp {
  db: Banco;
  /** null quando a sincronização não está configurada (sem chave do Dropbox). */
  motor: Motor | null;
}

const Contexto = createContext<ContextoApp | null>(null);

export function ProvedorApp({ db, motor, children }: ContextoApp & { children: ReactNode }) {
  useEffect(() => motor?.iniciarGatilhos(), [motor]);
  return <Contexto.Provider value={{ db, motor }}>{children}</Contexto.Provider>;
}

export function useApp(): ContextoApp {
  const c = useContext(Contexto);
  if (!c) throw new Error('useApp fora do ProvedorApp');
  return c;
}

/** Resultado de uma consulta ao banco que se atualiza sozinho quando os dados mudam. */
export function useConsulta<T>(consulta: () => Promise<T>, deps: unknown[]): T | undefined {
  const [valor, setValor] = useState<T>();
  useEffect(() => {
    const assinatura = liveQuery(consulta).subscribe({ next: setValor, error: (e) => console.error(e) });
    return () => assinatura.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return valor;
}

export function usePreferencias(): Preferencias | undefined {
  const { db } = useApp();
  return useConsulta(() => lerPreferencias(db), [db]);
}

export function useEstadoSync(): EstadoSync {
  const { motor } = useApp();
  const [estado, setEstado] = useState<EstadoSync>(motor?.estado() ?? { tipo: 'desconectado' });
  useEffect(() => {
    if (!motor) return;
    setEstado(motor.estado());
    return motor.assinar(setEstado);
  }, [motor]);
  return estado;
}
