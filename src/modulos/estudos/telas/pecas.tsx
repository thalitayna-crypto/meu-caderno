import type { ReactNode } from 'react';
import { formatarMinutos } from '../regras';
import type { Area } from '../modelo';

/** Anel de progresso (SVG) com o número no meio. */
export function Anel({ pct, tamanho = 112, cor = '#2BA39A', rotulo, children }: { pct: number; tamanho?: number; cor?: string; rotulo: string; children?: ReactNode }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="est-anel" style={{ width: tamanho, height: tamanho }} role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#E3EEEC" strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={cor} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} transform="rotate(-90 50 50)" className="est-anel-arco" />
      </svg>
      <div className="est-anel-meio">{children}</div>
    </div>
  );
}

export function Barra({ pct, rotulo, cor }: { pct: number; rotulo: string; cor?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <span className="est-barra" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
      <span style={{ width: `${p}%`, ...(cor ? { background: cor } : {}) }} />
    </span>
  );
}

export function ChipArea({ area }: { area?: Area }) {
  if (!area) return null;
  return <span className="est-chip-area" style={{ ['--cor' as string]: area.cor }}>{area.nome}</span>;
}

export function Etiqueta({ children, tom = 'cinza' }: { children: ReactNode; tom?: 'cinza' | 'verde' | 'azul' | 'laranja' | 'amarelo' }) {
  return <span className={`est-etiqueta est-tom-${tom}`}>{children}</span>;
}

export function Tempo({ min }: { min: number }) {
  return <span className="est-tempo">{formatarMinutos(min)}</span>;
}

export function Check({ feito, rotulo, onClick, travado }: { feito: boolean; rotulo: string; onClick: () => void; travado?: boolean }) {
  return (
    <button type="button" className={`est-check${travado ? ' est-check-travado' : ''}`} aria-pressed={feito} aria-label={travado ? `${rotulo} (bloqueado: conclua os anteriores)` : rotulo}
      aria-disabled={travado || undefined} onClick={travado ? undefined : onClick}>
      {travado
        ? <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><rect x="5" y="9" width="10" height="8" rx="2" fill="currentColor" /><path d="M7 9V7a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
        : <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </button>
  );
}

export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="est-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="est-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}

/** Ícone por formato de recurso. */
export function IconeFormato({ formato }: { formato: string }) {
  const caminhos: Record<string, ReactNode> = {
    video: <path d="M8 6.5v11l9-5.5z" fill="currentColor" />,
    playlist: <><path d="M4 7h11M4 12h11M4 17h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M16 14v6l4-3z" fill="currentColor" /></>,
    leitura: <><path d="M6 4h9l4 4v12H6z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M9 12h7M9 16h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
    livro: <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5zM5 20.5V5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
    autor: <><circle cx="12" cy="8.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5 20a7 7 0 0 1 14 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
    podcast: <><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
    drive: <path d="M8.5 4h7l6 10.5-3.5 6h-12L2.5 14.5zM8.5 4l6 10.5H2.5M15.5 4l-6 10.5 3.5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />,
    outro: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
  };
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{caminhos[formato] ?? caminhos.outro}</svg>;
}
