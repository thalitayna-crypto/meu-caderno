import { BookOpen, Clock3, Lightbulb, ListChecks, NotebookPen, Sparkles, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router';
import { hojeISO } from '../../../nucleo/datas';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';
import { progressoDoSemestre } from '../regras';
import { AbaDisciplinas } from './AbaDisciplinas';
import { AbaHorario } from './AbaHorario';
import { AbaIdeias } from './AbaIdeias';
import { AbaProvas } from './AbaProvas';
import { AbaResumo } from './AbaResumo';
import { AbaTarefas } from './AbaTarefas';
import { PaginaDisciplina } from './PaginaDisciplina';
import { type DadosFaculdade, separar, useDadosFaculdade } from './usoFaculdade';
import './faculdade.css';

const ABAS: { rota: string; nome: string; icone: LucideIcon; fim?: boolean }[] = [
  { rota: '/faculdade', nome: 'Resumo', icone: Sparkles, fim: true },
  { rota: '/faculdade/horario', nome: 'Horário', icone: Clock3 },
  { rota: '/faculdade/disciplinas', nome: 'Disciplinas', icone: BookOpen },
  { rota: '/faculdade/tarefas', nome: 'Tarefas', icone: ListChecks },
  { rota: '/faculdade/provas', nome: 'Provas', icone: NotebookPen },
  { rota: '/faculdade/ideias', nome: 'Ideias', icone: Lightbulb },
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
      <Route element={<CascoFaculdade dados={dados} />}>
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

/** "Semestre 2026.2 · 4 disciplinas · faltam 5 dias" */
function subtitulo(dados: DadosFaculdade, hoje: string): string {
  const n = separar(dados).ativas.length;
  const partes = [];
  const s = dados.semestre;
  if (s) partes.push(s.nome ? `Semestre ${s.nome}` : 'Semestre');
  partes.push(n === 0 ? 'Nenhuma disciplina ainda' : `${n} ${n === 1 ? 'disciplina' : 'disciplinas'} em curso`);
  if (s) {
    const { fracao, diasRestantes } = progressoDoSemestre(s, hoje);
    partes.push(fracao >= 1 ? 'semestre encerrado' : fracao === 0 ? 'ainda não começou' : `faltam ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`);
  }
  return partes.join(' · ');
}

function CascoFaculdade({ dados }: { dados: DadosFaculdade }) {
  const [hoje] = useState(hojeISO);
  return (
    <div className="pagina faculdade">
      <FaixaArea area="faculdade" titulo="Faculdade" sub={subtitulo(dados, hoje)} />
      <nav aria-label="Seções da Faculdade" className="fac-abas">
        {ABAS.map(({ rota, nome, icone: Icone, fim }) => (
          <NavLink key={rota} to={rota} end={fim} className="fac-aba">
            <Icone size={16} strokeWidth={1.75} aria-hidden="true" />{nome}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
