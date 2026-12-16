import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type FormatoRecurso, NOME_DO_FORMATO, type Recurso } from '../modelo';
import { reconhecerLink } from '../regras';
import { repositorioEstudos } from '../repositorios';
import type { DadosEstudos } from './usoEstudos';

/** Recurso de estudo: cole o link e o tipo é reconhecido (Drive, YouTube, PDF…). */
export function FolhaRecurso({ dados, recurso, predefinido, onFechar }: {
  dados: DadosEstudos; recurso?: Recurso; predefinido?: Partial<Recurso>; onFechar: () => void;
}) {
  const { db } = useApp();
  const b = useId();
  const [url, setUrl] = useState(recurso?.url ?? '');
  const [titulo, setTitulo] = useState(recurso?.titulo ?? '');
  const [formato, setFormato] = useState<FormatoRecurso>(recurso?.formato ?? 'leitura');
  const [areaId, setAreaId] = useState(recurso?.areaId ?? predefinido?.areaId ?? '');
  const [ligado, setLigado] = useState(recurso?.cursoId ? `curso:${recurso.cursoId}` : recurso?.projetoId ? `projeto:${recurso.projetoId}`
    : predefinido?.cursoId ? `curso:${predefinido.cursoId}` : predefinido?.projetoId ? `projeto:${predefinido.projetoId}` : '');
  const [notas, setNotas] = useState(recurso?.notas ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const reconhecido = reconhecerLink(url);

  const mudarUrl = (v: string) => {
    setUrl(v);
    const r = reconhecerLink(v);
    if (r) { setFormato(r.formato); if (!titulo.trim()) setTitulo(r.rotulo); }
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro('Dê um nome ao recurso.'); return; }
    if (url.trim() && !/^https?:\/\//i.test(url.trim())) { setErro('O link precisa começar com http:// ou https://'); return; }
    const [t, id] = ligado.split(':');
    const d = {
      tipo: 'recurso' as const, titulo: titulo.trim(), url: url.trim() || undefined, formato, areaId: areaId || undefined,
      cursoId: t === 'curso' ? id : undefined, projetoId: t === 'projeto' ? id : undefined, notas: notas.trim() || undefined,
    };
    const repo = repositorioEstudos(db);
    if (recurso) await repo.atualizar(recurso.id, d); else await repo.criar(d);
    onFechar();
  };

  return (
    <Folha titulo={recurso ? 'Editar recurso' : 'Novo recurso'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${b}-u`}>Link (opcional)</label>
          <input id={`${b}-u`} type="url" inputMode="url" maxLength={800} autoComplete="off" placeholder="Cole aqui: Drive, YouTube, artigo…" value={url} onChange={(e) => mudarUrl(e.target.value)} />
          {reconhecido && <p className="nota est-reconhecido">Reconhecido: {reconhecido.rotulo}{reconhecido.formato === 'drive' ? '. O nome do arquivo não vem pelo link, então escreva abaixo.' : ''}</p>}
        </div>
        <div className="campo">
          <label htmlFor={`${b}-t`}>Nome</label>
          <input id={`${b}-t`} type="text" maxLength={200} autoComplete="off" placeholder="Ex.: Aula sobre funções executivas" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Tipo</legend>
          <div className="est-opcoes">
            {(Object.keys(NOME_DO_FORMATO) as FormatoRecurso[]).map((f) => (
              <label key={f} className="pilula-opcao"><input type="radio" name={`${b}-f`} checked={formato === f} onChange={() => setFormato(f)} />{NOME_DO_FORMATO[f]}</label>
            ))}
          </div>
        </fieldset>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-a`}>Área</label>
            <select id={`${b}-a`} value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Sem área</option>
              {dados.areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${b}-l`}>Ligado a</label>
            <select id={`${b}-l`} value={ligado} onChange={(e) => setLigado(e.target.value)}>
              <option value="">Nada</option>
              {dados.cursos.length > 0 && <optgroup label="Cursos">{dados.cursos.map((c) => <option key={c.id} value={`curso:${c.id}`}>{c.titulo}</option>)}</optgroup>}
              {dados.projetos.length > 0 && <optgroup label="Faculdade particular">{dados.projetos.map((p) => <option key={p.id} value={`projeto:${p.id}`}>{p.titulo}</option>)}</optgroup>}
            </select>
          </div>
        </div>
        <div className="campo">
          <label htmlFor={`${b}-n`}>Anotações (opcional)</label>
          <textarea id={`${b}-n`} rows={2} maxLength={4000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir este recurso?</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioEstudos(db).excluir(recurso!.id).then(onFechar)}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {recurso && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
