import { type FormEvent, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import type { RegistroBase } from '../../../nucleo/banco/tipos';
import { formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { type Anotacao, TAGS, TAGS_GERAIS } from '../modelo';
import { repositorioEstagio } from '../repositorios';
import { useAcoesEstagio } from './contexto';
import { Vazio } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

const sem = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');

/** Diário de campo (o dia a dia no estágio) ou Anotações (orientações, lembretes, dúvidas): anotar rápido, com tags, e separar o que vai para o relatório. */
export function AbaDiario({ dados, geral = false }: { dados: DadosDoEstagio; geral?: boolean }) {
  const cfg = dados.cfg!;
  const TAGS_DA_ABA = geral ? TAGS_GERAIS : TAGS;
  const notas = dados.notas.filter((n) => !!n.geral === geral);
  const nome = geral ? 'anotações' : 'diário';
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const [editando, setEditando] = useState<(Anotacao & RegistroBase) | null>(null);
  const [dia, setDia] = useState(hojeISO);
  const [texto, setTexto] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [usar, setUsar] = useState(false);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<string>('todas');
  const [apagando, setApagando] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  const limpar = () => { setEditando(null); setDia(hojeISO()); setTexto(''); setTags([]); setUsar(false); };
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) { campo.current?.focus(); return; }
    const d = { tipo: 'nota' as const, estagio: cfg.estagio, dia, texto: texto.trim(), tags, usarNoRelatorio: usar, ...(geral ? { geral: true } : {}) };
    const repo = repositorioEstagio(db);
    if (editando) await repo.atualizar(editando.id, d); else await repo.criar(d);
    reagir(usar ? { texto: 'Guardado e separado para o relatório. Na hora de escrever, está tudo lá.', humor: 'orgulhoso' } : { texto: geral ? 'Anotado. ✍️ Fica tudo aqui, fácil de achar.' : 'Guardado no diário de campo. ✍️', humor: 'feliz' });
    limpar();
  };
  const editar = (n: Anotacao & RegistroBase) => {
    setEditando(n); setDia(n.dia); setTexto(n.texto); setTags(n.tags); setUsar(n.usarNoRelatorio);
    campo.current?.focus();
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };
  const alternarRelatorio = async (n: Anotacao & RegistroBase) => {
    await repositorioEstagio(db).atualizar(n.id, { usarNoRelatorio: !n.usarNoRelatorio });
    if (!n.usarNoRelatorio) reagir({ texto: 'Enviado para o relatório. Você encontra na hora de escrever cada seção.', humor: 'feliz' });
  };
  const termo = sem(busca.trim());
  const lista = notas.filter((n) => (filtro === 'todas' || (filtro === 'relatorio' ? n.usarNoRelatorio : n.tags.includes(filtro)))
    && (!termo || sem(`${n.texto} ${n.tags.join(' ')}`).includes(termo)));

  return (
    <>
      <form className="etg-cartao etg-escrever" onSubmit={(e) => void salvar(e)} noValidate aria-label={editando ? 'Editar anotação' : 'Nova anotação'}>
        <div className="etg-escrever-topo">
          <label htmlFor="etg-n-dia" className="etg-rotulo">{editando ? 'Editando anotação de' : 'Anotação de'}</label>
          <input id="etg-n-dia" type="date" value={dia} onChange={(e) => setDia(e.target.value || hojeISO())} />
        </div>
        <label htmlFor="etg-n-texto" className="etg-oculto">{geral ? 'Anotação' : 'O que aconteceu?'}</label>
        <textarea id="etg-n-texto" ref={campo} rows={5} maxLength={5000} placeholder={geral ? 'Uma orientação da professora, um lembrete, uma dúvida, um contato…' : 'O que aconteceu hoje? Uma conversa, uma situação, algo que você aprendeu…'} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div className="etg-tags" role="group" aria-label="Tags">
          {TAGS_DA_ABA.map((t) => (
            <button key={t} type="button" className="etg-tag" aria-pressed={tags.includes(t)} onClick={() => setTags((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))}>{t}</button>
          ))}
        </div>
        <div className="etg-escrever-pe">
          <label className="etg-check"><input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} />Usar no relatório</label>
          <div className="acoes">
            {editando && <Botao variante="secundario" onClick={limpar}>Cancelar</Botao>}
            <Botao type="submit">{editando ? 'Salvar' : 'Guardar anotação'}</Botao>
          </div>
        </div>
      </form>

      <div className="etg-filtros">
        <input type="search" className="etg-busca" aria-label={`Buscar nas ${nome === 'diário' ? 'anotações do diário' : 'anotações'}`} placeholder="Buscar por palavra…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select aria-label="Filtrar anotações" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todas">Todas</option>
          <option value="relatorio">Para o relatório</option>
          {TAGS_DA_ABA.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {lista.length ? (
        <ul className="etg-notas">
          {lista.map((n) => (
            <li key={n.id} className={`etg-cartao etg-nota${n.usarNoRelatorio ? ' etg-nota-relatorio' : ''}`}>
              <div className="etg-nota-topo">
                <strong>{formatarDiaLongo(n.dia)}</strong>
                {n.usarNoRelatorio && <span className="etg-status etg-tom-verde"><i aria-hidden="true" />No relatório</span>}
              </div>
              <p className="etg-texto">{n.texto}</p>
              {n.tags.length > 0 && <div className="etg-tags-mini">{n.tags.map((t) => <span key={t}>{t}</span>)}</div>}
              {apagando === n.id ? (
                <div className="confirmacao" role="alert">
                  <p>Apagar esta anotação?</p>
                  <div className="acoes">
                    <Botao variante="perigo" onClick={() => { void repositorioEstagio(db).excluir(n.id); setApagando(null); }}>Apagar</Botao>
                    <Botao variante="secundario" onClick={() => setApagando(null)}>Cancelar</Botao>
                  </div>
                </div>
              ) : (
                <div className="etg-nota-acoes">
                  <button type="button" className={n.usarNoRelatorio ? 'etg-mini' : 'etg-mini etg-mini-forte'} onClick={() => void alternarRelatorio(n)}>
                    {n.usarNoRelatorio ? 'Tirar do relatório' : 'Enviar para o relatório'}
                  </button>
                  <button type="button" className="etg-mini" onClick={() => editar(n)}>Editar</button>
                  <button type="button" className="etg-mini" onClick={() => setApagando(n.id)}>Apagar</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Vazio texto={notas.length ? 'Nenhuma anotação com esse filtro.' : geral ? 'Guarde aqui o que não é do dia a dia na escola: orientações da professora, lembretes, dúvidas para levar, contatos.' : 'Registre o que aconteceu hoje. Depois fica muito mais fácil escrever o relatório.'} />
      )}
    </>
  );
}
