import { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Droide } from '../../../visual/componentes/Droide';
import { type Avaliacao, type Disciplina, NOME_DO_TIPO } from '../modelo';
import { faltasRestantes, formatarNota, mediaAtual, proximasEntregas, situacaoDaMedia } from '../regras';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { FolhaDisciplina } from './FolhaDisciplina';
import { PaginaDisciplina } from './PaginaDisciplina';
import { type DadosFaculdade, horariosOrdenados, textoDoHorario, useDadosFaculdade } from './usoFaculdade';
import './faculdade.css';

/** Área Faculdade: visão geral em /faculdade e a página de cada disciplina em /faculdade/:id. */
export function Faculdade() {
  const dados = useDadosFaculdade();
  if (!dados) return null;
  return (
    <Routes>
      <Route index element={<VisaoGeral dados={dados} />} />
      <Route path=":id" element={<PaginaDisciplina dados={dados} />} />
      <Route path="*" element={<Navigate to="/faculdade" replace />} />
    </Routes>
  );
}

function VisaoGeral({ dados }: { dados: DadosFaculdade }) {
  const [hoje] = useState(hojeISO);
  const [novaDisciplina, setNovaDisciplina] = useState(false);
  const [editando, setEditando] = useState<Avaliacao | null>(null);
  const ativas = dados.disciplinas.filter((d) => !d.arquivada);
  const arquivadas = dados.disciplinas.filter((d) => d.arquivada);
  const nomes = new Map(ativas.map((d) => [d.id, d.nome]));
  const entregas = proximasEntregas(dados.avaliacoes.filter((a) => nomes.has(a.disciplinaId)), hoje);

  return (
    <div className="pagina faculdade">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina titulo-solto">Faculdade</h1>
      </header>

      <div className="faculdade-corpo">
        {dados.disciplinas.length === 0 ? (
          <div className="faculdade-cartao faculdade-boas-vindas">
            <Droide tamanho={72} humor="feliz" />
            <div>
              <p className="faculdade-convite">Cadastre suas disciplinas para ver aulas, provas e médias juntas.</p>
              <p className="nota">Os horários das aulas e as datas de prova entram sozinhos no Calendário e na tela Hoje.</p>
              <Botao className="faculdade-comecar" onClick={() => setNovaDisciplina(true)}>Cadastrar disciplina</Botao>
            </div>
          </div>
        ) : (
          <>
            <section className="faculdade-cartao" aria-label="Próximas entregas">
              <h2 className="titulo titulo-secao">Próximas entregas</h2>
              {entregas.length ? (
                <ul className="faculdade-lista">
                  {entregas.map((a) => (
                    <li key={a.id}>
                      <button type="button" className="faculdade-item" onClick={() => setEditando(a)}>
                        <span className="faculdade-quando">
                          {a.atrasada ? <span className="faculdade-atrasada">Atrasada</span> : null}
                          {formatarDiaCurto(a.data)}{a.hora ? ` · ${a.hora}` : ''}
                        </span>
                        <span className="faculdade-texto">
                          <span className="faculdade-titulo">{NOME_DO_TIPO[a.tipo]}: {a.titulo}</span>
                          <span className="faculdade-sub">{nomes.get(a.disciplinaId)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="nota">Nenhuma entrega pendente.</p>
              )}
            </section>

            {ativas.length > 0 && (
              <section aria-label="Disciplinas" className="faculdade-disciplinas">
                {ativas.map((d) => <CartaoDisciplina key={d.id} disciplina={d} avaliacoes={dados.avaliacoes.filter((a) => a.disciplinaId === d.id)} />)}
              </section>
            )}

            {arquivadas.length > 0 && (
              <details className="faculdade-arquivadas">
                <summary>Arquivadas ({arquivadas.length})</summary>
                <ul>
                  {arquivadas.map((d) => <li key={d.id}><Link to={`/faculdade/${d.id}`}>{d.nome}</Link></li>)}
                </ul>
              </details>
            )}
          </>
        )}
      </div>

      <BotaoFlutuante texto="Nova disciplina" onClick={() => setNovaDisciplina(true)} />
      {novaDisciplina && <FolhaDisciplina onFechar={() => setNovaDisciplina(false)} />}
      {editando && <FolhaAvaliacao disciplinaId={editando.disciplinaId} avaliacao={editando} onFechar={() => setEditando(null)} />}
    </div>
  );
}

function CartaoDisciplina({ disciplina: d, avaliacoes }: { disciplina: Disciplina; avaliacoes: Avaliacao[] }) {
  const media = mediaAtual(avaliacoes);
  const situacao = situacaoDaMedia(media, d.mediaMinima);
  const restantes = faltasRestantes(d);
  return (
    <Link to={`/faculdade/${d.id}`} className="faculdade-cartao faculdade-disciplina">
      <span className="faculdade-disciplina-nome">{d.nome}</span>
      {d.professor && <span className="faculdade-sub">{d.professor}</span>}
      {d.horarios.length > 0 && <span className="faculdade-horarios-texto">{horariosOrdenados(d.horarios).map(textoDoHorario).join(' · ')}</span>}
      <span className="faculdade-numeros-linha">
        <span className={`faculdade-media faculdade-media-${situacao}`}>{media === null ? 'Sem notas ainda' : `Média ${formatarNota(media)}`}</span>
        <span className={restantes !== null && restantes < 0 ? 'faculdade-faltas-alerta' : undefined}>
          {d.limiteFaltas === undefined ? `${d.faltas} ${d.faltas === 1 ? 'falta' : 'faltas'}` : `${d.faltas} de ${d.limiteFaltas} faltas`}
        </span>
      </span>
    </Link>
  );
}
