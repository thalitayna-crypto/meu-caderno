import { useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO, somarDias } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Demanda } from '../modelo';
import { demandasAbertas } from '../regras';
import { alternarDemanda } from './acoes';
import { FolhaItem } from './FolhaItem';
import { ItemDemanda, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

type Filtro = 'abertas' | 'semana' | 'atrasadas' | 'relatorios' | 'feitas';
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'abertas', nome: 'Abertas' }, { id: 'semana', nome: 'Esta semana' }, { id: 'atrasadas', nome: 'Atrasadas' },
  { id: 'relatorios', nome: 'Relatórios' }, { id: 'feitas', nome: 'Feitas' },
];
const VAZIO: Record<Filtro, string> = {
  abertas: 'Nenhuma demanda esta semana. Que tal anotar a próxima?', semana: 'Nada vence nos próximos 7 dias.',
  atrasadas: 'Nada atrasado. Muito bem!', relatorios: 'Nenhum prazo de relatório ou devolutiva.', feitas: 'Nada concluído ainda.',
};

/** Demandas e prazos, com filtros rápidos. */
export function AbaDemandas({ dados }: { dados: DadosTrabalho }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [filtro, setFiltro] = useState<Filtro>('abertas');
  const [folha, setFolha] = useState<{ item?: Demanda } | null>(null);
  const abertas = demandasAbertas(dados.itens);
  const lista: Demanda[] = {
    abertas,
    semana: abertas.filter((d) => d.dia && d.dia <= somarDias(hoje, 6)),
    atrasadas: abertas.filter((d) => d.dia && d.dia < hoje),
    relatorios: abertas.filter((d) => d.relatorio),
    feitas: doTipo(dados.itens, 'tarefa').filter((d) => d.status === 'feito').sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
  }[filtro];

  return (
    <div className="trab-corpo">
      <div className="trab-chips" role="radiogroup" aria-label="Filtro">
        {FILTROS.map((f) => <button key={f.id} type="button" role="radio" aria-checked={filtro === f.id} className="trab-chip" onClick={() => setFiltro(f.id)}>{f.nome}</button>)}
      </div>
      <section className="trab-cartao" aria-label="Demandas">
        {lista.length ? (
          <ul className="trab-lista">
            {lista.map((d) => <ItemDemanda key={d.id} d={d} hoje={hoje} onAbrir={() => setFolha({ item: d })} onAlternar={() => void alternarDemanda(db, d)} />)}
          </ul>
        ) : <Vazio texto={VAZIO[filtro]} acao={filtro === 'abertas' ? 'Nova demanda' : undefined} onAcao={() => setFolha({})} />}
      </section>
      <BotaoFlutuante texto="Nova demanda" onClick={() => setFolha({})} />
      {folha && <FolhaItem tipo="tarefa" item={folha.item} predefinido={filtro === 'relatorios' ? { relatorio: true } : undefined} onFechar={() => setFolha(null)} />}
    </div>
  );
}
