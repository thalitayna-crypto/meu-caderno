import { useState } from 'react';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Ideia } from '../modelo';
import { FolhaIdeia } from './FolhaIdeia';
import { Etiqueta, Vazio } from './pecas';
import type { DadosFaculdade } from './usoFaculdade';

/** Ideias de TCC e de projetos futuros, as mais novas primeiro. */
export function AbaIdeias({ dados }: { dados: DadosFaculdade }) {
  const [folha, setFolha] = useState<{ ideia?: Ideia } | null>(null);
  return (
    <div className="faculdade-corpo">
      {dados.ideias.length ? (
        <ul className="fac-ideias" aria-label="Ideias">
          {dados.ideias.map((i) => (
            <li key={i.id}>
              <button type="button" className="faculdade-cartao fac-ideia" onClick={() => setFolha({ ideia: i })}>
                <Etiqueta tom={i.tipo === 'tcc' ? 'cereja' : 'neutro'}>{i.tipo === 'tcc' ? 'TCC' : 'Projeto futuro'}</Etiqueta>
                <span className="fac-ideia-titulo">{i.titulo}</span>
                {i.notas && <span className="fac-ideia-notas">{i.notas}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="faculdade-cartao">
          <Vazio texto="Guarde aqui ideias de TCC e de projetos para não perder nenhuma." acao="Anotar a primeira ideia" onAcao={() => setFolha({})} />
        </div>
      )}
      <BotaoFlutuante texto="Nova ideia" onClick={() => setFolha({})} />
      {folha && <FolhaIdeia ideia={folha.ideia} onFechar={() => setFolha(null)} />}
    </div>
  );
}
