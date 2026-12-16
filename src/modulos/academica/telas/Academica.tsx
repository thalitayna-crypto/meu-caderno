import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import { AbaCalendario } from './AbaCalendario';
import { AbaFontes } from './AbaFontes';
import { AbaIdeias } from './AbaIdeias';
import { AbaPortfolio } from './AbaPortfolio';
import { AbaProducoes } from './AbaProducoes';
import { AbaResumo } from './AbaResumo';
import { PaginaProducao } from './PaginaProducao';
import { useDadosAcademica } from './usoAcademica';
import './academica.css';

const SECOES = [
  { rota: '', nome: 'Resumo' },
  { rota: 'producoes', nome: 'Produções' },
  { rota: 'calendario', nome: 'Calendário' },
  { rota: 'portfolio', nome: 'Portfólio' },
  { rota: 'ideias', nome: 'Ideias de pesquisa' },
  { rota: 'eventos', nome: 'Onde achar eventos' },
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
      <header className="aca-faixa">
        <div>
          <h1 className="titulo titulo-pagina titulo-solto">Vida acadêmica</h1>
          <p className="aca-faixa-sub">Congressos, submissões, prazos e publicações</p>
        </div>
        <svg className="aca-faixa-enfeite" viewBox="0 0 120 90" aria-hidden="true">
          <rect x="18" y="14" width="62" height="72" rx="8" fill="#fff" opacity=".9" transform="rotate(-8 49 50)" />
          <rect x="36" y="8" width="62" height="72" rx="8" fill="#fff" stroke="#7D6BB0" strokeWidth="2" />
          <path d="M48 26h38M48 36h38M48 46h26" stroke="#B8ACDA" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="88" cy="68" r="14" fill="#7D6BB0" />
          <path d="M81 68l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </header>
      <nav aria-label="Seções da Vida acadêmica" className="aca-abas">
        {SECOES.map((s) => (
          <NavLink key={s.rota} to={s.rota ? `/academica/${s.rota}` : '/academica'} end={!s.rota}
            className={naProducao && s.rota === 'producoes' ? 'aca-aba aca-aba-ativa' : 'aca-aba'}>{s.nome}</NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
