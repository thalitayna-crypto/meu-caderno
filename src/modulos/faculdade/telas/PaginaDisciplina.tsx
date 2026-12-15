import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type Avaliacao, NOME_DO_TIPO } from '../modelo';
import { faltasRestantes, formatarNota, mediaAtual, situacaoDaMedia } from '../regras';
import { repositoriosFaculdade } from '../repositorios';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { FolhaDisciplina } from './FolhaDisciplina';
import { type DadosFaculdade, horariosOrdenados, textoDoHorario } from './usoFaculdade';

const decimal = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function textoDasFaltas(restantes: number | null): string {
  if (restantes === null) return 'Sem limite definido.';
  if (restantes > 0) return `Pode faltar mais ${restantes}.`;
  if (restantes === 0) return 'No limite: nenhuma falta a mais.';
  return `Passou do limite em ${-restantes}.`;
}

/** Uma disciplina: média, faltas, horários e todas as avaliações. */
export function PaginaDisciplina({ dados }: { dados: DadosFaculdade }) {
  const { id } = useParams();
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [editandoDisciplina, setEditandoDisciplina] = useState(false);
  const [folhaAvaliacao, setFolhaAvaliacao] = useState<{ avaliacao?: Avaliacao } | null>(null);
  const d = dados.disciplinas.find((x) => x.id === id);
  if (!d) return <Navigate to="/faculdade" replace />;

  const avaliacoes = dados.avaliacoes.filter((a) => a.disciplinaId === d.id).sort((a, b) => a.data.localeCompare(b.data));
  const media = mediaAtual(avaliacoes);
  const situacao = situacaoDaMedia(media, d.mediaMinima);
  const restantes = faltasRestantes(d);
  const mudarFaltas = (delta: number) => void repositoriosFaculdade(db).disciplinas.atualizar(d.id, { faltas: Math.max(0, d.faltas + delta) });

  return (
    <div className="pagina faculdade">
      <header className="pagina-cabecalho faculdade-cabecalho">
        <Link to="/faculdade" className="faculdade-voltar">← Faculdade</Link>
        <h1 className="titulo titulo-pagina titulo-solto">{d.nome}</h1>
        {(d.professor || d.arquivada) && (
          <p className="faculdade-sub">{[d.professor, d.arquivada ? 'Arquivada' : null].filter(Boolean).join(' · ')}</p>
        )}
        <Botao variante="secundario" className="faculdade-editar" onClick={() => setEditandoDisciplina(true)}>Editar disciplina</Botao>
      </header>

      <div className="faculdade-corpo">
        <div className="faculdade-resumo">
          <section className="faculdade-cartao" aria-label="Média">
            <h2 className="faculdade-rotulo">Média</h2>
            <p className={`faculdade-numero faculdade-media-${situacao}`}>{media === null ? '—' : formatarNota(media)}</p>
            <p className="nota">
              {situacao === 'sem-notas'
                ? `Sem notas ainda. Para passar, ${formatarNota(d.mediaMinima)}.`
                : `${situacao === 'na-media' ? 'Na média' : 'Abaixo da média'}: para passar, ${formatarNota(d.mediaMinima)}.`}
            </p>
          </section>

          <section className="faculdade-cartao" aria-label="Faltas">
            <h2 className="faculdade-rotulo">Faltas</h2>
            <div className="faculdade-contador">
              <button type="button" className="faculdade-passo" aria-label="Tirar uma falta" disabled={d.faltas === 0} onClick={() => mudarFaltas(-1)}>−</button>
              <p className={`faculdade-numero${restantes !== null && restantes < 0 ? ' faculdade-faltas-alerta' : ''}`}>{d.faltas}</p>
              <button type="button" className="faculdade-passo" aria-label="Marcar uma falta" onClick={() => mudarFaltas(1)}>+</button>
            </div>
            <p className="nota" aria-live="polite">{textoDasFaltas(restantes)}</p>
          </section>

          <section className="faculdade-cartao" aria-label="Horários">
            <h2 className="faculdade-rotulo">Horários</h2>
            {d.horarios.length ? (
              <ul className="faculdade-horarios-lista">
                {horariosOrdenados(d.horarios).map((h, i) => <li key={i}>{h.sala ? `${textoDoHorario(h)} · ${h.sala}` : textoDoHorario(h)}</li>)}
              </ul>
            ) : <p className="nota">Sem horários cadastrados.</p>}
          </section>
        </div>

        <section className="faculdade-cartao" aria-label="Avaliações">
          <h2 className="titulo titulo-secao">Provas e entregas</h2>
          {avaliacoes.length ? (
            <ul className="faculdade-lista">
              {avaliacoes.map((a) => {
                const pendente = a.nota === undefined && !a.entregue;
                return (
                  <li key={a.id}>
                    <button type="button" className="faculdade-item" onClick={() => setFolhaAvaliacao({ avaliacao: a })}>
                      <span className="faculdade-quando">
                        {pendente && a.data < hoje ? <span className="faculdade-atrasada">Atrasada</span> : null}
                        {formatarDiaCurto(a.data)}{a.hora ? ` · ${a.hora}` : ''}
                      </span>
                      <span className="faculdade-texto">
                        <span className="faculdade-titulo">{NOME_DO_TIPO[a.tipo]}: {a.titulo}</span>
                        <span className="faculdade-sub">Peso {decimal(a.peso)}{a.entregue && a.nota === undefined ? ' · entregue' : ''}</span>
                      </span>
                      <span className="faculdade-nota">{a.nota === undefined ? 'sem nota' : `${decimal(a.nota)} / ${decimal(a.notaMaxima)}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="nota">Nenhuma prova ou entrega ainda.</p>}
        </section>
      </div>

      <BotaoFlutuante texto="Nova avaliação" onClick={() => setFolhaAvaliacao({})} />
      {editandoDisciplina && <FolhaDisciplina disciplina={d} onFechar={() => setEditandoDisciplina(false)} />}
      {folhaAvaliacao && <FolhaAvaliacao disciplinaId={d.id} avaliacao={folhaAvaliacao.avaliacao} onFechar={() => setFolhaAvaliacao(null)} />}
    </div>
  );
}
