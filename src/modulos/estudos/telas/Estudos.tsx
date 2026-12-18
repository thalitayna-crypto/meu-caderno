import { BookMarked, Layers, Library, MonitorPlay, NotebookPen, Sparkles, type LucideIcon } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import type { Foco, Sessao } from '../modelo';
import { formatarMinutos } from '../regras';
import { AbaBiblioteca } from './AbaBiblioteca';
import { AbaCursos } from './AbaCursos';
import { AbaDiario } from './AbaDiario';
import { AbaFaculdade } from './AbaFaculdade';
import { AbaInteresses } from './AbaInteresses';
import { ContextoEstudos, type Reacao } from './contexto';
import { FolhaFoco } from './FolhaFoco';
import { FolhaRegistro } from './FolhaRegistro';
import { PaginaProjeto } from './PaginaProjeto';
import { Painel } from './Painel';
import { type DadosEstudos, useDadosEstudos } from './usoEstudos';
import './estudos.css';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';

const SECOES: { rota: string; nome: string; icone: LucideIcon }[] = [
  { rota: '', nome: 'Painel', icone: Sparkles },
  { rota: 'cursos', nome: 'Cursos', icone: MonitorPlay },
  { rota: 'faculdade', nome: 'Faculdade particular', icone: BookMarked },
  { rota: 'interesses', nome: 'Interesses', icone: Layers },
  { rota: 'biblioteca', nome: 'Biblioteca', icone: Library },
  { rota: 'diario', nome: 'Diário e histórico', icone: NotebookPen },
];

/** Estudos: o robô no centro, hiperfocos, cursos, faculdade particular, interesses, biblioteca e diário. */
export function Estudos() {
  const dados = useDadosEstudos();
  if (!dados) return null;
  return <EstudosComDados dados={dados} />;
}

function EstudosComDados({ dados }: { dados: DadosEstudos }) {
  const [registro, setRegistro] = useState<{ predefinido?: Partial<Sessao> } | null>(null);
  const [foco, setFoco] = useState<{ periodo: Foco['periodo']; areaId?: string } | null>(null);
  const [reacao, setReacao] = useState<Reacao | null>(null);
  const reagir = useCallback((r: Omit<Reacao, 'chave'>) => setReacao({ ...r, chave: Date.now() }), []);
  const acoes = useMemo(() => ({
    registrar: (predefinido?: Partial<Sessao>) => setRegistro({ predefinido }),
    escolherFoco: (periodo: Foco['periodo'], areaId?: string) => setFoco({ periodo, areaId }),
    reagir, reacao,
  }), [reagir, reacao]);

  return (
    <ContextoEstudos.Provider value={acoes}>
      <Routes>
        <Route element={<CascoEstudos />}>
          <Route index element={<Painel dados={dados} />} />
          <Route path="cursos" element={<AbaCursos dados={dados} />} />
          <Route path="faculdade" element={<AbaFaculdade dados={dados} />} />
          <Route path="projeto/:id" element={<PaginaProjeto dados={dados} />} />
          <Route path="interesses" element={<AbaInteresses dados={dados} />} />
          <Route path="biblioteca" element={<AbaBiblioteca dados={dados} />} />
          <Route path="diario" element={<AbaDiario dados={dados} />} />
        </Route>
        <Route path="*" element={<Navigate to="/estudos" replace />} />
      </Routes>
      {registro && (
        <FolhaRegistro dados={dados} predefinido={registro.predefinido} onFechar={() => setRegistro(null)}
          onSalvo={(min) => reagir(min
            ? { texto: `Anotado! +${formatarMinutos(min)} de estudo. Cérebro agradece.`, humor: 'orgulhoso', festa: true }
            : { texto: 'Anotado no diário. Quer que eu lembre disso depois? Está tudo no Diário.', humor: 'feliz' })} />
      )}
      {foco && (
        <FolhaFoco dados={dados} periodo={foco.periodo} areaInicial={foco.areaId} onFechar={() => setFoco(null)}
          onTrocado={(nome) => reagir({ texto: `Modo ${nome} ativado! Bora?`, humor: 'focado', festa: true })} />
      )}
    </ContextoEstudos.Provider>
  );
}

function CascoEstudos() {
  const { pathname } = useLocation();
  const noProjeto = pathname.startsWith('/estudos/projeto/');
  return (
    <div className="pagina estudos">
      <FaixaArea area="estudos" titulo="Estudos" sub="Hiperfocos, cursos e o que você aprende" />
      <nav aria-label="Seções de Estudos" className="est-abas">
        {SECOES.map(({ rota, nome, icone: Icone }) => (
          <NavLink key={rota} to={rota ? `/estudos/${rota}` : '/estudos'} end={!rota}
            className={noProjeto && rota === 'faculdade' ? 'est-aba est-aba-ativa' : 'est-aba'}>
            <Icone size={16} strokeWidth={1.75} aria-hidden="true" />{nome}
          </NavLink>
        ))}
      </nav>
      <div className="est-corpo"><Outlet /></div>
    </div>
  );
}
