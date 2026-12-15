import { type ReactNode, useEffect, useId, useRef } from 'react';

/**
 * Folha em camada (diálogo): sobe de baixo no celular e fica centralizada no computador.
 * Esc fecha e o Tab não sai de dentro dela. O primeiro campo com `autoFocus` recebe o foco.
 */
export function Folha({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: ReactNode }) {
  const idTitulo = useId();
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
      } else if (e.key === 'Tab' && caixa.current) {
        const focaveis = [...caixa.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
        const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus(); }
      }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onFechar]);

  return (
    <div className="folha-fundo">
      <div ref={caixa} role="dialog" aria-modal="true" aria-labelledby={idTitulo} className="folha-lancamento">
        <h2 id={idTitulo} className="titulo titulo-secao">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}
