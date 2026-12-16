import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarReais } from '../../../nucleo/dinheiro';
import { type Curso, NOME_DO_CERTIFICADO, type Projeto } from '../modelo';
import { formatarMinutos, progressoDoProjeto, proximoTopico } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { Barra, ChipArea, Etiqueta } from './pecas';
import { type DadosEstudos, nomeDaArea } from './usoEstudos';

const minutosDe = (d: DadosEstudos, f: (s: DadosEstudos['sessoes'][number]) => boolean) => d.sessoes.filter(f).reduce((t, s) => t + s.minutos, 0);

/** Cartão grande de curso: progresso, horas, certificado, valor e ações. */
export function CartaoCurso({ curso: c, dados, onRegistrar, onEditar, onLancar }: {
  curso: Curso; dados: DadosEstudos; onRegistrar: () => void; onEditar: () => void; onLancar: () => void;
}) {
  const { db } = useApp();
  const [mais, setMais] = useState(false);
  const min = minutosDe(dados, (s) => s.cursoId === c.id);
  const lancado = Boolean(c.movimentacaoId && dados.lancados.has(c.movimentacaoId));
  const mudar = (m: Partial<Curso>) => void repositorioEstudos(db).atualizar(c.id, m);
  return (
    <article className={`est-cartao est-curso est-curso-${c.status}`} aria-label={c.titulo}>
      <div className="est-curso-topo">
        <div className="est-curso-nome">
          <h3>{c.titulo}</h3>
          {c.plataforma && <p className="est-sub">{c.plataforma}{c.cargaHoras ? ` · ${c.cargaHoras}h` : ''}</p>}
        </div>
        <span className="est-curso-pct" aria-hidden="true">{c.progresso}%</span>
      </div>
      <Barra pct={c.progresso} rotulo={`Progresso de ${c.titulo}`} />
      <div className="est-linha-etiquetas">
        <ChipArea area={nomeDaArea(dados, c.areaId)} />
        {min > 0 && <Etiqueta tom="azul">{formatarMinutos(min)} estudadas</Etiqueta>}
        <Etiqueta tom={c.certificado === 'nao' ? 'cinza' : 'verde'}>{NOME_DO_CERTIFICADO[c.certificado]}</Etiqueta>
        {c.valor ? <Etiqueta tom="amarelo">{formatarReais(c.valor)}</Etiqueta> : null}
        {lancado && <Link to="/financas/movimentacoes" className="est-etiqueta est-tom-azul est-etiqueta-link">Nas Finanças ↗</Link>}
      </div>
      <div className="est-curso-acoes">
        {c.status === 'concluido'
          ? <span className="est-concluido">Concluído 🎓</span>
          : c.link
            ? <a href={c.link} target="_blank" rel="noopener noreferrer" className="botao botao-principal est-botao-link">Continuar</a>
            : <button type="button" className="botao botao-principal" onClick={onRegistrar}>Registrar sessão</button>}
        {c.link && c.status !== 'concluido' && <button type="button" className="est-mini" onClick={onRegistrar}>Registrar sessão</button>}
        <button type="button" className="est-mini" aria-expanded={mais} onClick={() => setMais((m) => !m)}>{mais ? 'Menos' : 'Mais ações'}</button>
      </div>
      {mais && (
        <div className="est-curso-mais">
          {c.status === 'ativo' && <button type="button" className="est-mini" onClick={() => mudar({ status: 'pausado' })}>Pausar</button>}
          {(c.status === 'pausado' || c.status === 'quero') && <button type="button" className="est-mini" onClick={() => mudar({ status: 'ativo' })}>{c.status === 'quero' ? 'Começar agora' : 'Retomar'}</button>}
          {c.status !== 'concluido' && <button type="button" className="est-mini" onClick={() => mudar({ status: 'concluido', progresso: 100 })}>Marcar como concluído</button>}
          {c.status === 'concluido' && <button type="button" className="est-mini" onClick={() => mudar({ status: 'ativo' })}>Reabrir</button>}
          {c.valor && !lancado ? <button type="button" className="est-mini" onClick={onLancar}>Lançar nas Finanças</button> : null}
          <Link to={`/estudos/biblioteca?curso=${c.id}`} className="est-mini">Ver recursos</Link>
          <button type="button" className="est-mini" onClick={onEditar}>Editar</button>
        </div>
      )}
    </article>
  );
}

/** Cartão de mini-projeto: modo, segmentos dos tópicos, próximo tópico e horas. */
export function CartaoProjeto({ projeto: p, dados }: { projeto: Projeto; dados: DadosEstudos }) {
  const { db } = useApp();
  const pct = progressoDoProjeto(p);
  const prox = proximoTopico(p);
  const min = minutosDe(dados, (s) => s.projetoId === p.id);
  return (
    <article className="est-cartao est-projeto" aria-label={p.titulo}>
      <div className="est-curso-topo">
        <div className="est-curso-nome">
          <Link to={`/estudos/projeto/${p.id}`} className="est-projeto-titulo">{p.titulo}</Link>
          {p.origem && <p className="est-sub">{p.origem}</p>}
        </div>
        <span className="est-curso-pct" aria-hidden="true">{pct}%</span>
      </div>
      <div className="est-segmentos" role="progressbar" aria-label={`Tópicos de ${p.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        {p.topicos.length ? p.topicos.map((t) => <span key={t.id} className={t.feito ? 'est-seg-feito' : ''} />) : <span />}
      </div>
      <div className="est-modo" role="radiogroup" aria-label={`Modo de ${p.titulo}`}>
        {(['sequencial', 'livre'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={p.modo === m} onClick={() => void repositorioEstudos(db).atualizar(p.id, { modo: m })}>
            {m === 'sequencial' ? 'Sequencial' : 'Livre'}
          </button>
        ))}
      </div>
      <p className="est-proximo">{prox ? <>Próximo: <strong>{prox.texto}</strong></> : p.topicos.length ? 'Todos os tópicos concluídos!' : 'Adicione os tópicos da ementa.'}</p>
      <div className="est-linha-etiquetas">
        <ChipArea area={nomeDaArea(dados, p.areaId)} />
        <Etiqueta>{p.topicos.filter((t) => t.feito).length} de {p.topicos.length} tópicos</Etiqueta>
        {min > 0 && <Etiqueta tom="azul">{formatarMinutos(min)}</Etiqueta>}
      </div>
    </article>
  );
}
