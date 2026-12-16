import { useState } from 'react';
import { Link } from 'react-router';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type Avaliacao, type Disciplina, NOME_DA_AREA, NOME_DA_MODALIDADE } from '../modelo';
import { type SituacaoDaDisciplina, corDaDisciplina, faltasRestantes, formatarNota, mediaAtual, perigoDeFaltas, situacaoDaDisciplina, situacaoDaMedia } from '../regras';
import { FolhaDisciplina } from './FolhaDisciplina';
import { Barra, Etiqueta, Vazio } from './pecas';
import { type DadosFaculdade, horariosOrdenados, separar, textoDoHorario } from './usoFaculdade';

const SITUACAO: Record<SituacaoDaDisciplina, { texto: string; tom: 'verde' | 'amarelo' | 'vermelho' | 'neutro' }> = {
  'em-dia': { texto: 'Em dia', tom: 'verde' },
  atencao: { texto: 'Atenção', tom: 'amarelo' },
  atrasada: { texto: 'Atrasada', tom: 'vermelho' },
  concluida: { texto: 'Concluída', tom: 'neutro' },
};

/** Todas as disciplinas em cartões, com a cor de cada uma; as concluídas ficam recolhidas. */
export function AbaDisciplinas({ dados }: { dados: DadosFaculdade }) {
  const [hoje] = useState(hojeISO);
  const [nova, setNova] = useState(false);
  const { ativas, concluidas } = separar(dados);
  const daDisciplina = (id: string) => dados.avaliacoes.filter((a) => a.disciplinaId === id);

  return (
    <div className="faculdade-corpo">
      {ativas.length ? (
        <section aria-label="Disciplinas" className="faculdade-disciplinas">
          {ativas.map((d) => <CartaoDisciplina key={d.id} disciplina={d} avaliacoes={daDisciplina(d.id)} hoje={hoje} />)}
        </section>
      ) : (
        <div className="faculdade-cartao">
          <Vazio texto="Nenhuma disciplina em curso. Que tal cadastrar a primeira?" acao="Nova disciplina" onAcao={() => setNova(true)} />
        </div>
      )}

      {concluidas.length > 0 && (
        <details className="faculdade-arquivadas">
          <summary>Concluídas ({concluidas.length})</summary>
          <ul>
            {concluidas.map((d) => {
              const media = mediaAtual(daDisciplina(d.id));
              return <li key={d.id}><Link to={`/faculdade/${d.id}`}>{d.nome}</Link>{media !== null && <span className="faculdade-sub"> · média {formatarNota(media)}</span>}</li>;
            })}
          </ul>
        </details>
      )}

      <BotaoFlutuante texto="Nova disciplina" onClick={() => setNova(true)} />
      {nova && <FolhaDisciplina disciplinas={dados.disciplinas} onFechar={() => setNova(false)} />}
    </div>
  );
}

function CartaoDisciplina({ disciplina: d, avaliacoes, hoje }: { disciplina: Disciplina; avaliacoes: Avaliacao[]; hoje: string }) {
  const media = mediaAtual(avaliacoes);
  const situacao = situacaoDaDisciplina(d, avaliacoes, hoje);
  const restantes = faltasRestantes(d);
  const cor = corDaDisciplina(d);
  return (
    <Link to={`/faculdade/${d.id}`} className="faculdade-cartao faculdade-disciplina" style={{ ['--cor-disciplina' as string]: cor }}>
      <span className="fac-cartao-cabeca">
        <span className="faculdade-disciplina-nome">{d.nome}</span>
        <Etiqueta tom={SITUACAO[situacao].tom}>{SITUACAO[situacao].texto}</Etiqueta>
      </span>
      {d.professor && <span className="faculdade-sub">{d.professor}</span>}
      <span className="fac-item-etiquetas">
        {d.modalidade && d.modalidade !== 'presencial' && <Etiqueta tom="cereja">{NOME_DA_MODALIDADE[d.modalidade]}</Etiqueta>}
        {d.area && <Etiqueta>{NOME_DA_AREA[d.area]}</Etiqueta>}
      </span>
      {d.horarios.length > 0 && <span className="faculdade-horarios-texto">{horariosOrdenados(d.horarios).map(textoDoHorario).join(' · ')}</span>}
      {d.conteudoTotal ? (
        <span className="fac-conteudo">
          <Barra fracao={(d.conteudoFeito ?? 0) / d.conteudoTotal} cor={cor} rotulo={`Conteúdo de ${d.nome}`} />
          <span className="faculdade-sub">Conteúdo: {d.conteudoFeito ?? 0} de {d.conteudoTotal}</span>
        </span>
      ) : null}
      <span className="faculdade-numeros-linha">
        <span className={`faculdade-media faculdade-media-${situacaoDaMedia(media, d.mediaMinima)}`}>{media === null ? 'Sem notas ainda' : `Média ${formatarNota(media)}`}</span>
        <span className={(restantes !== null && restantes < 0) || perigoDeFaltas(d) ? 'faculdade-faltas-alerta' : undefined}>
          {d.limiteFaltas === undefined ? `${d.faltas} ${d.faltas === 1 ? 'falta' : 'faltas'}` : `${d.faltas} de ${d.limiteFaltas} faltas`}
        </span>
      </span>
    </Link>
  );
}
