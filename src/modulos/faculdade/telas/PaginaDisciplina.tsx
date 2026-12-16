import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type Avaliacao, type DadosAvaliacao, NOME_DA_AREA, NOME_DA_MODALIDADE } from '../modelo';
import { corDaDisciplina, faltasRestantes, formatarNota, mediaAtual, notaNecessaria, pendente, perigoDeFaltas, situacaoDaMedia, slotsDoAva } from '../regras';
import { repositoriosFaculdade } from '../repositorios';
import { alternarEntrega } from './acoes';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { FolhaDisciplina } from './FolhaDisciplina';
import { Barra, Etiqueta, ItemAvaliacao } from './pecas';
import { type DadosFaculdade, decimal, horariosOrdenados, textoDoHorario } from './usoFaculdade';

/** Calculadora de média: quanto precisa nas avaliações que faltam. */
function textoDaNecessaria(precisa: number | null, temNotas: boolean): string | null {
  if (precisa === null) return temNotas ? null : 'Cadastre as provas e trabalhos com peso para ver quanto precisa tirar.';
  if (precisa <= 0) return 'Média garantida, mesmo tirando zero no que falta.';
  if (precisa > 10) return 'Não dá mais para chegar à média só com o que falta. Vale conversar com o professor.';
  return `Para passar, precisa de ${formatarNota(precisa)} (de 10) em cada avaliação que falta.`;
}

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
  const [folhaAvaliacao, setFolhaAvaliacao] = useState<{ avaliacao?: Avaliacao; predefinido?: Partial<DadosAvaliacao> } | null>(null);
  const d = dados.disciplinas.find((x) => x.id === id);
  if (!d) return <Navigate to="/faculdade" replace />;

  const avaliacoes = dados.avaliacoes.filter((a) => a.disciplinaId === d.id).sort((a, b) => a.data.localeCompare(b.data));
  const media = mediaAtual(avaliacoes);
  const situacao = situacaoDaMedia(media, d.mediaMinima);
  const restantes = faltasRestantes(d);
  const precisa = notaNecessaria(avaliacoes, d.mediaMinima);
  const necessaria = textoDaNecessaria(precisa, media !== null);
  const perigo = perigoDeFaltas(d);
  const slots = slotsDoAva(d, avaliacoes);
  const cor = corDaDisciplina(d);
  const mudarFaltas = (delta: number) => void repositoriosFaculdade(db).disciplinas.atualizar(d.id, { faltas: Math.max(0, d.faltas + delta) });
  const mudarConteudo = (delta: number) => void repositoriosFaculdade(db).disciplinas.atualizar(d.id, {
    conteudoFeito: Math.max(0, Math.min(d.conteudoTotal ?? 0, (d.conteudoFeito ?? 0) + delta)),
  });

  return (
    <div className="pagina faculdade">
      <header className="pagina-cabecalho faculdade-cabecalho" style={{ ['--cor-disciplina' as string]: cor }}>
        <Link to="/faculdade/disciplinas" className="faculdade-voltar">← Faculdade</Link>
        <h1 className="titulo titulo-pagina titulo-solto">{d.nome}</h1>
        {(d.professor || d.arquivada) && (
          <p className="faculdade-sub">{[d.professor, d.arquivada ? 'Concluída' : null].filter(Boolean).join(' · ')}</p>
        )}
        {(d.modalidade || d.area) && (
          <p className="fac-item-etiquetas">
            {d.modalidade && <Etiqueta tom="cereja">{NOME_DA_MODALIDADE[d.modalidade]}</Etiqueta>}
            {d.area && <Etiqueta>{NOME_DA_AREA[d.area]}</Etiqueta>}
          </p>
        )}
        <div className="fac-cabeca-acoes">
          <Botao variante="secundario" className="faculdade-editar" onClick={() => setEditandoDisciplina(true)}>Editar disciplina</Botao>
          {d.link && <a className="botao botao-secundario faculdade-editar" href={d.link} target="_blank" rel="noopener noreferrer">Abrir sala virtual</a>}
        </div>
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
            {necessaria && <p className={`fac-calculadora${precisa !== null && precisa > 10 ? ' faculdade-media-abaixo' : ''}`}>{necessaria}</p>}
          </section>

          <section className="faculdade-cartao" aria-label="Faltas">
            <h2 className="faculdade-rotulo">Faltas</h2>
            <div className="faculdade-contador">
              <button type="button" className="faculdade-passo" aria-label="Tirar uma falta" disabled={d.faltas === 0} onClick={() => mudarFaltas(-1)}>−</button>
              <p className={`faculdade-numero${perigo ? ' faculdade-faltas-alerta' : ''}`}>{d.faltas}</p>
              <button type="button" className="faculdade-passo" aria-label="Marcar uma falta" onClick={() => mudarFaltas(1)}>+</button>
            </div>
            <p className={`nota${perigo ? ' fac-alerta' : ''}`} aria-live="polite">{perigo && restantes !== null && restantes >= 0 ? 'Cuidado: ' : ''}{textoDasFaltas(restantes)}</p>
          </section>

          {d.conteudoTotal ? (
            <section className="faculdade-cartao" aria-label="Conteúdo">
              <h2 className="faculdade-rotulo">Conteúdo</h2>
              <div className="faculdade-contador">
                <button type="button" className="faculdade-passo" aria-label="Voltar um capítulo" disabled={!d.conteudoFeito} onClick={() => mudarConteudo(-1)}>−</button>
                <p className="faculdade-numero">{d.conteudoFeito ?? 0}<span className="fac-de"> de {d.conteudoTotal}</span></p>
                <button type="button" className="faculdade-passo" aria-label="Concluir um capítulo" disabled={(d.conteudoFeito ?? 0) >= d.conteudoTotal} onClick={() => mudarConteudo(1)}>+</button>
              </div>
              <Barra fracao={(d.conteudoFeito ?? 0) / d.conteudoTotal} cor={cor} rotulo="Conteúdo visto" />
            </section>
          ) : null}

          <section className="faculdade-cartao" aria-label="Horários">
            <h2 className="faculdade-rotulo">Horários</h2>
            {d.horarios.length ? (
              <ul className="faculdade-horarios-lista">
                {horariosOrdenados(d.horarios).map((h, i) => <li key={i}>{h.sala ? `${textoDoHorario(h)} · ${h.sala}` : textoDoHorario(h)}</li>)}
              </ul>
            ) : <p className="nota">Sem horários cadastrados.</p>}
          </section>
        </div>

        {slots.length > 0 && (
          <section className="faculdade-cartao" aria-label="Questionários do AVA">
            <h2 className="titulo titulo-secao">{d.modalidade === 'online' ? 'Questionários do AVA e AV2' : 'Questionários do AVA'}</h2>
            <p className="nota">
              {d.modalidade === 'online'
                ? 'Na DOL: 4 questionários e a prova AV2. Defina os prazos para eles aparecerem no Calendário.'
                : 'Dois questionários de 1 ponto cada, que somam direto na média. Defina os prazos para eles aparecerem no Calendário.'}
            </p>
            <ul className="fac-slots">
              {slots.map((s) => {
                const a = s.avaliacao;
                return (
                  <li key={s.titulo} className={a && !pendente(a) ? 'fac-slot-feito' : undefined}>
                    <span className="fac-slot-nome">{s.titulo}</span>
                    <span className="faculdade-sub">
                      {!a ? 'Sem prazo' : a.nota !== undefined ? `Nota ${decimal(a.nota)} de ${decimal(a.notaMaxima)}` : pendente(a) ? `Até ${formatarDiaCurto(a.data)}${a.hora ? ` · ${a.hora}` : ''}` : 'Feito'}
                    </span>
                    <button type="button" className="fac-link" onClick={() => setFolhaAvaliacao(a ? { avaliacao: a } : { predefinido: s.predefinido })}>
                      {a ? `Abrir ${s.titulo}` : `Definir prazo do ${s.titulo}`}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="faculdade-cartao" aria-label="Avaliações">
          <h2 className="titulo titulo-secao">Provas e entregas</h2>
          {avaliacoes.length ? (
            <ul className="fac-lista">
              {avaliacoes.map((a) => (
                <ItemAvaliacao key={a.id} a={a} disciplina={d} hoje={hoje} mostrarNota onAbrir={() => setFolhaAvaliacao({ avaliacao: a })}
                  onAlternar={a.tipo === 'prova' ? undefined : () => void alternarEntrega(db, a)} />
              ))}
            </ul>
          ) : <p className="nota">Nenhuma prova ou entrega ainda.</p>}
        </section>
      </div>

      <BotaoFlutuante texto="Nova avaliação" onClick={() => setFolhaAvaliacao({})} />
      {editandoDisciplina && <FolhaDisciplina disciplina={d} disciplinas={dados.disciplinas} onFechar={() => setEditandoDisciplina(false)} />}
      {folhaAvaliacao && <FolhaAvaliacao disciplinaId={d.id} avaliacao={folhaAvaliacao.avaliacao} predefinido={folhaAvaliacao.predefinido} onFechar={() => setFolhaAvaliacao(null)} />}
    </div>
  );
}
