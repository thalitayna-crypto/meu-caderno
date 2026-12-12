import { useState } from 'react';
import { useApp } from '../../../estado';
import { formatarDiaCurto } from '../../../nucleo/datas';
import { formatarReais } from '../../../nucleo/dinheiro';
import { confirmarOcorrencia, pularOcorrencia } from '../nucleo/acoes';
import type { Ocorrencia } from '../nucleo/modelo';
import { useLancador } from './Lancador';
import './financas.css';

/** Botões de uma ocorrência pendente. `completo` acrescenta "Confirmar com outro valor". */
export function BotoesOcorrencia({ oc, completo = false }: { oc: Ocorrencia; completo?: boolean }) {
  const { db } = useApp();
  const { abrir } = useLancador();
  // Depois de confirmar ou pular, a ocorrência some da lista; até lá, um clique só.
  const [ocupado, setOcupado] = useState(false);
  const rodar = (acao: () => Promise<void>) => {
    if (ocupado) return;
    setOcupado(true);
    acao().catch((e) => { console.error(e); setOcupado(false); });
  };
  return (
    <div className="acoes linha-acoes">
      <button type="button" className="botao botao-principal" disabled={ocupado} onClick={() => rodar(() => confirmarOcorrencia(db, oc))}>Confirmar</button>
      {completo && (
        <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={() => abrir({ ocorrencia: oc })}>Confirmar com outro valor</button>
      )}
      <button type="button" className="botao botao-secundario" disabled={ocupado} onClick={() => rodar(() => pularOcorrencia(db, oc))}>Pular</button>
    </div>
  );
}

/** Ocorrências recorrentes esperando confirmação. Não mostra nada quando não há. */
export function ListaAConfirmar({ ocorrencias }: { ocorrencias: Ocorrencia[] }) {
  if (ocorrencias.length === 0) return null;
  return (
    <ul className="a-confirmar">
      {ocorrencias.map((oc) => (
        <li key={oc.id} className="a-confirmar-item">
          <div className="a-confirmar-texto">
            <b>{oc.regra.descricao}</b>
            <span>{formatarDiaCurto(oc.data)} · {formatarReais(oc.regra.valor)}</span>
          </div>
          <BotoesOcorrencia oc={oc} completo />
        </li>
      ))}
    </ul>
  );
}
