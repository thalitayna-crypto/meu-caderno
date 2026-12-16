import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type FormatoRecurso, NOME_DO_FORMATO, type Recurso } from '../modelo';
import { FolhaRecurso } from './FolhaRecurso';
import { ChipArea, IconeFormato, Vazio } from './pecas';
import { type DadosEstudos, nomeDaArea } from './usoEstudos';

const FILTROS: { id: string; nome: string; formatos?: FormatoRecurso[] }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'videos', nome: 'Vídeos', formatos: ['video', 'playlist'] },
  { id: 'leituras', nome: 'Leituras', formatos: ['leitura', 'livro'] },
  { id: 'autores', nome: 'Autores', formatos: ['autor'] },
  { id: 'podcasts', nome: 'Podcasts', formatos: ['podcast'] },
  { id: 'drive', nome: 'Drive', formatos: ['drive'] },
];

/** Biblioteca: tudo o que serve para estudar, com filtro por tipo, área, curso ou projeto. */
export function AbaBiblioteca({ dados }: { dados: DadosEstudos }) {
  const [params, setParams] = useSearchParams();
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const [folha, setFolha] = useState<{ recurso?: Recurso } | null>(null);
  const areaId = params.get('area');
  const cursoId = params.get('curso');
  const formatos = FILTROS.find((f) => f.id === filtro)?.formatos;
  const termo = busca.trim().toLowerCase();
  const lista = dados.recursos.filter((r) => (!formatos || formatos.includes(r.formato))
    && (!areaId || r.areaId === areaId) && (!cursoId || r.cursoId === cursoId)
    && (!termo || `${r.titulo} ${r.notas ?? ''}`.toLowerCase().includes(termo)));
  const recorte = areaId ? nomeDaArea(dados, areaId)?.nome : cursoId ? dados.cursos.find((c) => c.id === cursoId)?.titulo : undefined;
  const ligado = (r: Recurso) => (r.cursoId ? dados.cursos.find((c) => c.id === r.cursoId)?.titulo : r.projetoId ? dados.projetos.find((p) => p.id === r.projetoId)?.titulo : undefined);

  return (
    <>
      {dados.recursos.length === 0 ? (
        <Vazio texto="Guarde aqui vídeo-aulas, artigos, livros, autores e pastas do Google Drive. Cole o link que eu reconheço o tipo." acao="Adicionar o primeiro recurso" onAcao={() => setFolha({})} />
      ) : (
        <>
          <div className="est-filtros" role="group" aria-label="Filtrar por tipo">
            {FILTROS.map((f) => (
              <button key={f.id} type="button" className="est-chip" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.nome}</button>
            ))}
          </div>
          <input type="search" className="est-busca" aria-label="Buscar na biblioteca" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          {recorte && (
            <p className="nota">Mostrando só: <strong>{recorte}</strong>. <button type="button" className="est-link" onClick={() => setParams({})}>Ver tudo</button></p>
          )}
          {lista.length === 0 ? <p className="nota">Nada com esse filtro.</p> : (
            <ul className="est-biblioteca">
              {lista.map((r) => (
                <li key={r.id} className="est-cartao est-recurso">
                  <span className={`est-recurso-icone est-fmt-${r.formato}`}><IconeFormato formato={r.formato} /></span>
                  <div className="est-recurso-corpo">
                    {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="est-recurso-titulo">{r.titulo}</a> : <span className="est-recurso-titulo">{r.titulo}</span>}
                    <span className="est-sub">{NOME_DO_FORMATO[r.formato]}{ligado(r) ? ` · ${ligado(r)}` : ''}</span>
                    {r.notas && <span className="est-recurso-notas">{r.notas}</span>}
                    <ChipArea area={nomeDaArea(dados, r.areaId)} />
                  </div>
                  <button type="button" className="est-mini" aria-label={`Editar ${r.titulo}`} onClick={() => setFolha({ recurso: r })}>Editar</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <BotaoFlutuante texto="Novo recurso" onClick={() => setFolha({})} />
      {folha && <FolhaRecurso dados={dados} recurso={folha.recurso} predefinido={{ areaId: areaId ?? undefined, cursoId: cursoId ?? undefined }} onFechar={() => setFolha(null)} />}
    </>
  );
}
