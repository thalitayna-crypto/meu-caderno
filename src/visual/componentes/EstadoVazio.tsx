import type { ReactNode } from 'react';
import { Caracol } from './Caracol';

/** Tela ou bloco sem conteúdo: caracol, título, explicação e, se houver, uma ação real. */
export function EstadoVazio({ titulo, texto, acao }: { titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="vazio">
      <Caracol tamanho={88} />
      <h2 className="titulo titulo-secao">{titulo}</h2>
      <p>{texto}</p>
      {acao && <div className="vazio-acao">{acao}</div>}
    </div>
  );
}
