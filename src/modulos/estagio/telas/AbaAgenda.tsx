import { useState } from 'react';
import { usePreferencias } from '../../../estado';
import { diaDaSemanaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, primeiroDiaDoMes, somarMeses, ultimoDiaDoMes } from '../../../nucleo/datas';
import { gradeDoMes } from '../../calendario/regras';
import { DIAS_DA_SEMANA } from '../modelo';
import { diasDeEstagio, fimPrevisto, formatarHoras, horasCumpridas, horasDoDia, diaNaFrase } from '../regras';
import { useAcoesEstagio } from './contexto';
import { Barra, Vazio } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

/** Agenda do estágio: só os dias de estágio do mês, o que foi registrado e os avisos de aula no mesmo dia. */
export function AbaAgenda({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const prefs = usePreferencias();
  const { abrirDia } = useAcoesEstagio();
  const [hoje] = useState(hojeISO);
  const [mes, setMes] = useState(mesDe(hoje));
  const [extra, setExtra] = useState('');
  const fim = fimPrevisto(cfg, dados.dias, hoje);
  const registrados = new Map(dados.dias.map((d) => [d.dia, d]));
  const doMes = new Set(diasDeEstagio(cfg, primeiroDiaDoMes(mes), ultimoDiaDoMes(mes), fim));
  for (const d of dados.dias) if (mesDe(d.dia) === mes) doMes.add(d.dia);
  const lista = [...doMes].sort();
  const grade = gradeDoMes(mes, prefs?.primeiroDia ?? 'segunda');
  const feitas = horasCumpridas(dados.dias, cfg);

  return (
    <>
      <div className="etg-cartao etg-agenda-topo">
        <div>
          <p className="etg-rotulo">Horas cumpridas</p>
          <p className="etg-h2"><span key={feitas} className="etg-horas-numero">{formatarHoras(feitas)}</span> de {formatarHoras(cfg.cargaTotal)}</p>
          <Barra valor={feitas} total={cfg.cargaTotal} rotulo="Horas cumpridas" />
        </div>
        <p className="etg-sub">
          {cfg.diasSemana.map((d) => DIAS_DA_SEMANA[d]).join(', ')} · {formatarHoras(cfg.horasPorDia)} por dia
          {cfg.aula ? ` · aula obrigatória: ${DIAS_DA_SEMANA[cfg.aula.diaSemana].toLocaleLowerCase('pt-BR')}, ${cfg.aula.inicio}` : ''}
          {fim ? ` · ${feitas >= cfg.cargaTotal ? 'terminou' : 'término previsto'} em ${diaNaFrase(fim)}` : ''}
        </p>
      </div>
      <div className="etg-agenda">
        <section className="etg-cartao etg-mini-cal" aria-label="Mês">
          <div className="etg-mini-cal-nav">
            <button type="button" className="etg-icone" aria-label="Mês anterior" onClick={() => setMes(somarMeses(mes, -1))}>‹</button>
            <strong>{formatarMes(mes)}</strong>
            <button type="button" className="etg-icone" aria-label="Próximo mês" onClick={() => setMes(somarMeses(mes, 1))}>›</button>
          </div>
          <div className="etg-mini-grade">
            {grade.slice(0, 7).map((d) => <span key={`c${d}`} className="etg-mini-cabeca">{diaDaSemanaCurto(d).slice(0, 1).toUpperCase()}</span>)}
            {grade.map((d) => {
              const estagio = doMes.has(d);
              const aula = dados.aulasDo(d).length > 0;
              const classe = ['etg-mini-dia', mesDe(d) !== mes && 'etg-mini-fora', d === hoje && 'etg-mini-hoje', estagio && 'etg-mini-estagio', registrados.has(d) && 'etg-mini-feito'].filter(Boolean).join(' ');
              return estagio ? (
                <button key={d} type="button" className={classe} onClick={() => abrirDia(d)}
                  aria-label={`${formatarDiaLongo(d)}, dia de estágio${registrados.has(d) ? ', registrado' : ''}${aula ? ', tem aula' : ''}`}>
                  {numeroDoDia(d)}{aula && <i className="etg-mini-aula" aria-hidden="true" />}
                </button>
              ) : <span key={d} className={classe}>{numeroDoDia(d)}{aula && <i className="etg-mini-aula" aria-hidden="true" />}</span>;
            })}
          </div>
          <p className="etg-legenda"><span><i className="etg-leg-estagio" />Estágio</span><span><i className="etg-leg-feito" />Registrado</span><span><i className="etg-leg-aula" />Aula</span></p>
        </section>
        <section aria-labelledby="etg-ag-lista" className="etg-agenda-lista">
          <h2 id="etg-ag-lista" className="titulo titulo-secao">Dias de estágio em {formatarMes(mes)}</h2>
          {lista.length ? (
            <ul className="etg-lista">
              {lista.map((d) => {
                const reg = registrados.get(d);
                const aulas = dados.aulasDo(d);
                return (
                  <li key={d}>
                    <button type="button" className={`etg-cartao etg-dia${reg ? ' etg-dia-registrado' : d < hoje ? ' etg-dia-faltando' : ''}${d === hoje ? ' etg-dia-de-hoje' : ''}`} onClick={() => abrirDia(d)}>
                      <span className="etg-dia-data" aria-hidden="true"><b>{numeroDoDia(d)}</b>{diaDaSemanaCurto(d)}</span>
                      <span className="etg-dia-corpo">
                        <strong>{formatarDiaLongo(d)}{d === hoje ? ' · hoje' : ''}</strong>
                        {reg ? (
                          <span className="etg-sub">✓ {reg.entrada && reg.saida ? `${reg.entrada}–${reg.saida} · ` : ''}{formatarHoras(horasDoDia(reg, cfg.horasPorDia))}{reg.regencia ? ' · regência' : ''}{reg.atividades ? ` · ${reg.atividades.slice(0, 60)}${reg.atividades.length > 60 ? '…' : ''}` : ''}</span>
                        ) : <span className="etg-sub">{d < hoje ? 'Sem registro: toque para registrar' : 'Ainda não aconteceu'}</span>}
                        {aulas.length > 0 && <span className="etg-alerta">Atenção: aula e estágio no mesmo dia ({aulas.join(', ')})</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <Vazio texto={cfg.inicio && mes < mesDe(cfg.inicio) ? 'O estágio ainda não começou neste mês.' : 'Nenhum dia de estágio neste mês.'} />}
          <form className="etg-extra" onSubmit={(e) => { e.preventDefault(); if (extra) abrirDia(extra); }}>
            <label htmlFor="etg-extra">Dia fora da agenda (reposição, dia extra)</label>
            <div className="etg-adicionar">
              <input id="etg-extra" type="date" value={extra} onChange={(e) => setExtra(e.target.value)} />
              <button type="submit" className="etg-mini" disabled={!extra}>Registrar</button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
