import { useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { LembretePais } from '../modelo';
import { lembretesPendentes } from '../regras';
import { alternarLembrete } from './acoes';
import { BotoesDeContato } from './AbaContatos';
import { FolhaItem } from './FolhaItem';
import { ItemLembrete, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** Lembretes para os pais: os pendentes no alto, os já comunicados guardados embaixo; contatos dos responsáveis à mão. */
export function AbaPais({ dados }: { dados: DadosTrabalho }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [folha, setFolha] = useState<{ item?: LembretePais } | null>(null);
  const pendentes = lembretesPendentes(dados.itens);
  const comunicados = doTipo(dados.itens, 'lembrete').filter((l) => l.comunicado).sort((a, b) => b.dia.localeCompare(a.dia));
  const responsaveis = doTipo(dados.itens, 'contato').filter((c) => c.papel === 'Responsável');

  return (
    <div className="trab-corpo">
      {responsaveis.length > 0 && (
        <section className="trab-cartao" aria-label="Responsáveis">
          <ul className="trab-contatos-curtos">
            {responsaveis.map((c) => <li key={c.id}><span className="trab-item-titulo">{c.nome}</span><BotoesDeContato contato={c} /></li>)}
          </ul>
        </section>
      )}
      <section className="trab-cartao trab-destaque-pais" aria-label="Para comunicar">
        <h2 className="titulo titulo-secao">Para comunicar</h2>
        {pendentes.length ? (
          <ul className="trab-lista">
            {pendentes.map((l) => <ItemLembrete key={l.id} l={l} hoje={hoje} onAbrir={() => setFolha({ item: l })} onAlternar={() => void alternarLembrete(db, l)} />)}
          </ul>
        ) : <Vazio texto="Nenhum lembrete pendente para os pais." acao="Novo lembrete" onAcao={() => setFolha({})} />}
      </section>
      {comunicados.length > 0 && (
        <details className="trab-cartao trab-recolhido">
          <summary>Já comunicados ({comunicados.length})</summary>
          <ul className="trab-lista">
            {comunicados.map((l) => <ItemLembrete key={l.id} l={l} hoje={hoje} onAbrir={() => setFolha({ item: l })} onAlternar={() => void alternarLembrete(db, l)} />)}
          </ul>
        </details>
      )}
      <BotaoFlutuante texto="Novo lembrete" onClick={() => setFolha({})} />
      {folha && <FolhaItem tipo="lembrete" item={folha.item} onFechar={() => setFolha(null)} />}
    </div>
  );
}
