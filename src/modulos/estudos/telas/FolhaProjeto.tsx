import { type FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { NOME_DO_STATUS_PROJETO, type Projeto, type StatusProjeto } from '../modelo';
import { repositorioEstudos } from '../repositorios';
import type { DadosEstudos } from './usoEstudos';

/** Tópicos a partir de um texto colado: um por linha, sem numeração nem marcadores. */
export function topicosDoTexto(texto: string): string[] {
  return texto.split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-–•*]|\d+[.)-]|[a-z][.)])\s*/i, '').trim()).filter(Boolean);
}

/** Criar ou editar um mini-projeto. Ao criar, dá para colar a ementa inteira. */
export function FolhaProjeto({ dados, projeto, onFechar }: { dados: DadosEstudos; projeto?: Projeto; onFechar: () => void }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const b = useId();
  const [titulo, setTitulo] = useState(projeto?.titulo ?? '');
  const [areaId, setAreaId] = useState(projeto?.areaId ?? '');
  const [origem, setOrigem] = useState(projeto?.origem ?? '');
  const [modo, setModo] = useState<Projeto['modo']>(projeto?.modo ?? 'sequencial');
  const [status, setStatus] = useState<StatusProjeto>(projeto?.status ?? 'ativo');
  const [ementa, setEmenta] = useState('');
  const [notas, setNotas] = useState(projeto?.notas ?? '');
  const [erro, setErro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const qtd = topicosDoTexto(ementa).length;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro(true); return; }
    const repo = repositorioEstudos(db);
    const comum = { titulo: titulo.trim(), areaId: areaId || undefined, origem: origem.trim() || undefined, modo, status, notas: notas.trim() || undefined };
    if (projeto) { await repo.atualizar(projeto.id, comum); onFechar(); return; }
    const novo = await repo.criar({ tipo: 'projeto', ...comum, topicos: topicosDoTexto(ementa).map((texto) => ({ id: crypto.randomUUID(), texto, feito: false })) });
    onFechar();
    navegar(`/estudos/projeto/${novo.id}`);
  };

  return (
    <Folha titulo={projeto ? 'Editar mini-projeto' : 'Novo mini-projeto'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${b}-t`}>Nome</label>
          <input id={`${b}-t`} type="text" maxLength={160} autoComplete="off" placeholder="Ex.: Educação Inclusiva – Módulo 2" value={titulo} aria-invalid={erro || undefined} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-a`}>Área</label>
            <select id={`${b}-a`} value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Sem área</option>
              {dados.areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${b}-o`}>Origem da ementa (opcional)</label>
            <input id={`${b}-o`} type="text" maxLength={120} autoComplete="off" placeholder="Universidade, livro, curso…" value={origem} onChange={(e) => setOrigem(e.target.value)} />
          </div>
        </div>
        <fieldset className="campo">
          <legend>Como estudar</legend>
          <div className="est-opcoes">
            <label className="pilula-opcao"><input type="radio" name={`${b}-m`} checked={modo === 'sequencial'} onChange={() => setModo('sequencial')} />Sequencial (na ordem)</label>
            <label className="pilula-opcao"><input type="radio" name={`${b}-m`} checked={modo === 'livre'} onChange={() => setModo('livre')} />Livre (pulo para o que interessa)</label>
          </div>
        </fieldset>
        {!projeto && (
          <div className="campo">
            <label htmlFor={`${b}-e`}>Tópicos da ementa (opcional)</label>
            <textarea id={`${b}-e`} rows={6} maxLength={20000} placeholder={'Cole a ementa: um tópico por linha.\n1. História da educação especial\n2. Legislação e políticas\n3. …'} value={ementa} onChange={(e) => setEmenta(e.target.value)} />
            {qtd > 0 && <p className="nota">{qtd} {qtd === 1 ? 'tópico' : 'tópicos'}.</p>}
          </div>
        )}
        {projeto && (
          <fieldset className="campo">
            <legend>Situação</legend>
            <div className="est-opcoes">
              {(Object.keys(NOME_DO_STATUS_PROJETO) as StatusProjeto[]).map((s) => (
                <label key={s} className="pilula-opcao"><input type="radio" name={`${b}-s`} checked={status === s} onChange={() => setStatus(s)} />{NOME_DO_STATUS_PROJETO[s]}</label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="campo">
          <label htmlFor={`${b}-n`}>Anotações (opcional)</label>
          <textarea id={`${b}-n`} rows={2} maxLength={4000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {erro && <p className="aviso" role="alert">Dê um nome ao mini-projeto.</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir o mini-projeto? Os registros de estudo continuam.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioEstudos(db).excluir(projeto!.id).then(() => { onFechar(); navegar('/estudos/faculdade'); })}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">{projeto ? 'Salvar' : 'Criar'}</Botao>
            {projeto && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
