import { useCallback, useEffect, useMemo, useState } from 'react';
import { Droide } from '../../../visual/componentes/Droide';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import type { Evento } from '../modelo';
import { AbaAgenda } from './AbaAgenda';
import { AbaHistorico } from './AbaHistorico';
import { AbaMedicos } from './AbaMedicos';
import { AbaPlano } from './AbaPlano';
import { AbaRotinas } from './AbaRotinas';
import { ContextoSaude, type Reacao, useAcoesSaude } from './contexto';
import { FolhaEvento } from './FolhaEvento';
import logoHapvida from './logo-hapvida.webp';
import { PaginaEvento } from './PaginaEvento';
import { PaginaMedico } from './PaginaMedico';
import { Painel } from './Painel';
import { type DadosSaude, useDadosSaude } from './usoSaude';
import './saude.css';

const SECOES = [
  { rota: '', nome: 'Painel' },
  { rota: 'medicos', nome: 'Meus médicos' },
  { rota: 'agenda', nome: 'Consultas e exames' },
  { rota: 'rotinas', nome: 'Rotinas' },
  { rota: 'historico', nome: 'Histórico' },
  { rota: 'plano', nome: 'Meu plano' },
];

/** Saúde: médicos de confiança, consultas e exames, rotinas, histórico e o plano. */
export function Saude() {
  const dados = useDadosSaude();
  if (!dados) return null;
  return <SaudeComDados dados={dados} />;
}

function SaudeComDados({ dados }: { dados: DadosSaude }) {
  const [agendar, setAgendar] = useState<{ predefinido?: Partial<Evento> } | null>(null);
  const [reacao, setReacao] = useState<Reacao | null>(null);
  const reagir = useCallback((r: Omit<Reacao, 'chave'>) => setReacao({ ...r, chave: Date.now() }), []);
  const acoes = useMemo(() => ({ agendar: (predefinido?: Partial<Evento>) => setAgendar({ predefinido }), reagir, reacao }), [reagir, reacao]);
  return (
    <ContextoSaude.Provider value={acoes}>
      <Routes>
        <Route element={<CascoSaude dados={dados} />}>
          <Route index element={<Painel dados={dados} />} />
          <Route path="medicos" element={<AbaMedicos dados={dados} />} />
          <Route path="medico/:id" element={<PaginaMedico dados={dados} />} />
          <Route path="agenda" element={<AbaAgenda dados={dados} />} />
          <Route path="consulta/:id" element={<PaginaEvento dados={dados} />} />
          <Route path="rotinas" element={<AbaRotinas dados={dados} />} />
          <Route path="historico" element={<AbaHistorico dados={dados} />} />
          <Route path="plano" element={<AbaPlano dados={dados} />} />
        </Route>
        <Route path="*" element={<Navigate to="/saude" replace />} />
      </Routes>
      {agendar && (
        <FolhaEvento dados={dados} predefinido={agendar.predefinido} onFechar={() => setAgendar(null)}
          onCriado={() => reagir({ texto: 'Agendado e já está no seu calendário. Eu te lembro no dia.', humor: 'feliz' })} />
      )}
    </ContextoSaude.Provider>
  );
}

function CascoSaude({ dados }: { dados: DadosSaude }) {
  const { pathname } = useLocation();
  const ativa = pathname.startsWith('/saude/medico/') ? 'medicos' : pathname.startsWith('/saude/consulta/') ? 'agenda' : null;
  const hapvida = /hapvida/i.test(dados.plano.nome);
  return (
    <div className="pagina saude">
      <header className={`sau-faixa${hapvida ? ' sau-faixa-hapvida' : ''}`}>
        <div className="sau-faixa-texto">
          <h1 className="titulo titulo-pagina titulo-solto">Saúde</h1>
          <p className="sau-faixa-sub">{dados.plano.nome}</p>
        </div>
        {hapvida && <span className="sau-faixa-logo"><img src={logoHapvida} alt="Hapvida" width={640} height={142} /></span>}
      </header>
      <nav aria-label="Seções de Saúde" className="sau-abas">
        {SECOES.map((s) => (
          <NavLink key={s.rota} to={s.rota ? `/saude/${s.rota}` : '/saude'} end={!s.rota}
            className={ativa === s.rota ? 'sau-aba sau-aba-ativa' : 'sau-aba'}>{s.nome}</NavLink>
        ))}
      </nav>
      <div className="sau-corpo"><Outlet /></div>
      {pathname !== '/saude' && pathname !== '/saude/' && <RecadoDoRobo />}
    </div>
  );
}

/** Fora do Painel, o robô aparece num recadinho quando reage a algo (agendar, avaliar). */
function RecadoDoRobo() {
  const { reacao } = useAcoesSaude();
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    if (!reacao) return;
    const resta = 6000 - (Date.now() - reacao.chave);
    if (resta <= 0) return;
    setVisivel(true);
    const t = setTimeout(() => setVisivel(false), resta);
    return () => clearTimeout(t);
  }, [reacao]);
  if (!visivel || !reacao) return null;
  return (
    <div className="sau-recado" role="status">
      <Droide tamanho={44} humor={reacao.humor} />
      <p>{reacao.texto}</p>
      <button type="button" className="sau-icone" aria-label="Fechar recado" onClick={() => setVisivel(false)}>×</button>
    </div>
  );
}
