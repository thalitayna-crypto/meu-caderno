import type { ReactNode } from 'react';
import { Droide } from './Droide';

/** Tela ou bloco sem conteúdo: droide, título, explicação e, se houver, uma ação real. */
export function EstadoVazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="vazio">
      <Droide tamanho={72} />
      <h2 className="titulo titulo-secao">{titulo}</h2>
      <p>{texto}</p>
      {acao && <div className="vazio-acao">{acao}</div>}
    </div>
  );
}
