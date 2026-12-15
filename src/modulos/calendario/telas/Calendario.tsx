import { useState } from 'react';
import { Link } from 'react-router';
import { useApp, useConsulta, usePreferencias } from '../../../estado';
import { type ItemDeAgenda, diaDoItem, itensNoIntervalo } from '../../../nucleo/agenda';
import { type DiaISO, diaDaSemanaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, somarMeses } from '../../../nucleo/datas';
import { type AreaId, areaPorId } from '../../../visual/areas';
import { Droide } from '../../../visual/componentes/Droide';
import type { Compromisso } from '../modelo';
import { repositorioCompromissos } from '../repositorio';
import { gradeDoMes } from '../regras';
import { FolhaCompromisso } from './FolhaCompromisso';
import './calendario.css';

const formatoHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

function horario(item: ItemDeAgenda): string {
  if (item.diaInteiro || item.inicio.length === 10) return 'dia todo';
  const inicio = formatoHora.format(new Date(item.inicio));
  return item.fim ? `${inicio}–${formatoHora.format(new Date(item.fim))}` : inicio;
}

/** Onde abrir um item que veio de outra área. */
function rotaDaOrigem(item: ItemDeAgenda): string {
  if (item.rota) return item.rota;
  if (item.origem.tabela === 'movimentacoes') return '/financas/movimentacoes';
  if (item.origem.tabela === 'recorrencias') return '/financas/recorrentes';
  return areaPorId(item.modulo).rota;
}

const quantos = (n: number) => (n === 0 ? 'sem compromissos' : n === 1 ? '1 compromisso' : `${n} compromissos`);

/** "15 de dezembro de 2026, 2 compromissos" */
function rotuloDoDia(dia: DiaISO, n: number): string {
  const [ano] = dia.split('-');
  const mes = formatarMes(mesDe(dia)).split(' de ')[0];
  return `${numeroDoDia(dia)} de ${mes} de ${ano}, ${quantos(n)}`;
}

type Folha = { compromisso?: Compromisso; vez: number } | null;

/** Área Calendário: o mês em grade, os compromissos do dia escolhido e a folha para criar ou editar. */
export function Calendario() {
  const { db } = useApp();
  const prefs = usePreferencias();
  const [hoje] = useState(hojeISO);
  const [mes, setMes] = useState(() => mesDe(hoje));
  const [dia, setDia] = useState<DiaISO>(hoje);
  const [folha, setFolha] = useState<Folha>(null);

  const grade = gradeDoMes(mes, prefs?.primeiroDia ?? 'segunda');
  const consulta = useConsulta(async () => {
    const [itens, compromissos] = await Promise.all([itensNoIntervalo(grade[0], grade[grade.length - 1], db), repositorioCompromissos(db).listar()]);
    return { itens, compromissos };
  }, [grade[0], grade[grade.length - 1], db]);

  if (!prefs || !consulta) return null;
  const { itens, compromissos } = consulta;
  const porDia = new Map<DiaISO, ItemDeAgenda[]>();
  for (const item of itens) {
    const d = diaDoItem(item);
    porDia.set(d, [...(porDia.get(d) ?? []), item]);
  }
  const doDia = porDia.get(dia) ?? [];

  const irParaMes = (novo: string) => {
    setMes(novo);
    // O dia escolhido acompanha o mês: o primeiro dia, ou hoje quando é o mês atual.
    setDia(novo === mesDe(hoje) ? hoje : `${novo}-01`);
  };
  const escolher = (d: DiaISO) => {
    setDia(d);
    if (mesDe(d) !== mes) setMes(mesDe(d));
  };
  const abrirItem = (item: ItemDeAgenda) => {
    const c = compromissos.find((x) => x.id === item.origem.id);
    if (c) setFolha({ compromisso: c, vez: Date.now() });
  };

  return (
    <div className="pagina calendario">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina titulo-solto">Calendário</h1>
      </header>

      <div className="calendario-corpo">
        <section className="calendario-mes" aria-label="Mês">
          <div className="calendario-nav">
            <button type="button" className="calendario-seta" aria-label="Mês anterior" onClick={() => irParaMes(somarMeses(mes, -1))}>‹</button>
            <h2 className="titulo titulo-secao calendario-mes-nome">{formatarMes(mes)}</h2>
            <button type="button" className="calendario-seta" aria-label="Próximo mês" onClick={() => irParaMes(somarMeses(mes, 1))}>›</button>
            {(mes !== mesDe(hoje) || dia !== hoje) && (
              <button type="button" className="botao botao-secundario calendario-hoje" aria-label="Voltar para hoje" onClick={() => { setMes(mesDe(hoje)); setDia(hoje); }}>
                Hoje
              </button>
            )}
          </div>

          <div className="calendario-grade">
            {grade.slice(0, 7).map((d) => <span key={`s${d}`} className="calendario-semana" aria-hidden="true">{diaDaSemanaCurto(d)}</span>)}
            {grade.map((d) => {
              const lista = porDia.get(d) ?? [];
              const areas = [...new Set(lista.map((i) => i.modulo))].slice(0, 3) as AreaId[];
              return (
                <button
                  key={d} type="button"
                  className={`calendario-dia${mesDe(d) !== mes ? ' calendario-dia-fora' : ''}`}
                  aria-pressed={d === dia}
                  aria-current={d === hoje ? 'date' : undefined}
                  aria-label={rotuloDoDia(d, lista.length)}
                  onClick={() => escolher(d)}
                >
                  <span className="calendario-numero">{numeroDoDia(d)}</span>
                  <span className="calendario-marcas" aria-hidden="true">
                    {areas.map((a) => <span key={a} className="calendario-marca" style={{ background: areaPorId(a).cor }} />)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="calendario-dia-painel" aria-label={`Compromissos de ${formatarDiaLongo(dia)}`}>
          <h2 className="titulo titulo-secao">{formatarDiaLongo(dia)}</h2>
          {doDia.length ? (
            <ul className="calendario-lista">
              {doDia.map((item) => {
                const area = areaPorId(item.modulo);
                const local = compromissos.find((c) => c.id === item.origem.id)?.local;
                const conteudo = (
                  <>
                    <time dateTime={item.inicio} className="calendario-hora">{horario(item)}</time>
                    <span className="calendario-texto">
                      <span className="calendario-titulo">{item.titulo}</span>
                      {local && <span className="calendario-local">{local}</span>}
                    </span>
                    <span className="etiqueta" style={{ background: area.tom }}>{area.nome}</span>
                  </>
                );
                return (
                  <li key={item.chave}>
                    {item.origem.tabela === 'compromissos' ? (
                      <button type="button" className="calendario-item" onClick={() => abrirItem(item)}>{conteudo}</button>
                    ) : (
                      <Link to={rotaDaOrigem(item)} className="calendario-item">{conteudo}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="calendario-vazio">
              <Droide tamanho={56} />
              <p>Nada marcado neste dia.</p>
            </div>
          )}
        </section>
      </div>

      <button type="button" className="botao botao-principal botao-flutuante" onClick={() => setFolha({ vez: Date.now() })}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
        <span>Novo compromisso</span>
      </button>

      {folha && <FolhaCompromisso key={folha.vez} compromisso={folha.compromisso} dia={dia} onFechar={() => setFolha(null)} />}
    </div>
  );
}
