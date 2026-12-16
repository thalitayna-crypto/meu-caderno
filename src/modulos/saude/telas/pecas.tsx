import { useId } from 'react';

/** Estrelas só para mostrar (média com meia estrela). */
export function Estrelas({ valor, tamanho = 16 }: { valor: number; tamanho?: number }) {
  return (
    <span className="sau-estrelas" role="img" aria-label={`${String(valor).replace('.', ',')} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const cheio = Math.max(0, Math.min(1, valor - i + 1));
        return (
          <svg key={i} viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true">
            <defs><linearGradient id={`g${i}-${Math.round(cheio * 10)}`}><stop offset={`${cheio * 100}%`} stopColor="#E7B416" /><stop offset={`${cheio * 100}%`} stopColor="#E9E2DC" /></linearGradient></defs>
            <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z" fill={`url(#g${i}-${Math.round(cheio * 10)})`} />
          </svg>
        );
      })}
    </span>
  );
}

/** Escolher de 1 a 5 estrelas (grupo de rádios, funciona no teclado). */
export function EscolherEstrelas({ valor, onMudar, rotulo = 'Avaliação' }: { valor?: number; onMudar: (n: number) => void; rotulo?: string }) {
  const nome = useId();
  const textos = ['Ruim', 'Fraca', 'Ok', 'Boa', 'Excelente'];
  return (
    <fieldset className="sau-escolher-estrelas">
      <legend>{rotulo}</legend>
      <div className="sau-estrelas-botoes">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={valor && n <= valor ? 'sau-estrela-on' : ''}>
            <input type="radio" name={nome} checked={valor === n} onChange={() => onMudar(n)} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} />
            <svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z" /></svg>
          </label>
        ))}
      </div>
      <p className="sau-estrelas-texto" aria-live="polite">{valor ? textos[valor - 1] : 'Toque nas estrelas'}</p>
    </fieldset>
  );
}

export function Etiqueta({ children, tom = 'cinza' }: { children: React.ReactNode; tom?: 'cinza' | 'teal' | 'azul' | 'laranja' | 'amarelo' | 'verde' }) {
  return <span className={`sau-etiqueta sau-tom-${tom}`}>{children}</span>;
}

export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="sau-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="sau-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}

/** Ícone por tipo de evento. */
export function IconeEvento({ categoria }: { categoria: string }) {
  return (
    <span className={`sau-icone-evento sau-cat-${categoria}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20">
        {categoria === 'exame'
          ? <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          : categoria === 'retorno'
            ? <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v3a5 5 0 0 0 10 0v-2M20 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </span>
  );
}
