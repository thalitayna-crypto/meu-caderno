import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useApp, useConsulta } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { NOME_DO_FORMATO, NOME_DO_STATUS_PROJETO, type Topico } from '../modelo';
import { bloqueado, formatarMinutos, progressoDoProjeto, proximoTopico } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { useAcoesEstudos } from './contexto';
import { FolhaProjeto } from './FolhaProjeto';
import { FolhaRecurso } from './FolhaRecurso';
import { Anel, Check, ChipArea, Etiqueta, IconeFormato } from './pecas';
import { type DadosEstudos, nomeDaArea, usePeriodos } from './usoEstudos';

/** Um mini-projeto: tópicos (com trava no modo sequencial), recursos e horas. */
export function PaginaProjeto({ dados }: { dados: DadosEstudos }) {
  const { id } = useParams();
  const { db } = useApp();
  const per = usePeriodos();
  const { registrar, reagir } = useAcoesEstudos();
  const [editar, setEditar] = useState(false);
  const [recurso, setRecurso] = useState(false);
  const [novo, setNovo] = useState('');
  const p = dados.projetos.find((x) => x.id === id);
  const noBanco = useConsulta(async () => ({ existe: Boolean(id && (await repositorioEstudos(db).obter(id))) }), [db, id]);
  if (!p) return noBanco && !noBanco.existe ? <Navigate to="/estudos/faculdade" replace /> : null;

  const repo = repositorioEstudos(db);
  const salvarTopicos = (topicos: Topico[]) => void repo.atualizar(p.id, { topicos });
  const alternar = (i: number) => {
    const t = p.topicos[i];
    const lista = p.topicos.map((x, j) => (j === i ? { ...x, feito: !x.feito, feitoEm: x.feito ? undefined : per.hoje } : x));
    salvarTopicos(lista);
    if (!t.feito && lista.every((x) => x.feito)) reagir({ texto: `Você terminou “${p.titulo}”! Diploma da faculdade particular 🎓`, humor: 'orgulhoso', festa: true });
  };
  const mover = (i: number, d: -1 | 1) => {
    const l = [...p.topicos];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    salvarTopicos(l);
  };
  const adicionar = () => {
    if (!novo.trim()) return;
    salvarTopicos([...p.topicos, { id: crypto.randomUUID(), texto: novo.trim(), feito: false }]);
    setNovo('');
  };
  const pct = progressoDoProjeto(p);
  const prox = proximoTopico(p);
  const minutos = dados.sessoes.filter((s) => s.projetoId === p.id).reduce((t, s) => t + s.minutos, 0);
  const recursos = dados.recursos.filter((r) => r.projetoId === p.id);

  return (
    <article className="est-projeto-pagina">
      <Link to="/estudos/faculdade" className="est-voltar">← Faculdade particular</Link>
      <header className="est-projeto-cabeca">
        <Anel pct={pct} tamanho={96} rotulo={`Progresso de ${p.titulo}`}><strong>{pct}%</strong></Anel>
        <div>
          <h2 className="est-projeto-h">{p.titulo}</h2>
          {p.origem && <p className="est-sub">Ementa: {p.origem}</p>}
          <div className="est-linha-etiquetas">
            <ChipArea area={nomeDaArea(dados, p.areaId)} />
            <Etiqueta tom={p.modo === 'sequencial' ? 'azul' : 'amarelo'}>{p.modo === 'sequencial' ? 'Sequencial' : 'Livre'}</Etiqueta>
            <Etiqueta>{NOME_DO_STATUS_PROJETO[p.status]}</Etiqueta>
            {minutos > 0 && <Etiqueta tom="verde">{formatarMinutos(minutos)}</Etiqueta>}
          </div>
        </div>
      </header>
      <div className="acoes">
        <Botao onClick={() => registrar({ projetoId: p.id })}>Registrar estudo</Botao>
        <Botao variante="secundario" onClick={() => setEditar(true)}>Editar</Botao>
      </div>
      {prox && <p className="est-proximo est-proximo-destaque">Próximo tópico: <strong>{prox.texto}</strong></p>}

      <section aria-labelledby="est-topicos">
        <h3 id="est-topicos" className="titulo titulo-secao">Tópicos</h3>
        {p.topicos.length === 0 && <p className="nota">Nenhum tópico ainda. Adicione abaixo.</p>}
        <ol className="est-topicos">
          {p.topicos.map((t, i) => {
            const trava = bloqueado(p, i);
            return (
              <li key={t.id} className={`${t.feito ? 'est-topico-feito' : ''}${trava ? ' est-topico-travado' : ''}${prox?.id === t.id ? ' est-topico-atual' : ''}`}>
                <Check feito={t.feito} rotulo={t.texto} travado={trava} onClick={() => alternar(i)} />
                <span className="est-topico-texto">{t.texto}</span>
                <span className="est-topico-mover">
                  <button type="button" className="est-icone" aria-label={`Subir ${t.texto}`} disabled={i === 0} onClick={() => mover(i, -1)}>↑</button>
                  <button type="button" className="est-icone" aria-label={`Descer ${t.texto}`} disabled={i === p.topicos.length - 1} onClick={() => mover(i, 1)}>↓</button>
                  <button type="button" className="est-icone" aria-label={`Remover ${t.texto}`} onClick={() => salvarTopicos(p.topicos.filter((x) => x.id !== t.id))}>×</button>
                </span>
              </li>
            );
          })}
        </ol>
        <div className="est-adicionar-linha">
          <input type="text" aria-label="Novo tópico" maxLength={200} placeholder="Novo tópico" value={novo}
            onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }} />
          <Botao variante="secundario" onClick={adicionar}>Adicionar</Botao>
        </div>
      </section>

      <section aria-labelledby="est-rec">
        <div className="est-secao-topo">
          <h3 id="est-rec" className="titulo titulo-secao">Recursos</h3>
          <button type="button" className="est-link" onClick={() => setRecurso(true)}>Adicionar recurso</button>
        </div>
        {recursos.length === 0 ? <p className="nota">Vídeos, textos, pastas do Drive… tudo deste projeto fica aqui.</p> : (
          <ul className="est-recursos">
            {recursos.map((r) => (
              <li key={r.id}>
                <span className={`est-recurso-icone est-fmt-${r.formato}`}><IconeFormato formato={r.formato} /></span>
                {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.titulo}</a> : <span>{r.titulo}</span>}
                <span className="est-sub">{NOME_DO_FORMATO[r.formato]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {p.notas && <section><h3 className="titulo titulo-secao">Anotações</h3><p className="est-notas">{p.notas}</p></section>}
      {editar && <FolhaProjeto dados={dados} projeto={p} onFechar={() => setEditar(false)} />}
      {recurso && <FolhaRecurso dados={dados} predefinido={{ projetoId: p.id, areaId: p.areaId }} onFechar={() => setRecurso(false)} />}
    </article>
  );
}
