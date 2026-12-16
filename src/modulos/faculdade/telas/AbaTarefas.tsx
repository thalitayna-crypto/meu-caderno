import { useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type Avaliacao, NOME_DA_PRIORIDADE, type Prioridade } from '../modelo';
import { type FiltroDePrazo, filtrarTarefas } from '../regras';
import { alternarEntrega } from './acoes';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { ItemAvaliacao, Vazio } from './pecas';
import { type DadosFaculdade, separar } from './usoFaculdade';

const PRAZOS: { id: FiltroDePrazo; nome: string }[] = [
  { id: 'todas', nome: 'Pendentes' }, { id: 'hoje', nome: 'Hoje' }, { id: 'semana', nome: 'Esta semana' },
  { id: 'atrasadas', nome: 'Atrasadas' }, { id: 'entregues', nome: 'Entregues' },
];
const VAZIO: Record<FiltroDePrazo, string> = {
  todas: 'Nenhuma tarefa pendente. Que tal adicionar a próxima?',
  hoje: 'Nada para hoje.',
  semana: 'Nada para esta semana.',
  atrasadas: 'Nenhuma tarefa atrasada. Muito bem!',
  entregues: 'Nenhuma tarefa entregue ainda.',
};

/** Trabalhos, listas, projetos, atividades e questionários de todas as disciplinas, com filtros. */
export function AbaTarefas({ dados }: { dados: DadosFaculdade }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [prazo, setPrazo] = useState<FiltroDePrazo>('todas');
  const [disciplinaId, setDisciplinaId] = useState('');
  const [prioridade, setPrioridade] = useState<Prioridade | ''>('');
  const [folha, setFolha] = useState<{ a?: Avaliacao } | null>(null);
  const { ativas, porId } = separar(dados);
  const tarefas = dados.avaliacoes.filter((a) => a.tipo !== 'prova' && porId.get(a.disciplinaId) && !porId.get(a.disciplinaId)!.arquivada);
  const lista = filtrarTarefas(tarefas, { prazo, disciplinaId: disciplinaId || undefined, prioridade: prioridade || undefined }, hoje);

  return (
    <div className="faculdade-corpo">
      <div className="fac-filtros">
        <div className="fac-chips" role="radiogroup" aria-label="Prazo">
          {PRAZOS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={prazo === p.id} className="fac-chip" onClick={() => setPrazo(p.id)}>{p.nome}</button>
          ))}
        </div>
        <div className="fac-selects">
          <select aria-label="Disciplina" value={disciplinaId} onChange={(e) => setDisciplinaId(e.target.value)}>
            <option value="">Todas as disciplinas</option>
            {ativas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
          <select aria-label="Prioridade" value={prioridade} onChange={(e) => setPrioridade(e.target.value as Prioridade | '')}>
            <option value="">Qualquer prioridade</option>
            {(['alta', 'media', 'baixa'] as Prioridade[]).map((p) => <option key={p} value={p}>Prioridade {NOME_DA_PRIORIDADE[p].toLowerCase()}</option>)}
          </select>
        </div>
      </div>

      <section className="faculdade-cartao" aria-label="Tarefas">
        {lista.length ? (
          <ul className="fac-lista">
            {lista.map((a) => (
              <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} mostrarNota={prazo === 'entregues'}
                onAbrir={() => setFolha({ a })} onAlternar={() => void alternarEntrega(db, a)} />
            ))}
          </ul>
        ) : (
          <Vazio texto={ativas.length ? VAZIO[prazo] : 'Cadastre uma disciplina para anotar tarefas.'} acao={ativas.length && prazo === 'todas' ? 'Adicionar tarefa' : undefined} onAcao={() => setFolha({})} />
        )}
      </section>

      {ativas.length > 0 && <BotaoFlutuante texto="Nova tarefa" onClick={() => setFolha({})} />}
      {folha && (
        <FolhaAvaliacao disciplinas={ativas} disciplinaId={folha.a?.disciplinaId ?? (disciplinaId || undefined)} avaliacao={folha.a}
          predefinido={folha.a ? undefined : { tipo: 'trabalho' }} onFechar={() => setFolha(null)} />
      )}
    </div>
  );
}
