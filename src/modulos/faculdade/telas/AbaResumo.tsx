import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { diasEntre, formatarDiaCurto, formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Droide } from '../../../visual/componentes/Droide';
import type { Avaliacao, DadosAvaliacao } from '../modelo';
import {
  type AulaMarcada, aulasDoDia, cargaHoraria, chaveDaAula, corDaDisciplina, faltasRestantes, filtrarTarefas, formatarNota, mediaAtual,
  notaNecessaria, pendente, perigoDeFaltas, progressoDoSemestre, proximaAula,
} from '../regras';
import { alternarEntrega, marcarAula } from './acoes';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { FolhaDisciplina } from './FolhaDisciplina';
import { FolhaSemestre } from './FolhaSemestre';
import { Anel, Barra, ItemAvaliacao, PontoCor, Vazio } from './pecas';
import { type DadosFaculdade, decimal, horaAgora, separar } from './usoFaculdade';

/** "precisa de 4,0 nas próximas" / "média garantida" / "não alcança mais a média" */
function projecao(precisa: number | null): string | null {
  if (precisa === null) return null;
  if (precisa <= 0) return 'média garantida';
  if (precisa > 10) return 'não alcança mais a média';
  return `precisa de ${formatarNota(precisa)} nas próximas`;
}

const emMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));

/** "daqui a 25 min", "daqui a 2 h 10 min" */
function daquiA(minutos: number): string {
  if (minutos < 60) return `daqui a ${Math.max(1, minutos)} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `daqui a ${h} h${m ? ` ${m} min` : ''}`;
}

/** Destaque do topo: a aula em andamento ou a próxima, com contagem regressiva. */
function DestaqueAula({ aula, agoraEm, hoje, agora }: { aula: AulaMarcada; agoraEm: boolean; hoje: string; agora: string }) {
  const { disciplina: d, dia, horario: h } = aula;
  const dias = diasEntre(hoje, dia);
  const quando = dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : formatarDiaLongo(dia);
  const conta = agoraEm
    ? `termina às ${h.fim}`
    : dias === 0 ? daquiA(emMinutos(h.inicio) - emMinutos(agora)) : dias === 1 ? 'amanhã' : `em ${dias} dias`;
  return (
    <section className="fac-destaque" aria-label={agoraEm ? 'Aula agora' : 'Próxima aula'} style={{ ['--cor-disciplina' as string]: corDaDisciplina(d) }}>
      <div className="fac-destaque-hora" aria-hidden="true">
        <b>{h.inicio}</b>
        <small>{h.fim}</small>
      </div>
      <div className="fac-destaque-texto">
        <p className="fac-destaque-rotulo">{agoraEm ? 'Acontecendo agora' : 'Próxima aula'}</p>
        <Link to={`/faculdade/${d.id}`} className="fac-destaque-nome">{d.nome}</Link>
        <p className="fac-destaque-linha">
          {quando}, {h.inicio} às {h.fim}{h.sala ? ` · ${h.sala}` : ''}
        </p>
      </div>
      <div className="fac-destaque-fim">
        <span className="fac-destaque-conta">{conta}</span>
        {d.link && <a className="fac-destaque-entrar" href={d.link} target="_blank" rel="noopener noreferrer">Entrar na aula</a>}
      </div>
    </section>
  );
}

/** Uma marquinha por falta permitida; as usadas ficam cheias. Com limite grande, vira barra. */
function Faltas({ usadas, limite }: { usadas: number; limite: number }) {
  if (limite > 16) return <Barra fracao={usadas / limite} cor="var(--erro)" rotulo={`${usadas} de ${limite} faltas`} />;
  return (
    <span className="fac-pips" role="img" aria-label={`${usadas} de ${limite} faltas`}>
      {Array.from({ length: limite }, (_, i) => <span key={i} data-usada={i < usadas ? '' : undefined} />)}
    </span>
  );
}

/** Resumo do semestre: progresso, média, aulas de hoje, próximas provas e tarefas pendentes. */
export function AbaResumo({ dados }: { dados: DadosFaculdade }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [agora, setAgora] = useState(() => horaAgora());
  // O relógio anda: a contagem e a marca "agora" se atualizam a cada meio minuto.
  useEffect(() => {
    const id = window.setInterval(() => setAgora(horaAgora()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const [folha, setFolha] = useState<'disciplina' | 'semestre' | null>(null);
  const [avaliacao, setAvaliacao] = useState<{ a?: Avaliacao; predefinido?: Partial<DadosAvaliacao> } | null>(null);
  const { ativas, porId } = separar(dados);
  const semestre = dados.semestre;
  const daDisciplina = (id: string) => dados.avaliacoes.filter((a) => a.disciplinaId === id);
  const emCurso = dados.avaliacoes.filter((a) => porId.get(a.disciplinaId) && !porId.get(a.disciplinaId)!.arquivada);

  const folhas = (
    <>
      {folha === 'disciplina' && <FolhaDisciplina disciplinas={dados.disciplinas} onFechar={() => setFolha(null)} />}
      {folha === 'semestre' && <FolhaSemestre semestre={semestre} onFechar={() => setFolha(null)} />}
      {avaliacao && (
        <FolhaAvaliacao disciplinas={ativas} disciplinaId={avaliacao.a?.disciplinaId} avaliacao={avaliacao.a} predefinido={avaliacao.predefinido} onFechar={() => setAvaliacao(null)} />
      )}
    </>
  );

  if (dados.disciplinas.length === 0) {
    return (
      <div className="faculdade-corpo">
        <div className="faculdade-cartao faculdade-boas-vindas">
          <Droide tamanho={72} humor="feliz" />
          <div>
            <p className="faculdade-convite">Cadastre suas disciplinas para ver aulas, provas e médias juntas.</p>
            <p className="nota">Os horários das aulas e as datas de prova entram sozinhos no Calendário e na tela Hoje.</p>
            <Botao className="faculdade-comecar" onClick={() => setFolha('disciplina')}>Cadastrar disciplina</Botao>
          </div>
        </div>
        <BotaoFlutuante texto="Nova disciplina" onClick={() => setFolha('disciplina')} />
        {folhas}
      </div>
    );
  }

  const progresso = semestre ? progressoDoSemestre(semestre, hoje) : null;
  const carga = cargaHoraria(ativas, semestre, hoje);
  const medias = ativas.map((d) => ({ d, media: mediaAtual(daDisciplina(d.id)), precisa: notaNecessaria(daDisciplina(d.id), d.mediaMinima) }));
  const comNota = medias.filter((m) => m.media !== null);
  const mediaGeral = comNota.length ? comNota.reduce((s, m) => s + m.media!, 0) / comNota.length : null;
  const minimaGeral = ativas.length ? ativas.reduce((s, d) => s + d.mediaMinima, 0) / ativas.length : 6;
  const aulas = aulasDoDia(ativas, hoje, semestre);
  const emAndamento = aulas.find((a) => a.horario.inicio <= agora && agora < a.horario.fim);
  const proxima = proximaAula(ativas, hoje, agora, semestre);
  const destaque = emAndamento ?? proxima;
  const provas = emCurso.filter((a) => a.tipo === 'prova' && pendente(a)).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 3);
  const tarefas = filtrarTarefas(emCurso.filter((a) => a.tipo !== 'prova'), { prazo: 'todas' }, hoje).slice(0, 5);
  const noLimite = ativas.filter((d) => d.limiteFaltas !== undefined && perigoDeFaltas(d));
  // A marca "agora" entra antes da primeira aula que ainda não começou.
  const iAgora = aulas.findIndex((a) => a.horario.inicio > agora);

  return (
    <div className="faculdade-corpo fac-resumo">
      <div className="fac-principal">
        {destaque && <DestaqueAula aula={destaque} agoraEm={Boolean(emAndamento)} hoje={hoje} agora={agora} />}

        <section className="faculdade-cartao fac-aulas-hoje" aria-label="Aulas de hoje">
          <div className="fac-cartao-cabeca">
            <h2 className="titulo titulo-secao">Aulas de hoje</h2>
            <Link to="/faculdade/horario" className="fac-link">Semana toda</Link>
          </div>
          {aulas.length ? (
            <ul className="fac-aulas">
              {aulas.map(({ disciplina: d, horario: h }, i) => {
                const chave = chaveDaAula(hoje, h.inicio);
                const marca = d.presencas?.[chave];
                const momento = h.fim <= agora ? 'passou' : h.inicio <= agora ? 'agora' : i === iAgora ? 'proxima' : 'depois';
                return (
                  <li key={d.id + h.inicio} className="fac-aula" data-momento={momento} style={{ ['--cor-disciplina' as string]: corDaDisciplina(d) }}>
                    {i === iAgora && iAgora > 0 && <span className="fac-agora" aria-hidden="true"><span>agora, {agora}</span></span>}
                    <span className="fac-aula-hora">{h.inicio}<span>{h.fim}</span></span>
                    <span className="fac-aula-ponto" aria-hidden="true" />
                    <span className="fac-aula-texto">
                      {momento === 'agora' && <span className="fac-selo">Agora</span>}
                      {momento === 'proxima' && <span className="fac-selo">Próxima</span>}
                      <Link to={`/faculdade/${d.id}`} className="fac-aula-nome">{d.nome}</Link>
                      {(h.sala || d.link) && (
                        <span className="faculdade-sub">
                          {h.sala}
                          {h.sala && d.link ? ' · ' : ''}
                          {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer">Entrar na aula</a>}
                        </span>
                      )}
                      <span className="fac-aula-marcas">
                        <button type="button" className="fac-marca fac-marca-presenca" aria-pressed={marca === 'presenca'} aria-label={`Presente em ${d.nome} às ${h.inicio}`} onClick={() => void marcarAula(db, d, chave, 'presenca')}>Presente</button>
                        <button type="button" className="fac-marca fac-marca-falta" aria-pressed={marca === 'falta'} aria-label={`Faltei em ${d.nome} às ${h.inicio}`} onClick={() => void marcarAula(db, d, chave, 'falta')}>Faltei</button>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="fac-sem-aula">
              Sem aulas hoje.
              {proxima && <> A próxima é <strong>{proxima.disciplina.nome}</strong>, {formatarDiaCurto(proxima.dia)} às {proxima.horario.inicio}.</>}
            </p>
          )}
        </section>

        <section className="faculdade-cartao" aria-label="Próximas provas">
          <div className="fac-cartao-cabeca">
            <h2 className="titulo titulo-secao">Próximas provas</h2>
            <Link to="/faculdade/provas" className="fac-link">Ver todas</Link>
          </div>
          {provas.length ? (
            <ul className="fac-lista">
              {provas.map((a) => <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} comDia onAbrir={() => setAvaliacao({ a })} />)}
            </ul>
          ) : (
            <Vazio texto="Nenhuma prova marcada. Que tal adicionar a próxima?" acao="Adicionar prova" onAcao={() => setAvaliacao({ predefinido: { tipo: 'prova' } })} />
          )}
        </section>

        <section className="faculdade-cartao" aria-label="Tarefas pendentes">
          <div className="fac-cartao-cabeca">
            <h2 className="titulo titulo-secao">Tarefas pendentes</h2>
            <Link to="/faculdade/tarefas" className="fac-link">Ver todas</Link>
          </div>
          {tarefas.length ? (
            <ul className="fac-lista">
              {tarefas.map((a) => (
                <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} onAbrir={() => setAvaliacao({ a })} onAlternar={() => void alternarEntrega(db, a)} />
              ))}
            </ul>
          ) : (
            <Vazio texto="Nada pendente. Aproveite!" acao="Adicionar tarefa" onAcao={() => setAvaliacao({ predefinido: { tipo: 'trabalho' } })} />
          )}
        </section>
      </div>

      <div className="fac-lado">
        {noLimite.length > 0 && (
          <section className="faculdade-cartao fac-faltas" aria-label="Faltas no limite">
            <h2 className="titulo titulo-secao">De olho nas faltas</h2>
            <ul>
              {noLimite.map((d) => {
                const restam = faltasRestantes(d)!;
                return (
                  <li key={d.id}>
                    <Link to={`/faculdade/${d.id}`} className="fac-medias-nome"><PontoCor disciplina={d} /> {d.nome}</Link>
                    <Faltas usadas={d.faltas} limite={d.limiteFaltas!} />
                    <span className="fac-faltas-texto">
                      {restam < 0 ? `Passou ${-restam} do limite` : restam === 0 ? 'Nenhuma falta sobrando' : `Pode faltar mais ${restam} ${restam === 1 ? 'vez' : 'vezes'}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section className="faculdade-cartao fac-semestre" aria-label="Semestre">
          <div className="fac-cartao-cabeca">
            <h2 className="titulo titulo-secao">{semestre?.nome ? `Semestre ${semestre.nome}` : 'Semestre'}</h2>
            {semestre && <button type="button" className="fac-link" onClick={() => setFolha('semestre')}>Editar datas</button>}
          </div>
          {semestre && progresso ? (
            <>
              <p className="fac-semestre-grande">
                <strong>{Math.round(progresso.fracao * 100)}%</strong>
                <span>
                  do período
                  {' · '}
                  {progresso.fracao >= 1 ? 'semestre encerrado' : progresso.fracao === 0 ? `começa em ${formatarDiaCurto(semestre.inicio)}` : `faltam ${progresso.diasRestantes} ${progresso.diasRestantes === 1 ? 'dia' : 'dias'}`}
                </span>
              </p>
              <Barra fracao={progresso.fracao} rotulo="Período letivo" />
              <p className="fac-semestre-pontas"><span>{formatarDiaCurto(semestre.inicio)}</span><span>{formatarDiaCurto(semestre.fim)}</span></p>
            </>
          ) : (
            <>
              <p className="nota">Defina o começo e o fim do semestre para ver quanto já passou.</p>
              <Botao variante="secundario" className="fac-botao-pequeno" onClick={() => setFolha('semestre')}>Definir datas do semestre</Botao>
            </>
          )}
          {carga.total > 0 && (
            <div className="fac-carga">
              <p className="fac-legenda"><strong>{decimal(Math.round(carga.cumprida))} de {decimal(carga.total)} h</strong> de carga horária</p>
              <Barra fracao={carga.cumprida / carga.total} cor="#AD6B7D" rotulo="Carga horária cumprida" />
            </div>
          )}
        </section>

        <section className="faculdade-cartao fac-media-geral" aria-label="Média geral">
          <h2 className="titulo titulo-secao">Média geral</h2>
          <div className="fac-media-corpo">
            <Anel
              fracao={(mediaGeral ?? 0) / 10} cor={mediaGeral !== null && mediaGeral < minimaGeral ? 'var(--erro)' : 'var(--cereja)'}
              rotulo={mediaGeral === null ? 'Sem notas ainda' : `Média geral ${formatarNota(mediaGeral)}`}
            >
              {mediaGeral === null ? '—' : formatarNota(mediaGeral)}
            </Anel>
            <p className="fac-media-legenda">
              {mediaGeral === null
                ? 'As médias aparecem quando entrarem as primeiras notas.'
                : comNota.filter((m) => m.media! < m.d.mediaMinima).length === 0
                  ? 'Todas as disciplinas com nota estão na média.'
                  : `${comNota.filter((m) => m.media! < m.d.mediaMinima).length} abaixo da média por enquanto.`}
            </p>
          </div>
          <ul className="fac-medias">
            {medias.map(({ d, media, precisa }) => {
              const texto = projecao(precisa);
              return (
                <li key={d.id} style={{ ['--cor-disciplina' as string]: corDaDisciplina(d) }}>
                  <PontoCor disciplina={d} />
                  <Link to={`/faculdade/${d.id}`} className="fac-medias-nome">{d.nome}</Link>
                  <span className={`fac-medias-valor ${media === null ? 'faculdade-media-sem-notas' : media >= d.mediaMinima ? 'faculdade-media-na-media' : 'faculdade-media-abaixo'}`}>
                    {media === null ? '—' : formatarNota(media)}
                  </span>
                  <span className="fac-medias-trilho" aria-hidden="true">
                    {media !== null && <span className="fac-medias-cheio" style={{ width: `${media * 10}%` }} />}
                    <span className="fac-medias-minima" style={{ left: `${d.mediaMinima * 10}%` }} />
                  </span>
                  {texto && <span className={`fac-medias-proj${precisa !== null && precisa > 10 ? ' faculdade-media-abaixo' : ''}`}>{texto}</span>}
                </li>
              );
            })}
          </ul>
        </section>

      </div>

      <BotaoFlutuante texto="Nova disciplina" onClick={() => setFolha('disciplina')} />
      {folhas}
    </div>
  );
}
