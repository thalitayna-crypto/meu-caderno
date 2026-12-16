import type { ReactNode } from 'react';
import { formatarDiaCurto } from '../../../nucleo/datas';
import type { Demanda, LembretePais } from '../modelo';
import { lembreteDePrazo } from '../regras';

export function Etiqueta({ children, tom = 'neutro' }: { children: ReactNode; tom?: 'neutro' | 'verde' | 'amarelo' | 'vermelho' | 'azul' | 'lilas' }) {
  return <span className={`trab-etiqueta trab-etiqueta-${tom}`}>{children}</span>;
}

/** Botão redondo de concluir (demanda feita, lembrete comunicado, material separado). */
export function Check({ feito, rotulo, onClick }: { feito: boolean; rotulo: string; onClick: () => void }) {
  return (
    <button type="button" className="trab-check" aria-pressed={feito} aria-label={rotulo} onClick={onClick}>
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="trab-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="trab-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}

const tomDoPrazo = (t: string) => (t.startsWith('Atrasada') ? 'vermelho' : t === 'Hoje' || t === 'Amanhã' ? 'amarelo' : 'neutro');

export function ItemDemanda({ d, hoje, onAbrir, onAlternar }: { d: Demanda; hoje: string; onAbrir: () => void; onAlternar: () => void }) {
  const feito = d.status === 'feito';
  const prazo = d.dia && !feito ? lembreteDePrazo(d.dia, hoje) : null;
  return (
    <li className={`trab-item${feito ? ' trab-item-feito' : ''}`}>
      <Check feito={feito} rotulo={feito ? `Reabrir ${d.titulo}` : `Concluir ${d.titulo}`} onClick={onAlternar} />
      <button type="button" className="trab-item-corpo" onClick={onAbrir}>
        {d.dia && <span className="trab-item-quando">{formatarDiaCurto(d.dia)}</span>}
        <span className="trab-item-titulo">{d.titulo}</span>
        <span className="trab-etiquetas">
          {prazo && <Etiqueta tom={tomDoPrazo(prazo)}>{prazo}</Etiqueta>}
          {d.relatorio && <Etiqueta tom="azul">Relatório</Etiqueta>}
          {!feito && d.status === 'fazendo' && <Etiqueta tom="lilas">Fazendo</Etiqueta>}
          {!feito && d.prioridade === 'alta' && <Etiqueta tom="vermelho">Prioridade alta</Etiqueta>}
        </span>
      </button>
    </li>
  );
}

export function ItemLembrete({ l, hoje, onAbrir, onAlternar }: { l: LembretePais; hoje: string; onAbrir: () => void; onAlternar: () => void }) {
  const quando = l.comunicado ? null : lembreteDePrazo(l.dia, hoje);
  return (
    <li className={`trab-item${l.comunicado ? ' trab-item-feito' : ''}`}>
      <Check feito={l.comunicado} rotulo={l.comunicado ? `Desmarcar: ${l.texto}` : `Comunicado: ${l.texto}`} onClick={onAlternar} />
      <button type="button" className="trab-item-corpo" onClick={onAbrir}>
        <span className="trab-item-quando">{formatarDiaCurto(l.dia)}</span>
        <span className="trab-item-titulo">{l.texto}</span>
        <span className="trab-etiquetas">
          {quando && <Etiqueta tom={quando === 'Hoje' ? 'lilas' : tomDoPrazo(quando)}>{quando === 'Hoje' ? 'Avisar hoje' : quando.replace('Atrasada', 'Atrasado')}</Etiqueta>}
          {l.comunicado && <Etiqueta tom="verde">Comunicado{l.comunicadoEm ? ` em ${formatarDiaCurto(l.comunicadoEm)}` : ''}</Etiqueta>}
        </span>
      </button>
    </li>
  );
}
