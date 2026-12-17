import type { ReactNode } from 'react';
import { STATUS, type StatusDocumento } from '../modelo';

export function Status({ status }: { status: StatusDocumento }) {
  return <span className={`etg-status etg-tom-${STATUS[status].tom}`}><i aria-hidden="true" />{STATUS[status].curto}</span>;
}

/** Anel de progresso (documentos concluídos, seções prontas). */
export function Anel({ valor, total, rotulo, tamanho = 64 }: { valor: number; total: number; rotulo: string; tamanho?: number }) {
  const p = total ? Math.min(1, valor / total) : 0;
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <span className="etg-anel" role="img" aria-label={rotulo} style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="etg-anel-fundo" />
        <circle cx="32" cy="32" r={r} className="etg-anel-cheio" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 32 32)" />
      </svg>
      <b aria-hidden="true">{valor}/{total}</b>
    </span>
  );
}

export function Barra({ valor, total, rotulo }: { valor: number; total: number; rotulo: string }) {
  const p = total ? Math.min(100, (valor / total) * 100) : 0;
  return (
    <span className="etg-barra" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(valor * 100) / 100}>
      <span style={{ width: `${p}%` }} />
    </span>
  );
}

export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="etg-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="etg-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}

export function Secao({ titulo, acao, children, id }: { titulo: string; acao?: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="etg-secao">
      <div className="etg-secao-topo">
        <h2 id={id} className="titulo titulo-secao">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

/** Ícone de prancheta (a marca do robô no estágio). */
export function Prancheta({ tamanho = 18 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2.5" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <rect x="9" y="2.5" width="6" height="3.5" rx="1.2" fill="currentColor" />
      <path d="M8.5 11.5l2 2 4-4M8.5 17h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
