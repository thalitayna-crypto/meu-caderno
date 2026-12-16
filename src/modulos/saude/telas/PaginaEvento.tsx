import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useApp, useConsulta } from '../../../estado';
import { formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { NOME_DA_CATEGORIA } from '../modelo';
import { nomeDoEvento, textoQuando } from '../regras';
import { repositorioSaude } from '../repositorios';
import { useAcoesSaude } from './contexto';
import { FolhaEvento } from './FolhaEvento';
import { ModoConsulta } from './ModoConsulta';
import { Estrelas, Etiqueta, IconeEvento } from './pecas';
import { type DadosSaude, medicoDe } from './usoSaude';

/** Uma consulta ou exame: antes (preparo e perguntas), durante (modo consulta) e depois (notas e estrelas). */
export function PaginaEvento({ dados }: { dados: DadosSaude }) {
  const { id } = useParams();
  const { db } = useApp();
  const { reagir } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [editar, setEditar] = useState(false);
  const [modo, setModo] = useState(false);
  const [novo, setNovo] = useState('');
  const e = dados.eventos.find((x) => x.id === id);
  const noBanco = useConsulta(async () => ({ existe: Boolean(id && (await repositorioSaude(db).obter(id))) }), [db, id]);
  if (!e) return noBanco && !noBanco.existe ? <Navigate to="/saude/agenda" replace /> : null;
  const m = medicoDe(dados, e.medicoId);
  const repo = repositorioSaude(db);
  const adicionar = () => {
    if (!novo.trim()) return;
    void repo.atualizar(e.id, { checklist: [...e.checklist, { id: crypto.randomUUID(), texto: novo.trim(), feito: false }] });
    setNovo('');
  };
  const rotina = dados.rotinas.find((r) => r.id === e.rotinaId);

  return (
    <article className="sau-pagina">
      <Link to="/saude/agenda" className="sau-voltar">← Consultas e exames</Link>
      <header className="sau-evento-cabeca">
        <IconeEvento categoria={e.categoria} />
        <div>
          <h2 className="sau-h2">{nomeDoEvento(e, dados.medicos)}</h2>
          <p className="sau-evento-quando">{formatarDiaLongo(e.dia)}{e.hora ? `, ${e.hora}` : ''} <span className="sau-sub">({textoQuando(e.dia, hoje)})</span></p>
          <div className="sau-linha-etiquetas">
            <Etiqueta tom="azul">{NOME_DA_CATEGORIA[e.categoria]}</Etiqueta>
            {e.status === 'realizado' && <Etiqueta tom="teal">Realizada</Etiqueta>}
            {e.status === 'cancelado' && <Etiqueta tom="laranja">Cancelada</Etiqueta>}
            {e.status === 'agendado' && e.dia < hoje && <Etiqueta tom="amarelo">Como foi?</Etiqueta>}
            {rotina && <Etiqueta>Rotina: {rotina.nome}</Etiqueta>}
          </div>
        </div>
      </header>

      <dl className="sau-dados">
        {m && <div><dt>Médico</dt><dd><Link to={`/saude/medico/${m.id}`} className="sau-link-texto">{m.nome}</Link> · {m.especialidade}</dd></div>}
        {(e.local || m?.unidade) && <div><dt>Onde</dt><dd><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.local || m!.unidade!)}`} target="_blank" rel="noopener noreferrer" className="sau-link-texto">{e.local || m?.unidade} ↗</a></dd></div>}
        {e.preparo && <div><dt>Preparo</dt><dd className="sau-preparo">{e.preparo}</dd></div>}
      </dl>

      {e.status === 'agendado' && (
        <div className="sau-chamada">
          <div>
            <strong>Na hora da consulta</strong>
            <span>Uma tela calma, só com o seu checklist para ir marcando e anotando.</span>
          </div>
          <Botao onClick={() => setModo(true)}>Estou na consulta</Botao>
        </div>
      )}

      {e.status === 'realizado' && (e.avaliacao || e.notas) && (
        <section className="sau-cartao sau-resumo-final" aria-label="Como foi">
          {e.avaliacao ? <Estrelas valor={e.avaliacao} tamanho={22} /> : null}
          {e.notas && <p className="sau-texto">{e.notas}</p>}
        </section>
      )}

      <section aria-labelledby="sau-check">
        <h3 id="sau-check" className="titulo titulo-secao">{e.status === 'realizado' ? 'Checklist da consulta' : 'Para levar e perguntar'}</h3>
        {e.checklist.length === 0 && <p className="nota">Nenhum item.</p>}
        <ul className="sau-checklist">
          {e.checklist.map((i) => (
            <li key={i.id} className={i.feito ? 'sau-check-feito' : ''}>
              <label><input type="checkbox" checked={i.feito} onChange={(ev) => void repo.atualizar(e.id, { checklist: e.checklist.map((x) => (x.id === i.id ? { ...x, feito: ev.target.checked } : x)) })} />{i.texto}</label>
              {i.nota && <p className="sau-check-nota">{i.nota}</p>}
              {e.status === 'agendado' && (
                <button type="button" className="sau-icone" aria-label={`Remover ${i.texto}`} onClick={() => void repo.atualizar(e.id, { checklist: e.checklist.filter((x) => x.id !== i.id) })}>×</button>
              )}
            </li>
          ))}
        </ul>
        {e.status === 'agendado' && (
          <div className="sau-adicionar">
            <input type="text" aria-label="Nova pergunta ou item" maxLength={200} placeholder="Ex.: perguntar sobre a dor no joelho" value={novo}
              onChange={(ev) => setNovo(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); adicionar(); } }} />
            <Botao variante="secundario" onClick={adicionar}>Adicionar</Botao>
          </div>
        )}
      </section>

      <div className="acoes">
        {e.status === 'agendado' && <Botao variante="secundario" onClick={() => void repo.atualizar(e.id, { status: 'cancelado' })}>Foi cancelada</Botao>}
        {e.status !== 'agendado' && <Botao variante="secundario" onClick={() => void repo.atualizar(e.id, { status: 'agendado' })}>Reabrir</Botao>}
        {e.status === 'realizado' && <Botao variante="secundario" onClick={() => setModo(true)}>Editar notas e estrelas</Botao>}
        <Botao variante="secundario" onClick={() => setEditar(true)}>Editar dados</Botao>
      </div>

      {modo && (
        <ModoConsulta evento={e} nomeMedico={m?.nome} onSair={() => setModo(false)}
          onFinalizado={(estrelas) => {
            setModo(false);
            reagir(estrelas
              ? { texto: `Anotado. ${estrelas} ${estrelas === 1 ? 'estrela' : 'estrelas'}${m ? ` para ${m.nome}` : ''}. Vou lembrar dessa avaliação.`, humor: estrelas >= 4 ? 'feliz' : 'tranquilo' }
              : { texto: 'Anotado no seu histórico. Cuide-se!', humor: 'feliz' });
          }} />
      )}
      {editar && <FolhaEvento dados={dados} evento={e} onFechar={() => setEditar(false)} />}
    </article>
  );
}
