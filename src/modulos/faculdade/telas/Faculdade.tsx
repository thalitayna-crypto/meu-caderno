import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router';
import { AbaDisciplinas } from './AbaDisciplinas';
import { AbaHorario } from './AbaHorario';
import { AbaIdeias } from './AbaIdeias';
import { AbaProvas } from './AbaProvas';
import { AbaResumo } from './AbaResumo';
import { AbaTarefas } from './AbaTarefas';
import { PaginaDisciplina } from './PaginaDisciplina';
import { useDadosFaculdade } from './usoFaculdade';
import './faculdade.css';

const ABAS = [
  { rota: '/faculdade', nome: 'Resumo', fim: true },
  { rota: '/faculdade/horario', nome: 'Horário' },
  { rota: '/faculdade/disciplinas', nome: 'Disciplinas' },
  { rota: '/faculdade/tarefas', nome: 'Tarefas' },
  { rota: '/faculdade/provas', nome: 'Provas' },
  { rota: '/faculdade/ideias', nome: 'Ideias' },
];

/**
 * Área Faculdade: abas Resumo, Horário, Disciplinas, Tarefas, Provas e Ideias (uma rota por aba)
 * e a página de cada disciplina em /faculdade/:id.
 */
export function Faculdade() {
  const dados = useDadosFaculdade();
  if (!dados) return null;
  return (
    <Routes>
      <Route element={<CascoFaculdade />}>
        <Route index element={<AbaResumo dados={dados} />} />
        <Route path="horario" element={<AbaHorario dados={dados} />} />
        <Route path="disciplinas" element={<AbaDisciplinas dados={dados} />} />
        <Route path="tarefas" element={<AbaTarefas dados={dados} />} />
        <Route path="provas" element={<AbaProvas dados={dados} />} />
        <Route path="ideias" element={<AbaIdeias dados={dados} />} />
      </Route>
      <Route path=":id" element={<PaginaDisciplina dados={dados} />} />
      <Route path="*" element={<Navigate to="/faculdade" replace />} />
    </Routes>
  );
}

function CascoFaculdade() {
  return (
    <div className="pagina faculdade">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina titulo-solto">Faculdade</h1>
      </header>
      <nav aria-label="Seções da Faculdade" className="fac-abas">
        {ABAS.map((a) => <NavLink key={a.rota} to={a.rota} end={a.fim} className="fac-aba">{a.nome}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  );
}
