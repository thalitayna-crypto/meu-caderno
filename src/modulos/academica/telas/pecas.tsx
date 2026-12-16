import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { diasEntre, formatarDiaCurto } from '../../../nucleo/datas';
import { COR_DO_GRUPO, ETAPAS, GRUPO_DO_PRAZO, NOME_DO_FORMATO, NOME_DO_PRAZO, NOME_DO_STATUS, type Prazo, type Producao, type Status, TOM_DO_STATUS, type Tom } from '../modelo';
import { indiceDaEtapa, proximoPrazo, textoFaltam, urgente } from '../regras';

export function Etiqueta({ children, tom = 'cinza' }: { children: ReactNode; tom?: Tom | 'lilas' }) {
  return <span className={`aca-etiqueta aca-tom-${tom}`}>{children}</span>;
}

export function EtiquetaStatus({ status }: { status: Status }) {
  return <Etiqueta tom={TOM_DO_STATUS[status]}>{NOME_DO_STATUS[status]}</Etiqueta>;
}

/** Quanto falta, com tom: vermelho atrasado ou até 3 dias, amarelo até 7. */
export function Faltam({ dia, hoje }: { dia: string; hoje: string }) {
  const texto = textoFaltam(dia, hoje);
  const d = diasEntre(hoje, dia);
  return <Etiqueta tom={d <= 3 ? 'vermelho' : d <= 7 ? 'amarelo' : 'cinza'}>{texto}</Etiqueta>;
}

export function Check({ feito, rotulo, onClick }: { feito: boolean; rotulo: string; onClick: () => void }) {
  return (
    <button type="button" className="aca-check" aria-pressed={feito} aria-label={rotulo} onClick={onClick}>
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

/** Trilha Ideia → Publicado em sete segmentos; rejeitado/desisti ficam em vermelho/cinza. */
export function Trilha({ status }: { status: Status }) {
  const i = indiceDaEtapa(status);
  const fim = status === 'rejeitado' ? 'vermelho' : status === 'desistiu' ? 'cinza' : TOM_DO_STATUS[status];
  return (
    <div className="aca-trilha" role="img" aria-label={`Etapa: ${NOME_DO_STATUS[status]} (${i + 1} de ${ETAPAS.length})`}>
      {ETAPAS.map((e, j) => <span key={e} className={j <= i ? `aca-trilha-feita aca-fundo-${fim}` : ''} />)}
    </div>
  );
}

export function nomeDoPrazo(x: Prazo): string {
  return x.rotulo || NOME_DO_PRAZO[x.tipo];
}

export function PontoDoPrazo({ x }: { x: Prazo }) {
  return <span className="aca-ponto" style={{ background: COR_DO_GRUPO[GRUPO_DO_PRAZO[x.tipo]] }} aria-hidden="true" />;
}

/** Cartão de uma produção na lista: formato, status, trilha, próximo prazo e o passo seguinte. */
export function CartaoProducao({ p, hoje, acao }: { p: Producao; hoje: string; acao?: ReactNode }) {
  const prazo = proximoPrazo(p, hoje);
  return (
    <article className={`aca-cartao aca-producao${urgente(p, hoje) ? ' aca-urgente' : ''}`} aria-label={p.titulo}>
      <div className="aca-producao-topo">
        <Etiqueta tom="lilas">{NOME_DO_FORMATO[p.formato]}</Etiqueta>
        <EtiquetaStatus status={p.status} />
      </div>
      <Link to={`/academica/producao/${p.id}`} className="aca-producao-titulo">{p.titulo}</Link>
      {p.evento && <p className="aca-producao-evento">{p.evento} · {p.ano}</p>}
      <Trilha status={p.status} />
      {prazo && (
        <p className="aca-producao-prazo">
          <PontoDoPrazo x={prazo} />
          <span>{nomeDoPrazo(prazo)} · {formatarDiaCurto(prazo.dia)}</span>
          <Faltam dia={prazo.dia} hoje={hoje} />
        </p>
      )}
      {acao}
    </article>
  );
}

export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="aca-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="aca-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}
