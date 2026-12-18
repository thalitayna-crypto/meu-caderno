import type { ReactNode } from 'react';
import { diaDaSemanaCurto, formatarDiaCurto, numeroDoDia } from '../../../nucleo/datas';
import { type Avaliacao, type Disciplina, NOME_DA_PRIORIDADE, NOME_DO_STATUS, NOME_DO_TIPO } from '../modelo';
import { corDaDisciplina, lembrete, pendente, statusDe } from '../regras';
import { decimal } from './usoFaculdade';

/** Anel de progresso (0 a 1) com o número no meio. */
export function Anel({ fracao, cor, children, rotulo }: { fracao: number; cor: string; children: ReactNode; rotulo: string }) {
  const r = 34;
  const volta = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, fracao));
  return (
    <div className="fac-anel" role="img" aria-label={rotulo}>
      <svg viewBox="0 0 80 80" width="88" height="88" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--columbia-claro)" strokeWidth="8" />
        <circle
          className="fac-anel-valor" cx="40" cy="40" r={r} fill="none" stroke={cor} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={volta} strokeDashoffset={volta * (1 - f)} transform="rotate(-90 40 40)"
        />
      </svg>
      <span className="fac-anel-meio" aria-hidden="true">{children}</span>
    </div>
  );
}

/** Barra de progresso (0 a 1). */
export function Barra({ fracao, cor = 'var(--cereja)', rotulo }: { fracao: number; cor?: string; rotulo: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, fracao)) * 100);
  return (
    <div className="fac-barra" role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span style={{ width: `${pct}%`, background: cor }} />
    </div>
  );
}

export function PontoCor({ disciplina }: { disciplina?: Pick<Disciplina, 'cor'> }) {
  return <span className="fac-ponto" style={{ background: disciplina ? corDaDisciplina(disciplina) : 'var(--columbia)' }} aria-hidden="true" />;
}

export function Etiqueta({ children, tom = 'neutro' }: { children: ReactNode; tom?: 'neutro' | 'verde' | 'amarelo' | 'vermelho' | 'cereja' }) {
  return <span className={`fac-etiqueta fac-etiqueta-${tom}`}>{children}</span>;
}

/** "Prova: P1"; sem repetir quando o nome já diz o tipo ("Questionário 1"). */
export function rotulo(a: Pick<Avaliacao, 'tipo' | 'titulo'>): string {
  const tipo = NOME_DO_TIPO[a.tipo];
  return a.titulo.toLocaleLowerCase('pt-BR').startsWith(tipo.toLocaleLowerCase('pt-BR')) ? a.titulo : `${tipo}: ${a.titulo}`;
}

const TOM_DO_LEMBRETE = (texto: string) => (texto.startsWith('Atrasada') ? 'vermelho' : texto === 'Hoje' || texto === 'Amanhã' ? 'amarelo' : 'neutro');

/**
 * Uma prova ou tarefa numa lista: data, título, disciplina, lembrete e etiquetas.
 * Com `onAlternar`, tem o botão redondo de "entregue" à esquerda (tarefas).
 * Com `comDia`, a data vira um bloquinho na cor da disciplina, como uma folha de calendário (provas no resumo).
 */
export function ItemAvaliacao({ a, disciplina, hoje, onAbrir, onAlternar, mostrarNota = false, comDia = false }: {
  a: Avaliacao; disciplina?: Disciplina; hoje: string; onAbrir: () => void; onAlternar?: () => void; mostrarNota?: boolean; comDia?: boolean;
}) {
  const aberta = pendente(a);
  const status = statusDe(a);
  const aviso = aberta ? lembrete(a.data, hoje) : null;
  return (
    <li
      className={`fac-item${aberta ? '' : ' fac-item-feito'}${comDia ? ' fac-item-com-dia' : ''}`}
      style={comDia ? { ['--cor-disciplina' as string]: disciplina ? corDaDisciplina(disciplina) : 'var(--columbia)' } : undefined}
    >
      {comDia && (
        <span className="fac-item-dia" aria-hidden="true">
          <small>{diaDaSemanaCurto(a.data)}</small>
          <b>{numeroDoDia(a.data)}</b>
          <small>{formatarDiaCurto(a.data).split(' ').pop()}</small>
        </span>
      )}
      {onAlternar && (
        <button
          type="button" className="fac-check" aria-pressed={status === 'entregue'}
          aria-label={status === 'entregue' ? `Desmarcar ${a.titulo} como entregue` : `Marcar ${a.titulo} como entregue`}
          onClick={onAlternar}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      <button type="button" className="fac-item-corpo" onClick={onAbrir}>
        <span className={`fac-item-quando${comDia ? ' visualmente-oculto' : ''}`}>{formatarDiaCurto(a.data)}{a.hora && !comDia ? ` · ${a.hora}` : ''}</span>
        <span className="fac-item-titulo">{rotulo(a)}</span>
        <span className="fac-item-linha">
          <PontoCor disciplina={disciplina} />
          <span className="fac-item-disciplina">{disciplina?.nome ?? 'Disciplina excluída'}{comDia && a.hora ? ` · às ${a.hora}` : ''}</span>
        </span>
        <span className="fac-item-etiquetas">
          {aviso && <Etiqueta tom={TOM_DO_LEMBRETE(aviso)}>{aviso}</Etiqueta>}
          {onAlternar && aberta && status === 'em-andamento' && <Etiqueta tom="cereja">{NOME_DO_STATUS[status]}</Etiqueta>}
          {onAlternar && aberta && a.prioridade === 'alta' && <Etiqueta tom="vermelho">Prioridade {NOME_DA_PRIORIDADE.alta.toLowerCase()}</Etiqueta>}
          {a.extra && <Etiqueta>Ponto extra</Etiqueta>}
          {a.tipo === 'prova' && a.pontosGuardados ? <Etiqueta tom="verde">{decimal(a.pontosGuardados)} {a.pontosGuardados === 1 ? 'ponto garantido' : 'pontos garantidos'}</Etiqueta> : null}
        </span>
        {mostrarNota && a.feedback && <span className="fac-item-feedback">“{a.feedback}”</span>}
      </button>
      {mostrarNota && <span className="fac-item-nota">{a.nota === undefined ? (aberta ? '' : 'sem nota') : `${decimal(a.nota)} / ${decimal(a.notaMaxima)}`}</span>}
    </li>
  );
}

/** Estado vazio: o droide não cabe em toda lista; aqui, só um texto amigável com um botão. */
export function Vazio({ texto, acao, onAcao }: { texto: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="fac-vazio">
      <p>{texto}</p>
      {acao && onAcao && <button type="button" className="fac-link" onClick={onAcao}>{acao}</button>}
    </div>
  );
}
