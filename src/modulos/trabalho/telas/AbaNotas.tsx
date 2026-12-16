import { useState } from 'react';
import { formatarDiaCurto } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type CategoriaNota, NOME_DA_CATEGORIA, type Nota } from '../modelo';
import { FolhaItem } from './FolhaItem';
import { Etiqueta, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** Lista de anotações de algumas categorias (ideias; ou reuniões, recados e observações), com filtro quando há mais de uma. */
export function AbaNotas({ dados, categorias, vazio, titulo }: { dados: DadosTrabalho; categorias: CategoriaNota[]; vazio: string; titulo?: string }) {
  const [filtro, setFiltro] = useState<CategoriaNota | 'todas'>('todas');
  const [folha, setFolha] = useState<{ item?: Nota } | null>(null);
  const notas = doTipo(dados.itens, 'nota')
    .filter((n) => categorias.includes(n.categoria) && (filtro === 'todas' || n.categoria === filtro))
    .sort((a, b) => (b.dia ?? b.criadoEm).localeCompare(a.dia ?? a.criadoEm));

  return (
    <div className="trab-corpo">
      {titulo && <h2 className="titulo titulo-secao">{titulo}</h2>}
      {categorias.length > 1 && (
        <div className="trab-chips" role="radiogroup" aria-label="Tipo de anotação">
          {(['todas', ...categorias] as const).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={filtro === c} className="trab-chip" onClick={() => setFiltro(c)}>
              {c === 'todas' ? 'Todas' : NOME_DA_CATEGORIA[c]}
            </button>
          ))}
        </div>
      )}
      {notas.length ? (
        <ul className="trab-notas">
          {notas.map((n) => (
            <li key={n.id}>
              <button type="button" className="trab-cartao trab-nota" onClick={() => setFolha({ item: n })}>
                <span className="trab-etiquetas">
                  {categorias.length > 1 && <Etiqueta>{NOME_DA_CATEGORIA[n.categoria]}</Etiqueta>}
                  {n.dia && <span className="trab-item-quando">{formatarDiaCurto(n.dia)}</span>}
                </span>
                <span className="trab-nota-titulo">{n.titulo}</span>
                {n.texto && <span className="trab-nota-texto">{n.texto}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : <section className="trab-cartao"><Vazio texto={vazio} acao="Nova anotação" onAcao={() => setFolha({})} /></section>}
      <BotaoFlutuante texto={categorias.length === 1 && categorias[0] === 'ideia' ? 'Nova ideia' : 'Nova anotação'} onClick={() => setFolha({})} />
      {folha && (
        <FolhaItem tipo="nota" item={folha.item} categorias={categorias}
          predefinido={{ categoria: filtro === 'todas' ? categorias[0] : filtro }} onFechar={() => setFolha(null)} />
      )}
    </div>
  );
}
