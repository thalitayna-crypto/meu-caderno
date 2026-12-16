import { useState } from 'react';
import { useApp } from '../../../estado';
import { diasEntre, formatarDiaCurto, formatarDiaLongo, formatarMes, mesDe, somarDias } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Botao } from '../../../visual/componentes/Botao';
import { NOME_DA_ENERGIA, type Sessao } from '../modelo';
import { areaDaSessao, formatarMinutos, historicoDeFocos, minutosPorArea, sequencia, somaMinutos } from '../regras';
import { salvarMeta } from '../repositorios';
import { useAcoesEstudos } from './contexto';
import { FolhaRegistro } from './FolhaRegistro';
import { Anel, Vazio } from './pecas';
import { type DadosEstudos, nomeDaArea, usePeriodos } from './usoEstudos';

const METAS = [120, 180, 300, 420, 600];
/** "seg, 7 dez" vira "7 dez". */
const curto = (dia: string) => formatarDiaCurto(dia).replace(/^[^,]+,\s*/, '');

/** Diário (os registros) e histórico (hiperfocos e números). */
export function AbaDiario({ dados }: { dados: DadosEstudos }) {
  const { db } = useApp();
  const per = usePeriodos();
  const { registrar } = useAcoesEstudos();
  const [editar, setEditar] = useState<Sessao | null>(null);
  const [vista, setVista] = useState<'diario' | 'historico'>('diario');
  const [periodo, setPeriodo] = useState<'semana' | 'mes'>('semana');

  // Últimas 8 semanas, para as barras.
  const semanas = Array.from({ length: 8 }, (_, i) => somarDias(per.semana, -7 * (7 - i)));
  const minSemanas = semanas.map((s) => somaMinutos(dados.sessoes, s, somarDias(s, 6)));
  const maior = Math.max(dados.meta, ...minSemanas, 1);
  const porArea = [...minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.mes, per.fimMes)].sort((a, b) => b[1] - a[1]);
  const maiorArea = Math.max(1, ...porArea.map(([, m]) => m));
  const minMes = somaMinutos(dados.sessoes, per.mes, per.fimMes);
  const diasNoMes = diasEntre(per.mes, per.hoje) + 1;
  const historico = historicoDeFocos(dados.focos, dados.sessoes, dados.cursos, dados.projetos, periodo);
  const insights = dados.sessoes.filter((s) => s.aprendi);
  const duvidas = dados.sessoes.filter((s) => s.duvida);

  // Agrupa o diário por dia.
  const porDia = new Map<string, Sessao[]>();
  for (const s of dados.sessoes) porDia.set(s.dia, [...(porDia.get(s.dia) ?? []), s]);

  const ligado = (s: Sessao) => s.cursoId ? dados.cursos.find((c) => c.id === s.cursoId)?.titulo : s.projetoId ? dados.projetos.find((p) => p.id === s.projetoId)?.titulo : undefined;

  return (
    <>
      <div className="est-modo est-vista" role="tablist" aria-label="Diário ou histórico">
        <button type="button" role="tab" aria-selected={vista === 'diario'} onClick={() => setVista('diario')}>Diário</button>
        <button type="button" role="tab" aria-selected={vista === 'historico'} onClick={() => setVista('historico')}>Histórico e números</button>
      </div>

      {vista === 'diario' ? (
        dados.sessoes.length === 0 ? (
          <Vazio texto="Seu diário de estudos começa no primeiro registro: o tempo, o que estudou, o que aprendeu e as dúvidas." acao="Registrar o primeiro estudo" onAcao={() => registrar()} />
        ) : (
          <>
            {(insights.length > 0 || duvidas.length > 0) && (
              <p className="nota">{insights.length} {insights.length === 1 ? 'insight' : 'insights'} e {duvidas.length} {duvidas.length === 1 ? 'dúvida anotada' : 'dúvidas anotadas'} até agora.</p>
            )}
            <ol className="est-diario">
              {[...porDia].map(([dia, lista]) => (
                <li key={dia}>
                  <h3 className="est-diario-dia">
                    <span>{dia === per.hoje ? 'Hoje' : dia === per.ontem ? 'Ontem' : formatarDiaLongo(dia)}</span>
                    <span className="est-tempo">{formatarMinutos(lista.reduce((t, s) => t + s.minutos, 0))}</span>
                  </h3>
                  <ul>
                    {lista.map((s) => {
                      const area = nomeDaArea(dados, areaDaSessao(s, dados.cursos, dados.projetos));
                      return (
                        <li key={s.id}>
                          <button type="button" className="est-entrada" style={area ? { ['--cor' as string]: area.cor } : undefined} onClick={() => setEditar(s)} aria-label={`Editar registro: ${s.estudei ?? formatarMinutos(s.minutos)}`}>
                            <span className="est-entrada-topo">
                              {s.minutos > 0 && <strong>{formatarMinutos(s.minutos)}</strong>}
                              {area && <span className="est-entrada-area">{area.nome}</span>}
                              {ligado(s) && <span className="est-sub">{ligado(s)}</span>}
                              {s.energia && <span className="est-sub">· {NOME_DA_ENERGIA[s.energia]}</span>}
                            </span>
                            {s.estudei && <span className="est-entrada-texto">{s.estudei}</span>}
                            {s.aprendi && <span className="est-entrada-insight"><span aria-hidden="true">💡 </span>{s.aprendi}</span>}
                            {s.duvida && <span className="est-entrada-duvida"><span aria-hidden="true">❓ </span>{s.duvida}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          </>
        )
      ) : (
        <>
          <section className="est-numeros" aria-label="Este mês">
            <Anel pct={dados.meta ? (somaMinutos(dados.sessoes, per.semana, per.fimSemana) / dados.meta) * 100 : 0} rotulo="Meta da semana">
              <strong>{formatarMinutos(somaMinutos(dados.sessoes, per.semana, per.fimSemana))}</strong><span>na semana</span>
            </Anel>
            <dl className="est-numeros-lista">
              <div><dt>{formatarMes(mesDe(per.hoje))}</dt><dd>{formatarMinutos(minMes)}</dd></div>
              <div><dt>Média por dia</dt><dd>{formatarMinutos(Math.round(minMes / diasNoMes))}</dd></div>
              <div className={sequencia(dados.sessoes, per.hoje) >= 2 ? 'est-fogo' : ''}><dt>Sequência</dt><dd>{sequencia(dados.sessoes, per.hoje)} dias</dd></div>
            </dl>
          </section>

          <section aria-labelledby="est-meta">
            <h2 id="est-meta" className="titulo titulo-secao">Meta semanal</h2>
            <div className="est-opcoes">
              {METAS.map((m) => (
                <button key={m} type="button" className="est-chip" aria-pressed={dados.meta === m} onClick={() => void salvarMeta(db, m)}>{formatarMinutos(m)}</button>
              ))}
            </div>
          </section>

          <section aria-labelledby="est-semanas">
            <h2 id="est-semanas" className="titulo titulo-secao">Últimas 8 semanas</h2>
            <div className="est-barras" role="img" aria-label={`Horas por semana: ${minSemanas.map((m, i) => `semana de ${curto(semanas[i])}, ${formatarMinutos(m)}`).join('; ')}`}>
              <span className="est-barras-meta" style={{ bottom: `calc(22px + ${((dados.meta / maior) * 0.85).toFixed(3)} * 146px)` }} aria-hidden="true"><span>meta</span></span>
              {minSemanas.map((m, i) => (
                <div key={semanas[i]} className="est-barras-col">
                  <span className="est-barras-valor">{m ? formatarMinutos(m) : ''}</span>
                  <span className={`est-barras-barra${m >= dados.meta ? ' est-barras-batida' : ''}${i === 7 ? ' est-barras-atual' : ''}`} style={{ height: `${(m / maior) * 85}%` }} />
                  <span className="est-barras-rotulo">{curto(semanas[i])}</span>
                </div>
              ))}
            </div>
          </section>

          {porArea.length > 0 && (
            <section aria-labelledby="est-areas">
              <h2 id="est-areas" className="titulo titulo-secao">Tempo por área no mês</h2>
              <ul className="est-por-area">
                {porArea.map(([id, m]) => {
                  const a = nomeDaArea(dados, id);
                  return (
                    <li key={id}>
                      <span className="est-por-area-nome">{a?.nome ?? 'Área excluída'}</span>
                      <span className="est-por-area-trilho"><span style={{ width: `${(m / maiorArea) * 100}%`, background: a?.cor ?? '#A99C97' }} /></span>
                      <span className="est-tempo">{formatarMinutos(m)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section aria-labelledby="est-hist">
            <div className="est-secao-topo">
              <h2 id="est-hist" className="titulo titulo-secao">Histórico de hiperfocos</h2>
              <div className="est-modo est-modo-mini" role="radiogroup" aria-label="Período do histórico">
                <button type="button" role="radio" aria-checked={periodo === 'semana'} onClick={() => setPeriodo('semana')}>Semanas</button>
                <button type="button" role="radio" aria-checked={periodo === 'mes'} onClick={() => setPeriodo('mes')}>Meses</button>
              </div>
            </div>
            {historico.length === 0 ? <p className="nota">Quando você escolher um hiperfoco, ele fica guardado aqui.</p> : (
              <ol className="est-linha-tempo">
                {historico.map((h) => (
                  <li key={h.inicio}>
                    <span className="est-lt-periodo">{periodo === 'semana' ? `${curto(h.inicio)} – ${curto(h.fim)}` : formatarMes(mesDe(h.inicio))}</span>
                    <span className="est-lt-areas">
                      {h.areaIds.map((id, i) => {
                        const a = nomeDaArea(dados, id);
                        return <span key={id} className={i < h.areaIds.length - 1 ? 'est-lt-trocada' : 'est-lt-area'} style={{ ['--cor' as string]: a?.cor ?? '#A99C97' }}>{a?.nome ?? 'Área excluída'}</span>;
                      })}
                    </span>
                    <span className="est-tempo">{formatarMinutos(h.minutos)}{h.total > h.minutos ? <span className="est-sub"> de {formatarMinutos(h.total)}</span> : null}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <div className="acoes"><Botao variante="secundario" onClick={() => setVista('diario')}>Voltar ao diário</Botao></div>
        </>
      )}

      <BotaoFlutuante texto="Registrar estudo" onClick={() => registrar()} />
      {editar && <FolhaRegistro dados={dados} sessao={editar} onFechar={() => setEditar(null)} />}
    </>
  );
}
