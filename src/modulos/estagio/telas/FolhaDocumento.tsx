import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import type { RegistroBase } from '../../../nucleo/banco/tipos';
import { formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type Documento, type ItemChecklist, ORDEM_STATUS, modeloDoDocumento, type QualEstagio, STATUS, type StatusDocumento } from '../modelo';
import { reacaoAoStatus } from '../regras';
import { novoItemDeChecklist, repositorioEstagio } from '../repositorios';
import { useAcoesEstagio } from './contexto';

/** Ficha do documento: status, checklist, observações, link do arquivo e prazo. */
export function FolhaDocumento({ doc, estagio, ordem, onFechar, onConcluido }: {
  doc?: Documento & RegistroBase; estagio: QualEstagio; ordem: number; onFechar: () => void; onConcluido: (id: string) => void;
}) {
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const b = useId();
  const modelo = doc ? modeloDoDocumento(doc.nome) : undefined;
  const [nome, setNome] = useState(doc?.nome ?? '');
  const [status, setStatus] = useState<StatusDocumento>(doc?.status ?? 'pendente');
  const [checklist, setChecklist] = useState<ItemChecklist[]>(doc?.checklist ?? []);
  const [novo, setNovo] = useState('');
  const [observacoes, setObservacoes] = useState(doc?.observacoes ?? '');
  const [link, setLink] = useState(doc?.link ?? '');
  const [prazo, setPrazo] = useState(doc?.prazo ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const completo = checklist.every((c) => c.feito);
  const feitos = checklist.filter((c) => c.feito).length;

  const gravar = async (s: StatusDocumento) => {
    if (!nome.trim()) { setErro('Escreva o nome do documento.'); return; }
    if (s === 'concluido' && !completo) { setErro('Para concluir, marque todos os itens do checklist (ou tire os que não se aplicam).'); return; }
    const d = { tipo: 'documento' as const, estagio, nome: nome.trim(), status: s, checklist, observacoes: observacoes.trim() || undefined, link: link.trim() || undefined, prazo: prazo || undefined, ordem: doc?.ordem ?? ordem };
    const repo = repositorioEstagio(db);
    let id = doc?.id;
    if (doc) await repo.atualizar(doc.id, d); else id = (await repo.criar(d)).id;
    if (!doc || doc.status !== s) reagir(reacaoAoStatus(d.nome, s));
    if (s === 'concluido' && doc?.status !== 'concluido') onConcluido(id!);
    onFechar();
  };
  const salvar = (e: FormEvent) => { e.preventDefault(); void gravar(status); };

  const marcar = (id: string) => {
    const lista = checklist.map((c) => (c.id === id ? { ...c, feito: !c.feito } : c));
    setChecklist(lista);
    if (status === 'concluido' && !lista.every((c) => c.feito)) setStatus('andamento');
    else if (status === 'pendente' && lista.some((c) => c.feito)) setStatus('andamento');
  };
  const adicionar = () => {
    if (!novo.trim()) return;
    setChecklist((l) => [...l, novoItemDeChecklist(novo.trim())]);
    setNovo('');
  };
  const excluir = async () => {
    if (doc) await repositorioEstagio(db).excluir(doc.id);
    onFechar();
  };

  return (
    <Folha titulo={doc ? doc.nome : 'Novo documento'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={salvar} noValidate>
        {!doc && (
          <div className="campo">
            <label htmlFor={`${b}-n`}>Nome do documento</label>
            <input id={`${b}-n`} type="text" maxLength={120} autoComplete="off" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
        )}
        {modelo && (
          <div className="etg-guia-doc" aria-label="Pelo guia">
            <div className="etg-guia-selos">
              <span className="etg-selo">{modelo.aMao ? '✍️ Feito à mão' : '⌨️ Pode ser digitado'}</span>
              <span className="etg-selo">Carimbo: {modelo.carimbo}</span>
            </div>
            {modelo.dicas.length > 0 && (
              <details>
                <summary>Como preencher (pelo guia)</summary>
                <ul className="etg-dicas">{modelo.dicas.map((d) => <li key={d}>{d}</li>)}</ul>
              </details>
            )}
          </div>
        )}
        <fieldset className="campo">
          <legend>Status</legend>
          <div className="etg-status-opcoes">
            {ORDEM_STATUS.map((s) => {
              const bloqueado = s === 'concluido' && !completo;
              return (
                <label key={s} className={`etg-status-opcao etg-tom-${STATUS[s].tom}${status === s ? ' etg-status-on' : ''}${bloqueado ? ' etg-status-bloqueado' : ''}`}>
                  <input type="radio" name={`${b}-s`} checked={status === s} disabled={bloqueado} onChange={() => setStatus(s)} />
                  <i aria-hidden="true" />{STATUS[s].nome}
                </label>
              );
            })}
          </div>
          {!completo && <p className="nota">“Concluído” libera quando o checklist estiver completo.</p>}
        </fieldset>

        <fieldset className="campo">
          <legend>Checklist ({feitos} de {checklist.length})</legend>
          <ul className="etg-checklist">
            {checklist.map((c) => (
              <li key={c.id} className={c.feito ? 'etg-check-feito' : ''}>
                <label><input type="checkbox" checked={c.feito} onChange={() => marcar(c.id)} /><span>{c.texto}</span></label>
                <button type="button" className="etg-icone" aria-label={`Tirar “${c.texto}”`} onClick={() => setChecklist((l) => l.filter((x) => x.id !== c.id))}>×</button>
              </li>
            ))}
          </ul>
          <div className="etg-adicionar">
            <input type="text" aria-label="Novo item do checklist" placeholder="Novo item…" maxLength={100} value={novo} onChange={(e) => setNovo(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }} />
            <button type="button" className="etg-mini" onClick={adicionar}>Adicionar</button>
          </div>
        </fieldset>

        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-p`}>Prazo (opcional)</label>
            <input id={`${b}-p`} type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-l`}>Link do arquivo (opcional)</label>
            <input id={`${b}-l`} type="url" inputMode="url" placeholder="Drive, portal…" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} />
          </div>
        </div>
        <div className="campo">
          <label htmlFor={`${b}-o`}>Observações (opcional)</label>
          <textarea id={`${b}-o`} rows={3} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </div>
        {doc && <p className="nota">Última atualização: {formatarDiaLongo(hojeISO(new Date(doc.atualizadoEm)))}.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}

        {confirmando ? (
          <div className="confirmacao" role="alert">
            <p>Excluir “{doc?.nome}”?</p>
            <div className="acoes"><Botao variante="perigo" onClick={() => void excluir()}>Excluir</Botao><Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao></div>
          </div>
        ) : (
          <div className="folha-acoes">
            {doc && <Botao variante="secundario" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            {status !== 'concluido' && <Botao variante="secundario" disabled={!completo || !checklist.length} onClick={() => void gravar('concluido')}>Marcar como concluído</Botao>}
            <Botao type="submit">Salvar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
