import { useId, type ReactNode } from 'react';

/** Moldura dupla morango, levemente inclinada, para a agenda do dia. */
export function MolduraAgenda({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="moldura" aria-labelledby={id}>
      <div className="moldura-dentro">
        <h2 id={id} className="titulo titulo-secao">{titulo}</h2>
        {children}
      </div>
    </section>
  );
}
