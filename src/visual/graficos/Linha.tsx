import { EstadoVazio } from '../componentes/EstadoVazio';
import { areaPorId } from '../areas';
import { formatarReais } from '../../nucleo/dinheiro';
import { reaisCurto } from './escala';

export interface PontoLinha { rotulo: string; valor: number }
export interface LinhaProps { titulo: string; pontos: PontoLinha[] }

const L = 360;
const A = 180;
const ESQ = 56;
const DIR = 10;
const TOPO = 12;
const BASE = A - 26;
const COR = areaPorId('financas').cor;

/** Evolução no tempo (ex.: saldo previsto). Aceita valores negativos. */
export function Linha({ titulo, pontos }: LinhaProps) {
  if (pontos.length === 0 || pontos.every((p) => p.valor === 0)) {
    return (
      <figure className="grafico">
        <figcaption>{titulo}</figcaption>
        <EstadoVazio titulo="Ainda sem dados" texto="Os lançamentos do período aparecem aqui." />
      </figure>
    );
  }
  const valores = pontos.map((p) => p.valor);
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const temNegativo = minimo < 0;
  // Sem negativos o eixo começa no menor valor (com folga); com negativos, inclui o zero.
  const baixo = temNegativo ? minimo : Math.max(0, minimo - (maximo - minimo || maximo) * 0.1);
  const alto = temNegativo ? Math.max(maximo, 0) : maximo > baixo ? maximo : baixo + 1;
  const y = (v: number) => BASE - ((v - baixo) / (alto - baixo)) * (BASE - TOPO);
  const x = (i: number) => (pontos.length === 1 ? (ESQ + L - DIR) / 2 : ESQ + (i / (pontos.length - 1)) * (L - DIR - ESQ));
  const caminho = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.valor).toFixed(1)}`).join(' ');
  const passo = Math.ceil(pontos.length / 6);
  const resumo = `de ${formatarReais(pontos[0].valor)} (${pontos[0].rotulo}) a ${formatarReais(pontos[pontos.length - 1].valor)} (${pontos[pontos.length - 1].rotulo}), mínimo ${formatarReais(minimo)}, máximo ${formatarReais(maximo)}`;

  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`${titulo}: ${resumo}`}>
        <line className="grafico-grade" x1={ESQ} x2={L - DIR} y1={TOPO} y2={TOPO} />
        <text className="grafico-texto grafico-fim" x={ESQ - 6} y={TOPO + 3.5}>{reaisCurto(alto)}</text>
        <line className="grafico-base" x1={ESQ} x2={L - DIR} y1={BASE} y2={BASE} />
        <text className="grafico-texto grafico-fim" x={ESQ - 6} y={BASE + 3.5}>{reaisCurto(baixo)}</text>
        {temNegativo && (
          <g>
            <line data-eixo-zero="" className="grafico-zero" x1={ESQ} x2={L - DIR} y1={y(0)} y2={y(0)} />
            <text className="grafico-texto grafico-fim" x={ESQ - 6} y={y(0) + 3.5}>R$ 0</text>
          </g>
        )}
        <path data-linha="" d={caminho} fill="none" stroke={COR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {pontos.map((p, i) => (
          <g key={`${p.rotulo}-${i}`}>
            <title>{`${p.rotulo}: ${formatarReais(p.valor)}`}</title>
            <circle cx={x(i)} cy={y(p.valor)} r={12} fill="transparent" />
            <circle data-ponto="" cx={x(i)} cy={y(p.valor)} r={4} fill={COR} stroke="var(--branco)" strokeWidth={2} />
            {(i % passo === 0 || i === pontos.length - 1) && (
              <text className="grafico-texto grafico-meio" x={x(i)} y={A - 8}>{p.rotulo}</text>
            )}
          </g>
        ))}
      </svg>
    </figure>
  );
}
