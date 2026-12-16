import { useState } from 'react';
import { Link } from 'react-router';
import { usePreferencias } from '../../../estado';
import { diaDaSemanaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, somarMeses } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { gradeDoMes } from '../../calendario/regras';
import { type CategoriaEvento, type Evento, NOME_DA_CATEGORIA } from '../modelo';
import { nomeDoEvento, textoQuando } from '../regras';
import { useAcoesSaude } from './contexto';
import { IconeEvento, Vazio } from './pecas';
import { type DadosSaude, medicoDe } from './usoSaude';

const FILTROS: { id: 'todos' | CategoriaEvento; nome: string }[] = [
  { id: 'todos', nome: 'Tudo' }, { id: 'consulta', nome: 'Consultas' }, { id: 'exame', nome: 'Exames' }, { id: 'retorno', nome: 'Retornos' },
];

/** Agenda de saúde: mini calendário do mês e a lista (o que pede resposta, o que vem por aí). */
export function AbaAgenda({ dados }: { dados: DadosSaude }) {
  const prefs = usePreferencias();
  const { agendar } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [mes, setMes] = useState(mesDe(hoje));
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<'todos' | CategoriaEvento>('todos');
  const visiveis = dados.eventos.filter((e) => e.status !== 'cancelado' && (filtro === 'todos' || e.categoria === filtro));
  const pendentes = visiveis.filter((e) => e.status === 'agendado' && e.dia < hoje);
  const proximos = visiveis.filter((e) => e.status === 'agendado' && e.dia >= hoje && (!diaEscolhido || e.dia === diaEscolhido));
  const grade = gradeDoMes(mes, prefs?.primeiroDia ?? 'segunda');
  const porDia = new Map<string, Evento[]>();
  for (const e of visiveis) if (e.status === 'agendado') porDia.set(e.dia, [...(porDia.get(e.dia) ?? []), e]);

  const linha = (e: Evento) => {
    const m = medicoDe(dados, e.medicoId);
    return (
      <li key={e.id}>
        <Link to={`/saude/consulta/${e.id}`} className={`sau-cartao sau-evento sau-evento-${e.categoria}${e.dia === hoje ? ' sau-evento-hoje' : ''}`}>
          <span className="sau-evento-data" aria-hidden="true"><b>{numeroDoDia(e.dia)}</b>{diaDaSemanaCurto(e.dia)}</span>
          <span className="sau-evento-corpo">
            <strong>{nomeDoEvento(e, dados.medicos)}</strong>
            <span className="sau-sub">{formatarDiaLongo(e.dia)}{e.hora ? `, ${e.hora}` : ''} · {textoQuando(e.dia, hoje)}</span>
            {(e.local || m?.unidade) && <span className="sau-sub">📍 {e.local || m?.unidade}</span>}
            {e.preparo && <span className="sau-preparo">Preparo: {e.preparo}</span>}
          </span>
          <IconeEvento categoria={e.categoria} />
        </Link>
      </li>
    );
  };

  return (
    <>
      <div className="sau-filtros" role="group" aria-label="Tipo">
        {FILTROS.map((f) => <button key={f.id} type="button" className="sau-chip" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.nome}</button>)}
      </div>
      <div className="sau-agenda">
        <section className="sau-cartao sau-mini-cal" aria-label="Mês">
          <div className="calendario-nav sau-mini-cal-nav">
            <button type="button" className="sau-icone" aria-label="Mês anterior" onClick={() => setMes(somarMeses(mes, -1))}>‹</button>
            <strong>{formatarMes(mes)}</strong>
            <button type="button" className="sau-icone" aria-label="Próximo mês" onClick={() => setMes(somarMeses(mes, 1))}>›</button>
          </div>
          <div className="sau-mini-grade">
            {grade.slice(0, 7).map((d) => <span key={`c${d}`} className="sau-mini-cabeca">{diaDaSemanaCurto(d).slice(0, 1).toUpperCase()}</span>)}
            {grade.map((d) => {
              const tem = porDia.get(d);
              return (
                <button key={d} type="button" className={`sau-mini-dia${mesDe(d) !== mes ? ' sau-mini-fora' : ''}${d === hoje ? ' sau-mini-hoje' : ''}${diaEscolhido === d ? ' sau-mini-escolhido' : ''}`}
                  aria-label={`${formatarDiaLongo(d)}${tem ? `, ${tem.length} ${tem.length === 1 ? 'agendamento' : 'agendamentos'}` : ''}`} aria-pressed={diaEscolhido === d}
                  onClick={() => setDiaEscolhido(diaEscolhido === d ? null : d)}>
                  {numeroDoDia(d)}
                  {tem && <span className="sau-mini-marcas" aria-hidden="true">{tem.slice(0, 3).map((e) => <i key={e.id} className={`sau-cat-${e.categoria}`} />)}</span>}
                </button>
              );
            })}
          </div>
          {diaEscolhido && <button type="button" className="sau-link" onClick={() => setDiaEscolhido(null)}>Ver todos os dias</button>}
        </section>
        <div className="sau-agenda-lista">
          {pendentes.length > 0 && !diaEscolhido && (
            <section aria-labelledby="sau-pend">
              <h2 id="sau-pend" className="titulo titulo-secao">Como foi? <span className="sau-contagem">{pendentes.length}</span></h2>
              <p className="nota">Já passaram. Abra para marcar como realizada (e avaliar) ou cancelada.</p>
              <ul className="sau-lista">{pendentes.map(linha)}</ul>
            </section>
          )}
          <section aria-labelledby="sau-prox">
            <h2 id="sau-prox" className="titulo titulo-secao">{diaEscolhido ? formatarDiaLongo(diaEscolhido) : 'Agendados'}</h2>
            {proximos.length === 0 ? (
              diaEscolhido ? <p className="nota">Nada neste dia.</p>
                : <Vazio texto="Nenhuma consulta agendada. Quer registrar a próxima?" acao="Agendar consulta ou exame" onAcao={() => agendar()} />
            ) : <ul className="sau-lista">{proximos.map(linha)}</ul>}
          </section>
          <p className="nota">Tudo o que está agendado aqui também aparece no Calendário e na tela Hoje. {NOME_DA_CATEGORIA.consulta}s realizadas ficam no Histórico.</p>
        </div>
      </div>
      <BotaoFlutuante texto="Nova consulta ou exame" onClick={() => agendar(diaEscolhido ? { dia: diaEscolhido } : undefined)} />
    </>
  );
}
