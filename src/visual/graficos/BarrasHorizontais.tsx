import { EstadoVazio } from '../componentes/EstadoVazio';
import { formatarReais } from '../../nucleo/dinheiro';
import { cortar } from './escala';

export interface ItemBarra { rotulo: string; valor: number; cor: string }
export interface BarrasHorizontaisProps { titulo: string; itens: ItemBarra[] }

const LARGURA = 360;
const COL_ROTULO = 104;
const COL_VALOR = 84;
const LINHA = 30;
const BARRA = 14;
const AREA_BARRA = LARGURA - COL_ROTULO - COL_VALOR;

/** Ranking de valores: uma barra por item, com o valor escrito ao lado. */
export function BarrasHorizontais({ titulo, itens }: BarrasHorizontaisProps) {
  const maximo = Math.max(0, ...itens.map((i) => i.valor));
  if (maximo <= 0) {
    return (
      <figure className="grafico">
        <figcaption>{titulo}</figcaption>
        <EstadoVazio titulo="Ainda sem dados" texto="Os lançamentos do período aparecem aqui." />
      </figure>
    );
  }
  const altura = itens.length * LINHA;
  const resumo = itens.map((i) => `${i.rotulo} ${formatarReais(i.valor)}`).join('; ');
  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${LARGURA} ${altura}`} role="img" aria-label={`${titulo}: ${resumo}`}>
        {itens.map((item, i) => {
          const y = i * LINHA;
          const largura = (Math.max(0, item.valor) / maximo) * AREA_BARRA;
          const texto = `${item.rotulo}: ${formatarReais(item.valor)}`;
          return (
            <g key={`${item.rotulo}-${i}`}>
              <title>{texto}</title>
              <text x={0} y={y + LINHA / 2 + 4} className="grafico-texto-forte">{cortar(item.rotulo, 15)}</text>
              <rect data-barra="" x={COL_ROTULO} y={y + (LINHA - BARRA) / 2} width={largura} height={BARRA} rx={4} fill={item.cor} />
              <text x={COL_ROTULO + largura + 6} y={y + LINHA / 2 + 4} className="grafico-texto">{formatarReais(item.valor)}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
