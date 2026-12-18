import { type CSSProperties, Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { contarPorDia, diaDoItem, itensNoIntervalo, type ItemDeAgenda } from '../nucleo/agenda';
import {
  type DiaISO, diaDaSemanaCurto, diasEntre, formatarDiaCurto, formatarDiaLongo, hojeISO, horaLocal, numeroDoDia, saudacaoPara, semanaDe, somarDias,
} from '../nucleo/datas';
import { formatarReais } from '../nucleo/dinheiro';
import { useApp, useConsulta, usePreferencias } from '../estado';
import { CartaoDisponivel } from '../modulos/financas/telas/CartaoDisponivel';
import { previsaoFimDoMes } from '../modulos/financas/nucleo/calculos';
import { useDadosFinancas } from '../modulos/financas/telas/usoFinancas';
import { areaPorId } from '../visual/areas';
import { CartaoSaudacao } from '../visual/componentes/CartaoSaudacao';
import { Droide } from '../visual/componentes/Droide';
import { IconeArea } from '../visual/componentes/IconeArea';
import { MolduraAgenda } from '../visual/componentes/MolduraAgenda';
import { SemanaRastro } from '../visual/componentes/SemanaRastro';

function resumoDoDia(n: number, sobra?: number): string {
  const agenda = n === 0 ? 'Nenhum compromisso hoje.' : n === 1 ? '1 compromisso hoje.' : `${n} compromissos hoje.`;
  if (sobra === undefined) return agenda;
  return `${agenda} ${sobra >= 0 ? `Sobram ${formatarReais(sobra)}` : `Faltam ${formatarReais(-sobra)}`} até o fim do mês.`;
}

const DIAS_A_FRENTE = 14;

/** O droide narra o próximo item da agenda nas duas semanas seguintes, com a contagem em dias. */
function NarradorDoDia({ hoje, proximo }: { hoje: DiaISO; proximo?: ItemDeAgenda }) {
  if (!proximo) {
    return (
      <aside className="narrador-hoje" aria-label="Recado do droide">
        <Droide tamanho={76} humor="feliz" />
        <div>
          <p className="narrador-hoje-bip">Bip-bup!</p>
          <p>Nada marcado nas próximas duas semanas. Bom momento para adiantar algo.</p>
        </div>
      </aside>
    );
  }
  const faltam = diasEntre(hoje, diaDoItem(proximo));
  const area = areaPorId(proximo.modulo);
  return (
    <aside className="narrador-hoje" aria-label="Recado do droide">
      <Droide tamanho={76} humor={faltam <= 2 ? 'surpreso' : 'tranquilo'} />
      <div>
        <p className="narrador-hoje-bip">{faltam <= 2 ? 'Bip… bup?' : 'Bip-bup!'}</p>
        <p>Vem aí: <b>{proximo.titulo}</b>, {formatarDiaCurto(diaDoItem(proximo))} · {area.nome}.</p>
        <p className="narrador-hoje-conta"><strong>{faltam}</strong> {faltam === 1 ? 'dia' : 'dias'}</p>
      </div>
    </aside>
  );
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const ehDiaTodo = (i: ItemDeAgenda) => i.diaInteiro || i.inicio.length === 10;

/** Dia todo primeiro, depois pela hora. */
function emOrdem(itens: ItemDeAgenda[]): ItemDeAgenda[] {
  return [...itens].sort((a, b) => Number(ehDiaTodo(b)) - Number(ehDiaTodo(a)) || a.inicio.localeCompare(b.inicio));
}

function Compromisso({ item, momento }: { item: ItemDeAgenda; momento?: 'passou' | 'proximo' }) {
  const area = areaPorId(item.modulo);
  const quando = ehDiaTodo(item) ? 'dia todo' : formatoHora.format(new Date(item.inicio));
  return (
    <li className="compromisso" data-momento={momento} style={{ '--area': area.cor } as CSSProperties}>
      <time dateTime={item.inicio}>{quando}</time>
      <span className="compromisso-ponto" aria-hidden="true"><IconeArea id={item.modulo} tamanho={14} /></span>
      {item.rota ? <Link to={item.rota} className="compromisso-titulo">{item.titulo}</Link> : <span className="compromisso-titulo">{item.titulo}</span>}
      <span className="etiqueta" style={{ background: area.tom }}>{area.nome}</span>
    </li>
  );
}

/** A agenda do dia aberto, como linha do tempo; no dia de hoje, a marca "agora" fica entre o que passou e o que vem. */
function AgendaDoDia({ dia, hoje, agora, itens }: { dia: DiaISO; hoje: DiaISO; agora: Date; itens: ItemDeAgenda[] }) {
  const titulo = dia === hoje ? 'Agenda de hoje' : dia === somarDias(hoje, 1) ? 'Agenda de amanhã' : `Agenda de ${formatarDiaLongo(dia).toLowerCase()}`;
  const lista = emOrdem(itens);
  const ehHoje = dia === hoje;
  const passou = (i: ItemDeAgenda) => ehHoje && !ehDiaTodo(i) && new Date(i.fim ?? i.inicio) < agora;
  const iAgora = ehHoje ? lista.findIndex((i) => !ehDiaTodo(i) && new Date(i.inicio) >= agora) : -1;
  const comHora = lista.some((i) => !ehDiaTodo(i));
  const marcaAgora = (
    <li className="agora" key="agora" aria-hidden="true"><span>agora · {formatoHora.format(agora)}</span></li>
  );
  return (
    <MolduraAgenda titulo={titulo}>
      {lista.length ? (
        <ul className="linha-do-tempo">
          {lista.map((i, n) => (
            <Fragment key={i.chave}>
              {n === iAgora && marcaAgora}
              <Compromisso item={i} momento={passou(i) ? 'passou' : n === iAgora ? 'proximo' : undefined} />
            </Fragment>
          ))}
          {ehHoje && comHora && iAgora === -1 && marcaAgora}
        </ul>
      ) : (
        <p className="agenda-livre">{dia < hoje ? 'Nada ficou marcado neste dia.' : 'Um dia livre também faz parte da agenda.'}</p>
      )}
    </MolduraAgenda>
  );
}

/** O que vem depois do recado do droide: os próximos itens, até cinco, com o dia de cada um. */
function EDepois({ hoje, itens }: { hoje: DiaISO; itens: ItemDeAgenda[] }) {
  if (!itens.length) return null;
  return (
    <section className="e-depois" aria-labelledby="e-depois-titulo">
      <h2 id="e-depois-titulo" className="titulo titulo-secao">E depois</h2>
      <ul>
        {itens.map((i) => {
          const dia = diaDoItem(i);
          const area = areaPorId(i.modulo);
          const faltam = diasEntre(hoje, dia);
          return (
            <li key={i.chave} style={{ '--area': area.cor } as CSSProperties}>
              <span className="e-depois-dia"><b>{numeroDoDia(dia)}</b><small>{diaDaSemanaCurto(dia)}</small></span>
              <span className="e-depois-texto">
                {i.rota ? <Link to={i.rota}>{i.titulo}</Link> : i.titulo}
                <small>{faltam === 1 ? 'amanhã' : `em ${faltam} dias`} · {ehDiaTodo(i) ? 'dia todo' : formatoHora.format(new Date(i.inicio))} · {area.nome}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Atualiza o "agora" a cada minuto, para a saudação e o dia virarem sozinhos. */
function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

export function Hoje() {
  const { db } = useApp();
  const agora = useAgora();
  const hoje = hojeISO(agora);
  const prefs = usePreferencias();
  const semana = semanaDe(hoje, prefs?.primeiroDia ?? 'segunda');
  const itens = useConsulta(() => itensNoIntervalo(semana[0], semana[6], db), [semana[0], semana[6], db]);
  const amanha = somarDias(hoje, 1);
  const adiante = useConsulta(() => itensNoIntervalo(amanha, somarDias(hoje, DIAS_A_FRENTE), db), [amanha, db]);
  const [aberto, setAberto] = useState<DiaISO>();
  const financas = useDadosFinancas();
  const comFinancas = !!prefs && !prefs.areasOcultas.includes('financas');
  const sobra = useMemo(
    () => (comFinancas && financas && financas.contas.length > 0 ? previsaoFimDoMes(financas, hoje).disponivel : undefined),
    [comFinancas, financas, hoje],
  );

  if (!prefs || !itens) return null;
  const dia = semana.includes(aberto ?? '') ? aberto! : hoje;
  const doDia = itens.filter((i) => diaDoItem(i) === dia);
  const deHoje = itens.filter((i) => diaDoItem(i) === hoje);

  return (
    <div className="pagina pagina-hoje">
      <div className="hoje-principal">
        <CartaoSaudacao saudacao={saudacaoPara(horaLocal(agora))} nome={prefs.nome} dia={hoje} resumo={resumoDoDia(deHoje.length, sobra)} />
        <SemanaRastro dias={semana} hoje={hoje} marcas={contarPorDia(itens)} selecionado={dia} onEscolher={setAberto} />
        <AgendaDoDia dia={dia} hoje={hoje} agora={agora} itens={doDia} />
      </div>
      <div className="hoje-lado">
        {adiante && <NarradorDoDia hoje={hoje} proximo={adiante[0]} />}
        {adiante && <EDepois hoje={hoje} itens={adiante.slice(1, 6)} />}
        {comFinancas && <CartaoDisponivel hoje={hoje} />}
      </div>
    </div>
  );
}
