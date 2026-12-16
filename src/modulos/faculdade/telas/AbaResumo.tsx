import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Droide } from '../../../visual/componentes/Droide';
import type { Avaliacao, DadosAvaliacao } from '../modelo';
import {
  aulasDoDia, cargaHoraria, chaveDaAula, filtrarTarefas, formatarNota, mediaAtual, notaNecessaria, pendente,
  progressoDoSemestre, proximaAula,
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

/** Resumo do semestre: progresso, média, aulas de hoje, próximas provas e tarefas pendentes. */
export function AbaResumo({ dados }: { dados: DadosFaculdade }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [agora] = useState(() => horaAgora());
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
  const proxima = proximaAula(ativas, hoje, agora, semestre);
  const provas = emCurso.filter((a) => a.tipo === 'prova' && pendente(a)).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 3);
  const tarefas = filtrarTarefas(emCurso.filter((a) => a.tipo !== 'prova'), { prazo: 'todas' }, hoje).slice(0, 5);

  return (
    <div className="faculdade-corpo">
      <div className="fac-topo">
        <section className="faculdade-cartao fac-semestre" aria-label="Semestre">
          <div className="fac-cartao-cabeca">
            <h2 className="titulo titulo-secao">{semestre?.nome ? `Semestre ${semestre.nome}` : 'Semestre'}</h2>
            {semestre && <button type="button" className="fac-link" onClick={() => setFolha('semestre')}>Editar datas</button>}
          </div>
          {semestre && progresso ? (
            <>
              <Barra fracao={progresso.fracao} rotulo="Período letivo" />
              <p className="fac-legenda">
                <strong>{Math.round(progresso.fracao * 100)}%</strong> do período
                {' · '}
                {progresso.fracao >= 1 ? 'semestre encerrado' : progresso.fracao === 0 ? `começa em ${formatarDiaCurto(semestre.inicio)}` : `faltam ${progresso.diasRestantes} ${progresso.diasRestantes === 1 ? 'dia' : 'dias'}`}
              </p>
              <p className="nota">{formatarDiaCurto(semestre.inicio)} a {formatarDiaCurto(semestre.fim)}</p>
            </>
          ) : (
            <>
              <p className="nota">Defina o começo e o fim do semestre para ver quanto já passou.</p>
              <Botao variante="secundario" className="fac-botao-pequeno" onClick={() => setFolha('semestre')}>Definir datas do semestre</Botao>
            </>
          )}
          {carga.total > 0 && (
            <div className="fac-carga">
              <Barra fracao={carga.cumprida / carga.total} cor="#3F6E9E" rotulo="Carga horária cumprida" />
              <p className="fac-legenda"><strong>{decimal(Math.round(carga.cumprida))} de {decimal(carga.total)} h</strong> de carga horária</p>
            </div>
          )}
        </section>

        <section className="faculdade-cartao fac-media-geral" aria-label="Média geral">
          <h2 className="titulo titulo-secao">Média geral</h2>
          <div className="fac-media-corpo">
            <Anel
              fracao={(mediaGeral ?? 0) / 10} cor={mediaGeral !== null && mediaGeral < minimaGeral ? 'var(--erro)' : 'var(--receita)'}
              rotulo={mediaGeral === null ? 'Sem notas ainda' : `Média geral ${formatarNota(mediaGeral)}`}
            >
              {mediaGeral === null ? '—' : formatarNota(mediaGeral)}
            </Anel>
            <ul className="fac-medias">
              {medias.map(({ d, media, precisa }) => {
                const texto = projecao(precisa);
                return (
                  <li key={d.id}>
                    <PontoCor disciplina={d} />
                    <Link to={`/faculdade/${d.id}`} className="fac-medias-nome">{d.nome}</Link>
                    <span className={`fac-medias-valor ${media === null ? '' : media >= d.mediaMinima ? 'faculdade-media-na-media' : 'faculdade-media-abaixo'}`}>
                      {media === null ? '—' : formatarNota(media)}
                    </span>
                    {texto && <span className={`fac-medias-proj${precisa !== null && precisa > 10 ? ' faculdade-media-abaixo' : ''}`}>{texto}</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      <div className="fac-grade-resumo">
        <section className="faculdade-cartao" aria-label="Aulas de hoje">
          <h2 className="titulo titulo-secao">Aulas de hoje</h2>
          {aulas.length ? (
            <ul className="fac-aulas">
              {aulas.map(({ disciplina: d, horario: h }) => {
                const chave = chaveDaAula(hoje, h.inicio);
                const marca = d.presencas?.[chave];
                const eProxima = proxima?.dia === hoje && proxima.disciplina.id === d.id && proxima.horario.inicio === h.inicio;
                return (
                  <li key={d.id + h.inicio} className={`fac-aula${eProxima ? ' fac-aula-proxima' : ''}`}>
                    <span className="fac-aula-hora">{h.inicio}<span>{h.fim}</span></span>
                    <span className="fac-aula-texto">
                      {eProxima && <span className="fac-selo">Próxima</span>}
                      <Link to={`/faculdade/${d.id}`} className="fac-aula-nome"><PontoCor disciplina={d} /> {d.nome}</Link>
                      {(h.sala || d.link) && (
                        <span className="faculdade-sub">
                          {h.sala}
                          {h.sala && d.link ? ' · ' : ''}
                          {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer">Entrar na aula</a>}
                        </span>
                      )}
                    </span>
                    <span className="fac-aula-marcas">
                      <button type="button" className="fac-marca fac-marca-presenca" aria-pressed={marca === 'presenca'} aria-label={`Presente em ${d.nome} às ${h.inicio}`} onClick={() => void marcarAula(db, d, chave, 'presenca')}>Presente</button>
                      <button type="button" className="fac-marca fac-marca-falta" aria-pressed={marca === 'falta'} aria-label={`Faltei em ${d.nome} às ${h.inicio}`} onClick={() => void marcarAula(db, d, chave, 'falta')}>Faltei</button>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="nota">
              Sem aulas hoje.
              {proxima && ` Próxima: ${proxima.disciplina.nome}, ${formatarDiaCurto(proxima.dia)} às ${proxima.horario.inicio}.`}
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
              {provas.map((a) => <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} onAbrir={() => setAvaliacao({ a })} />)}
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

      <BotaoFlutuante texto="Nova disciplina" onClick={() => setFolha('disciplina')} />
      {folhas}
    </div>
  );
}
