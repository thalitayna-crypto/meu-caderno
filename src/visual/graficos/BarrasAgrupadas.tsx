import { EstadoVazio } from '../componentes/EstadoVazio';
import { formatarReais } from '../../nucleo/dinheiro';
import { reaisCurto, tetoRedondo } from './escala';

export interface ValorSerie { serie: string; valor: number; cor: string }
export interface GrupoBarras { rotulo: string; valores: ValorSerie[] }
export interface BarrasAgrupadasProps { titulo: string; grupos: GrupoBarras[] }

const L = 360;
const A = 190;
const ESQ = 52;
const TOPO = 10;
const BASE = A - 24;
const AREA_H = BASE - TOPO;

/** Séries lado a lado em cada grupo (ex.: receitas e despesas por mês). */
export function BarrasAgrupadas({ titulo, grupos }: BarrasAgrupadasProps) {
  const maximo = Math.max(0, ...grupos.flatMap((g) => g.valores.map((v) => v.valor)));
  if (maximo <= 0) {
    return (
      <figure className="grafico">
        <figcaption>{titulo}</figcaption>
        <EstadoVazio titulo="Ainda sem dados" texto="Os lançamentos do período aparecem aqui." />
      </figure>
    );
  }
  const teto = tetoRedondo(maximo);
  const faixa = (L - ESQ) / grupos.length;
  const series = new Map<string, string>();
  for (const g of grupos) for (const v of g.valores) if (!series.has(v.serie)) series.set(v.serie, v.cor);
  const resumo = grupos.map((g) => `${g.rotulo}: ${g.valores.map((v) => `${v.serie} ${formatarReais(v.valor)}`).join(', ')}`).join('; ');
  const y = (valor: number) => BASE - (valor / teto) * AREA_H;

  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}. ${resumo}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            {f > 0 && <line className="grafico-grade" x1={ESQ} x2={L} y1={y(teto * f)} y2={y(teto * f)} />}
            <text className="grafico-texto grafico-fim" x={ESQ - 6} y={y(teto * f) + 3.5}>{reaisCurto(teto * f)}</text>
          </g>
        ))}
        <line className="grafico-base" x1={ESQ} x2={L} y1={BASE} y2={BASE} />
        {grupos.map((g, gi) => {
          const n = g.valores.length;
          const larguraBarra = Math.min(22, (faixa * 0.7) / Math.max(n, 1) - 2);
          const total = n * larguraBarra + (n - 1) * 2;
          const x0 = ESQ + gi * faixa + (faixa - total) / 2;
          return (
            <g key={`${g.rotulo}-${gi}`}>
              {g.valores.map((v, vi) => {
                const h = (Math.max(0, v.valor) / teto) * AREA_H;
                return (
                  <rect key={v.serie} data-barra="" x={x0 + vi * (larguraBarra + 2)} y={BASE - h} width={larguraBarra} height={h} rx={4} fill={v.cor}>
                    <title>{`${g.rotulo}, ${v.serie}: ${formatarReais(v.valor)}`}</title>
                  </rect>
                );
              })}
              <text className="grafico-texto grafico-meio" x={ESQ + gi * faixa + faixa / 2} y={A - 6}>{g.rotulo}</text>
            </g>
          );
        })}
      </svg>
      {series.size > 1 && (
        <ul className="grafico-legenda">
          {[...series].map(([nome, cor]) => (
            <li key={nome}><i style={{ background: cor }} aria-hidden="true" /><span>{nome}</span></li>
          ))}
        </ul>
      )}
    </figure>
  );
}
