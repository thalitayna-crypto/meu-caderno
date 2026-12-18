import { CalendarClock, RefreshCcw, History, LayoutGrid, Stethoscope, Wallet2, type LucideIcon } from 'lucide-react';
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
import logoHapvida from './logo-hapvida.png';
import { PaginaEvento } from './PaginaEvento';
import { PaginaMedico } from './PaginaMedico';
import { Painel } from './Painel';
import { type DadosSaude, useDadosSaude } from './usoSaude';
import './saude.css';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';

const SECOES: { rota: string; nome: string; icone: LucideIcon }[] = [
  { rota: '', nome: 'Painel', icone: LayoutGrid },
  { rota: 'medicos', nome: 'Meus médicos', icone: Stethoscope },
  { rota: 'agenda', nome: 'Consultas e exames', icone: CalendarClock },
  { rota: 'rotinas', nome: 'Rotinas', icone: RefreshCcw },
  { rota: 'historico', nome: 'Histórico', icone: History },
  { rota: 'plano', nome: 'Meu plano', icone: Wallet2 },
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
      <FaixaArea area="saude" titulo="Saúde" sub={dados.plano.nome} className={hapvida ? 'sau-faixa-hapvida' : undefined}>
        {hapvida && <span className="sau-faixa-logo"><img src={logoHapvida} alt="Hapvida" width={640} height={142} /></span>}
      </FaixaArea>
      <nav aria-label="Seções de Saúde" className="sau-abas">
        {SECOES.map(({ rota, nome, icone: Icone }) => (
          <NavLink key={rota} to={rota ? `/saude/${rota}` : '/saude'} end={!rota}
            className={ativa === rota ? 'sau-aba sau-aba-ativa' : 'sau-aba'}>
            <Icone size={16} strokeWidth={1.75} aria-hidden="true" />{nome}
          </NavLink>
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
