import { type CSSProperties, useState } from 'react';
import { Link } from 'react-router';
import { useApp, useConsulta, usePreferencias } from '../../../estado';
import { type ItemDeAgenda, diaDoItem, itensNoIntervalo } from '../../../nucleo/agenda';
import { type DiaISO, diaDaSemanaCurto, diasEntre, formatarDiaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, somarMeses } from '../../../nucleo/datas';
import { type AreaId, areaPorId } from '../../../visual/areas';
import { Droide } from '../../../visual/componentes/Droide';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';
import { IconeArea } from '../../../visual/componentes/IconeArea';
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

const ehDiaTodo = (i: ItemDeAgenda) => i.diaInteiro || i.inicio.length === 10;
/** Dia todo primeiro, depois pela hora. */
const emOrdem = (lista: ItemDeAgenda[]) => [...lista].sort((a, b) => Number(ehDiaTodo(b)) - Number(ehDiaTodo(a)) || a.inicio.localeCompare(b.inicio));
const MAX_NA_CELULA = 2;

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
  for (const [d, lista] of porDia) porDia.set(d, emOrdem(lista));
  const doDia = porDia.get(dia) ?? [];
  const noMes = itens.filter((i) => mesDe(diaDoItem(i)) === mes);
  const proximos = emOrdem(itens.filter((i) => diaDoItem(i) > dia && mesDe(diaDoItem(i)) === mes))
    .sort((a, b) => diaDoItem(a).localeCompare(diaDoItem(b))).slice(0, 5);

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
      <FaixaArea area="calendario" titulo="Calendário" sub={`${quantos(noMes.length).replace(/^sem/, 'Sem')} em ${formatarMes(mes).split(' de ')[0]}`} />

      <div className="calendario-corpo">
        <section className="calendario-mes" aria-label="Mês">
          <div className="calendario-mes-dentro">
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
                  className={`calendario-dia${mesDe(d) !== mes ? ' calendario-dia-fora' : ''}${lista.length ? ' calendario-dia-cheio' : ''}`}
                  aria-pressed={d === dia}
                  aria-current={d === hoje ? 'date' : undefined}
                  aria-label={rotuloDoDia(d, lista.length)}
                  onClick={() => escolher(d)}
                >
                  <span className="calendario-numero">{numeroDoDia(d)}</span>
                  <span className="calendario-marcas" aria-hidden="true">
                    {areas.map((a) => <span key={a} className="calendario-marca" style={{ background: areaPorId(a).cor }} />)}
                  </span>
                  {lista.length > 0 && (
                    <span className="calendario-eventos" aria-hidden="true">
                      {lista.slice(0, MAX_NA_CELULA).map((i) => (
                        <span key={i.chave} className="calendario-evento" style={{ '--area': areaPorId(i.modulo).cor } as CSSProperties}>{i.titulo}</span>
                      ))}
                      {lista.length > MAX_NA_CELULA && <span className="calendario-evento-mais">+{lista.length - MAX_NA_CELULA}</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          </div>
        </section>

        <div className="calendario-lado">
          <section className="calendario-dia-painel" aria-label={`Compromissos de ${formatarDiaLongo(dia)}`}>
            <div className="calendario-dia-topo">
              <span className="calendario-dia-grande" aria-hidden="true"><b>{numeroDoDia(dia)}</b><small>{diaDaSemanaCurto(dia)}</small></span>
              <div>
                <h2 className="titulo titulo-secao">{formatarDiaLongo(dia)}</h2>
                <p className="calendario-dia-conta">
                  {dia === hoje ? 'Hoje' : diasEntre(hoje, dia) === 1 ? 'Amanhã' : diasEntre(hoje, dia) > 1 ? `Daqui a ${diasEntre(hoje, dia)} dias` : `Há ${diasEntre(dia, hoje)} ${diasEntre(dia, hoje) === 1 ? 'dia' : 'dias'}`} · {quantos(doDia.length)}
                </p>
              </div>
            </div>
            {doDia.length ? (
              <ul className="calendario-lista">
                {doDia.map((item) => {
                  const area = areaPorId(item.modulo);
                  const local = compromissos.find((c) => c.id === item.origem.id)?.local;
                  const conteudo = (
                    <>
                      <time dateTime={item.inicio} className="calendario-hora">{horario(item)}</time>
                      <span className="calendario-ponto" aria-hidden="true"><IconeArea id={item.modulo} tamanho={14} /></span>
                      <span className="calendario-texto">
                        <span className="calendario-titulo">{item.titulo}</span>
                        {local && <span className="calendario-local">{local}</span>}
                      </span>
                      <span className="etiqueta" style={{ background: area.tom }}>{area.nome}</span>
                    </>
                  );
                  return (
                    <li key={item.chave} style={{ '--area': area.cor } as CSSProperties}>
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
            <button type="button" className="calendario-adicionar" onClick={() => setFolha({ vez: Date.now() })}>+ Marcar algo neste dia</button>
          </section>

          {proximos.length > 0 && (
            <section className="calendario-proximos" aria-labelledby="calendario-proximos-titulo">
              <h2 id="calendario-proximos-titulo" className="titulo titulo-secao">Depois, em {formatarMes(mes).split(' de ')[0]}</h2>
              <ul>
                {proximos.map((i) => {
                  const d = diaDoItem(i);
                  return (
                    <li key={i.chave} style={{ '--area': areaPorId(i.modulo).cor } as CSSProperties}>
                      <button type="button" className="calendario-proximo" onClick={() => escolher(d)} aria-label={`Ver ${formatarDiaLongo(d)}: ${i.titulo}`}>
                        <span className="calendario-proximo-dia">{formatarDiaCurto(d)}</span>
                        <span className="calendario-proximo-titulo">{i.titulo}</span>
                        <span className="calendario-proximo-hora">{horario(i)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>

      <button type="button" className="botao botao-principal botao-flutuante" onClick={() => setFolha({ vez: Date.now() })}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
        <span>Novo compromisso</span>
      </button>

      {folha && <FolhaCompromisso key={folha.vez} compromisso={folha.compromisso} dia={dia} onFechar={() => setFolha(null)} />}
    </div>
  );
}
