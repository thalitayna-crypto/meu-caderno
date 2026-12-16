import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import type { CategoriaNota, Crianca, Nota, PerfilTrabalho } from '../modelo';
import { salvarCrianca } from '../repositorios';
import { FolhaItem } from './FolhaItem';
import { Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

const AVISO_PRIVACIDADE = 'Use só o primeiro nome ou um apelido e anote apenas o que ajuda no dia a dia. Fica no seu aparelho e no seu Dropbox, não vai para a escola nem para ninguém.';

/** Perfil da criança acompanhada, estratégias que funcionam e ideias de atividades e recursos. */
export function AbaCrianca({ dados, perfil }: { dados: DadosTrabalho; perfil: PerfilTrabalho }) {
  const [editando, setEditando] = useState(false);
  const [nota, setNota] = useState<{ categoria: CategoriaNota; item?: Nota } | null>(null);
  const c = dados.crianca;
  const notas = (cat: CategoriaNota) => doTipo(dados.itens, 'nota').filter((n) => n.categoria === cat).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  const secao = (cat: CategoriaNota, titulo: string, novo: string, vazio: string) => {
    const lista = notas(cat);
    return (
      <section className="trab-cartao" aria-label={titulo}>
        <div className="trab-cartao-cabeca">
          <h2 className="titulo titulo-secao">{titulo}</h2>
          <button type="button" className="trab-link" onClick={() => setNota({ categoria: cat })}>{novo}</button>
        </div>
        {lista.length ? (
          <ul className="trab-lista">
            {lista.map((n) => (
              <li key={n.id} className="trab-item">
                <button type="button" className="trab-item-corpo" onClick={() => setNota({ categoria: cat, item: n })}>
                  <span className="trab-item-titulo">{n.titulo}</span>
                  {n.texto && <span className="trab-nota-texto">{n.texto}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="nota">{vazio}</p>}
      </section>
    );
  };

  return (
    <div className="trab-corpo">
      <section className="trab-cartao trab-ficha-cartao" aria-label="Perfil da criança">
        {c ? (
          <>
            <div className="trab-cartao-cabeca">
              <h2 className="titulo titulo-secao">{c.nome}{c.turma && <span className="nota"> · {c.turma}</span>}</h2>
              <button type="button" className="trab-link" onClick={() => setEditando(true)}>Editar</button>
            </div>
            <dl className="trab-ficha">
              {c.necessidades && <><dt>Necessidades principais</dt><dd>{c.necessidades}</dd></>}
              {c.preferencias && <><dt>Gosta de</dt><dd>{c.preferencias}</dd></>}
              {c.gatilhos && <><dt>Cuidado com</dt><dd>{c.gatilhos}</dd></>}
            </dl>
          </>
        ) : (
          <Vazio texto="Anote o essencial sobre a criança que você acompanha: turma, necessidades, do que gosta e o que a deixa desconfortável." acao="Criar perfil da criança" onAcao={() => setEditando(true)} />
        )}
        <p className="nota trab-privacidade">{AVISO_PRIVACIDADE}</p>
      </section>

      {secao('estrategia', 'Estratégias que funcionam', 'Nova estratégia', 'O que acalma, o que ajuda a participar, como fazer as transições…')}
      {secao('ideia', 'Atividades e recursos', 'Nova ideia', 'Ideias de atividades adaptadas, materiais e recursos de apoio.')}

      {editando && <FolhaCrianca crianca={c} turmaExemplo={perfil.setor === 'infantil' ? 'Ex.: Infantil 4 B' : 'Ex.: 2º ano A'} onFechar={() => setEditando(false)} />}
      {nota && <FolhaItem tipo="nota" item={nota.item} categorias={[nota.categoria]} predefinido={{ categoria: nota.categoria }} onFechar={() => setNota(null)} />}
    </div>
  );
}

function FolhaCrianca({ crianca, turmaExemplo, onFechar }: { crianca?: Crianca; turmaExemplo: string; onFechar: () => void }) {
  const { db } = useApp();
  const base = useId();
  const [v, setV] = useState({
    nome: crianca?.nome ?? '', turma: crianca?.turma ?? '', necessidades: crianca?.necessidades ?? '',
    preferencias: crianca?.preferencias ?? '', gatilhos: crianca?.gatilhos ?? '',
  });
  const [erro, setErro] = useState(false);
  const campo = (chave: keyof typeof v, rotulo: string, area = false, dica?: string) => (
    <div className="campo">
      <label htmlFor={`${base}-${chave}`}>{rotulo}</label>
      {area
        ? <textarea id={`${base}-${chave}`} rows={2} maxLength={2000} value={v[chave]} placeholder={dica} onChange={(e) => setV({ ...v, [chave]: e.target.value })} />
        : <input id={`${base}-${chave}`} type="text" maxLength={60} autoComplete="off" value={v[chave]} placeholder={dica} aria-invalid={chave === 'nome' && erro ? true : undefined} onChange={(e) => setV({ ...v, [chave]: e.target.value })} />}
    </div>
  );
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!v.nome.trim()) { setErro(true); return; }
    const limpo = (t: string) => t.trim() || undefined;
    await salvarCrianca(db, { nome: v.nome.trim(), turma: limpo(v.turma), necessidades: limpo(v.necessidades), preferencias: limpo(v.preferencias), gatilhos: limpo(v.gatilhos) });
    onFechar();
  };
  return (
    <Folha titulo="Perfil da criança" onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        {campo('nome', 'Primeiro nome ou apelido', false)}
        {campo('turma', 'Turma (opcional)', false, turmaExemplo)}
        {campo('necessidades', 'Necessidades principais (opcional)', true)}
        {campo('preferencias', 'Do que gosta (opcional)', true, 'Brinquedos, músicas, atividades')}
        {campo('gatilhos', 'O que deixa desconfortável (opcional)', true, 'Barulho, mudanças de rotina…')}
        {erro && <p className="aviso" role="alert">Preencha o primeiro nome ou um apelido.</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit">Salvar</Botao>
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
