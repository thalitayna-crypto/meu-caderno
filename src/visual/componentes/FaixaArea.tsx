import type { CSSProperties, ReactNode } from 'react';
import { areaPorId, type AreaId } from '../areas';
import { IconeArea } from './IconeArea';

/**
 * Cabeçalho das áreas: cartão no tom da área com moldura dupla (borda cheia por fora, tracejada por dentro),
 * ícone num círculo da cor da área, título em serifa e, à direita, o que for próprio da área (selo, logo).
 */
export function FaixaArea({ area, titulo, sub, className, children }: {
  area: AreaId; titulo: string; sub?: ReactNode; className?: string; children?: ReactNode;
}) {
  const { cor, tom } = areaPorId(area);
  const estilo = { '--fa-cor': cor, '--fa-tom': tom } as CSSProperties;
  return (
    <header className={`faixa-area${className ? ` ${className}` : ''}`} style={estilo}>
      <div className="faixa-area-dentro">
        <span className="faixa-area-icone"><IconeArea id={area} tamanho={26} /></span>
        <div className="faixa-area-texto">
          <h1 className="titulo titulo-pagina titulo-solto">{titulo}</h1>
          {sub && <p className="faixa-area-sub">{sub}</p>}
        </div>
        {children && <div className="faixa-area-extra">{children}</div>}
      </div>
    </header>
  );
}
