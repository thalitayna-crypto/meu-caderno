import { useEffect, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import type { Evento, ItemChecklist } from '../modelo';
import { finalizarEvento, repositorioSaude } from '../repositorios';
import { EscolherEstrelas } from './pecas';

/**
 * "Estou na consulta": tela cheia e calma, só com o checklist (marcar e anotar cada item).
 * Tudo é salvo enquanto você mexe; no fim, estrelas e notas finais.
 */
export function ModoConsulta({ evento, nomeMedico, onSair, onFinalizado }: {
  evento: Evento; nomeMedico?: string; onSair: () => void; onFinalizado: (estrelas?: number) => void;
}) {
  const { db } = useApp();
  const [itens, setItens] = useState<ItemChecklist[]>(evento.checklist);
  const [novo, setNovo] = useState('');
  const [etapa, setEtapa] = useState<'checklist' | 'final'>('checklist');
  const [estrelas, setEstrelas] = useState<number | undefined>(evento.avaliacao);
  const [notas, setNotas] = useState(evento.notas ?? '');
  const [abertoNota, setAbertoNota] = useState<string | null>(null);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onSair(); };
    document.addEventListener('keydown', tecla);
    document.body.classList.add('sau-sem-rolagem');
    return () => { document.removeEventListener('keydown', tecla); document.body.classList.remove('sau-sem-rolagem'); };
  }, [onSair]);

  const salvarItens = (l: ItemChecklist[]) => { setItens(l); void repositorioSaude(db).atualizar(evento.id, { checklist: l }); };
  const mudar = (id: string, m: Partial<ItemChecklist>) => salvarItens(itens.map((i) => (i.id === id ? { ...i, ...m } : i)));
  const adicionar = () => {
    if (!novo.trim()) return;
    salvarItens([...itens, { id: crypto.randomUUID(), texto: novo.trim(), feito: false }]);
    setNovo('');
  };
  const feitos = itens.filter((i) => i.feito).length;
  const avaliar = evento.categoria !== 'exame' || Boolean(evento.medicoId);

  return (
    <div className="sau-modo-fundo">
    <div className="sau-modo" role="dialog" aria-modal="true" aria-label="Durante a consulta">
      <header className="sau-modo-cabeca">
        <div>
          <p className="sau-modo-rotulo">{etapa === 'checklist' ? 'Durante a consulta' : 'Finalizar'}</p>
          <h2>{nomeMedico ?? evento.titulo ?? 'Consulta'}</h2>
        </div>
        <button type="button" className="sau-icone" aria-label="Sair do modo consulta (fica salvo)" onClick={onSair}>×</button>
      </header>
      {etapa === 'checklist' ? (
        <>
          <p className="sau-modo-progresso" aria-live="polite">{feitos} de {itens.length} {itens.length === 1 ? 'item falado' : 'itens falados'}</p>
          <ul className="sau-modo-lista">
            {itens.map((i) => (
              <li key={i.id} className={i.feito ? 'sau-modo-feito' : ''}>
                <div className="sau-modo-linha">
                  <label className="sau-modo-check">
                    <input type="checkbox" checked={i.feito} onChange={(e) => mudar(i.id, { feito: e.target.checked })} />
                    <span>{i.texto}</span>
                  </label>
                  <button type="button" className="sau-mini" aria-expanded={abertoNota === i.id || Boolean(i.nota)} onClick={() => setAbertoNota(abertoNota === i.id ? null : i.id)}>
                    {i.nota ? 'Nota ✎' : '+ Nota'}
                  </button>
                </div>
                {(abertoNota === i.id || i.nota) && (
                  <textarea className="sau-modo-nota" rows={2} maxLength={2000} aria-label={`Nota: ${i.texto}`} value={i.nota ?? ''}
                    onChange={(e) => mudar(i.id, { nota: e.target.value || undefined })} autoFocus={abertoNota === i.id && !i.nota} />
                )}
              </li>
            ))}
          </ul>
          <div className="sau-adicionar">
            <input type="text" aria-label="Novo item do checklist" maxLength={200} placeholder="Lembrei de outra coisa…" value={novo}
              onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }} />
            <Botao variante="secundario" onClick={adicionar}>Adicionar</Botao>
          </div>
          <div className="sau-modo-pe">
            <Botao onClick={() => setEtapa('final')}>Finalizar consulta</Botao>
          </div>
        </>
      ) : (
        <div className="sau-modo-final">
          {avaliar && <EscolherEstrelas valor={estrelas} onMudar={setEstrelas} rotulo={nomeMedico ? `Como foi com ${nomeMedico}?` : 'Como foi o atendimento?'} />}
          <div className="campo">
            <label htmlFor="sau-notas-finais">Notas finais (opcional)</label>
            <textarea id="sau-notas-finais" rows={4} maxLength={4000} placeholder="Diagnóstico, receita, próximos passos…" value={notas} onChange={(e) => setNotas(e.target.value)} />
          </div>
          <div className="sau-modo-pe">
            <Botao onClick={() => void finalizarEvento(db, evento, { checklist: itens, notas: notas.trim() || undefined, avaliacao: estrelas }).then(() => onFinalizado(estrelas))}>Salvar no histórico</Botao>
            <Botao variante="secundario" onClick={() => setEtapa('checklist')}>Voltar ao checklist</Botao>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
