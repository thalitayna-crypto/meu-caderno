import { Award, CalendarDays, FileText, Lightbulb, Search, Sparkles, type LucideIcon } from 'lucide-react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';
import { AbaCalendario } from './AbaCalendario';
import { AbaFontes } from './AbaFontes';
import { AbaIdeias } from './AbaIdeias';
import { AbaPortfolio } from './AbaPortfolio';
import { AbaProducoes } from './AbaProducoes';
import { AbaResumo } from './AbaResumo';
import { PaginaProducao } from './PaginaProducao';
import { useDadosAcademica } from './usoAcademica';
import './academica.css';

const SECOES: { rota: string; nome: string; icone: LucideIcon }[] = [
  { rota: '', nome: 'Resumo', icone: Sparkles },
  { rota: 'producoes', nome: 'Produções', icone: FileText },
  { rota: 'calendario', nome: 'Calendário', icone: CalendarDays },
  { rota: 'portfolio', nome: 'Portfólio', icone: Award },
  { rota: 'ideias', nome: 'Ideias de pesquisa', icone: Lightbulb },
  { rota: 'eventos', nome: 'Onde achar eventos', icone: Search },
];

/** Vida acadêmica: congressos, submissões, prazos, valores e o que já foi publicado. */
export function Academica() {
  const dados = useDadosAcademica();
  if (!dados) return null;
  return (
    <Routes>
      <Route element={<CascoAcademica />}>
        <Route index element={<AbaResumo dados={dados} />} />
        <Route path="producoes" element={<AbaProducoes dados={dados} />} />
        <Route path="producao/:id" element={<PaginaProducao dados={dados} />} />
        <Route path="calendario" element={<AbaCalendario dados={dados} />} />
        <Route path="portfolio" element={<AbaPortfolio dados={dados} />} />
        <Route path="ideias" element={<AbaIdeias dados={dados} />} />
        <Route path="eventos" element={<AbaFontes dados={dados} />} />
      </Route>
      <Route path="*" element={<Navigate to="/academica" replace />} />
    </Routes>
  );
}

function CascoAcademica() {
  const { pathname } = useLocation();
  const naProducao = pathname.startsWith('/academica/producao/');
  return (
    <div className="pagina academica">
      <FaixaArea area="academica" titulo="Vida acadêmica" sub="Congressos, submissões, prazos e publicações">
        <svg className="aca-faixa-enfeite" viewBox="0 0 120 90" aria-hidden="true">
          <rect x="18" y="14" width="62" height="72" rx="8" fill="#fff" opacity=".9" transform="rotate(-8 49 50)" />
          <rect x="36" y="8" width="62" height="72" rx="8" fill="#fff" stroke="#7D6BB0" strokeWidth="2" />
          <path d="M48 26h38M48 36h38M48 46h26" stroke="#B8ACDA" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="88" cy="68" r="14" fill="#7D6BB0" />
          <path d="M81 68l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </FaixaArea>
      <nav aria-label="Seções da Vida acadêmica" className="aca-abas">
        {SECOES.map(({ rota, nome, icone: Icone }) => (
          <NavLink key={rota} to={rota ? `/academica/${rota}` : '/academica'} end={!rota}
            className={naProducao && rota === 'producoes' ? 'aca-aba aca-aba-ativa' : 'aca-aba'}>
            <Icone size={16} strokeWidth={1.75} aria-hidden="true" />{nome}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
