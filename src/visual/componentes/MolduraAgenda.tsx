import type { ReactNode } from 'react';

/** Moldura dupla morango, levemente inclinada, para a agenda do dia. */
export function MolduraAgenda({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="moldura">
      <div className="moldura-dentro">
        <h2 className="titulo titulo-secao">{titulo}</h2>
        {children}
      </div>
    </section>
  );
}
