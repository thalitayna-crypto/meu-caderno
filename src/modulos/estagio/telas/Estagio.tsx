import { BookOpenText, CalendarDays, FileStack, Info, LayoutGrid, MonitorSmartphone, NotebookPen, StickyNote, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router';
import type { DiaISO } from '../../../nucleo/datas';
import { Droide } from '../../../visual/componentes/Droide';
import { useApp } from '../../../estado';
import { ESTAGIOS } from '../modelo';
import { prepararEstagio } from '../repositorios';
import { AbaAgenda } from './AbaAgenda';
import { AbaDiario } from './AbaDiario';
import { AbaDocumentos } from './AbaDocumentos';
import { AbaInformacoes } from './AbaInformacoes';
import { AbaPortal } from './AbaPortal';
import { AbaRelatorio } from './AbaRelatorio';
import { ContextoEstagio, type Reacao, useAcoesEstagio } from './contexto';
import { FolhaDia } from './FolhaDia';
import { FormConfig } from './FormConfig';
import { Painel } from './Painel';
import { Prancheta } from './pecas';
import { type DadosDoEstagio, useDadosEstagio } from './usoEstagio';
import './estagio.css';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';

const SECOES: { rota: string; nome: string; icone: LucideIcon }[] = [
  { rota: '', nome: 'Painel', icone: LayoutGrid },
  { rota: 'portal', nome: 'Chamado do portal', icone: MonitorSmartphone },
  { rota: 'documentos', nome: 'Documentação', icone: FileStack },
  { rota: 'agenda', nome: 'Agenda', icone: CalendarDays },
  { rota: 'diario', nome: 'Diário de campo', icone: NotebookPen },
  { rota: 'anotacoes', nome: 'Anotações', icone: StickyNote },
  { rota: 'relatorio', nome: 'Relatório final', icone: BookOpenText },
  { rota: 'informacoes', nome: 'Informações', icone: Info },
];

/** Estágio: documentação, agenda, diário de campo e o relatório final, com o robô organizador. */
export function Estagio() {
  const dados = useDadosEstagio();
  const [diaAberto, setDiaAberto] = useState<DiaISO | null>(null);
  const [reacao, setReacao] = useState<Reacao | null>(null);
  const reagir = useCallback((r: Omit<Reacao, 'chave'>) => setReacao({ ...r, chave: Date.now() }), []);
  const acoes = useMemo(() => ({ abrirDia: setDiaAberto, reagir, reacao }), [reagir, reacao]);
  const { db } = useApp();
  const estagio = dados?.cfg?.estagio;
  useEffect(() => {
    if (!estagio) return;
    void prepararEstagio(db, estagio).then((volta) => {
      if (volta.length) reagir({ texto: `${volta.join(', ')} ${volta.length === 1 ? 'voltou' : 'voltaram'} para a Documentação. ✓`, humor: 'feliz' });
    });
  }, [db, estagio, reagir]);
  if (!dados) return null;
  if (!dados.cfg) return <Boasvindas />;
  return (
    <ContextoEstagio.Provider value={acoes}>
      <Routes>
        <Route element={<CascoEstagio dados={dados} />}>
          <Route index element={<Painel dados={dados} />} />
          <Route path="portal" element={<AbaPortal dados={dados} />} />
          <Route path="documentos" element={<AbaDocumentos dados={dados} />} />
          <Route path="agenda" element={<AbaAgenda dados={dados} />} />
          <Route path="diario" element={<AbaDiario key="diario" dados={dados} />} />
          <Route path="anotacoes" element={<AbaDiario key="anotacoes" dados={dados} geral />} />
          <Route path="relatorio" element={<AbaRelatorio dados={dados} />} />
          <Route path="informacoes" element={<AbaInformacoes dados={dados} />} />
        </Route>
        <Route path="*" element={<Navigate to="/estagio" replace />} />
      </Routes>
      {diaAberto && <FolhaDia dados={dados} dia={diaAberto} onFechar={() => setDiaAberto(null)} />}
    </ContextoEstagio.Provider>
  );
}

/** Primeira vez: o robô pergunta qual estágio é e a configuração. */
function Boasvindas() {
  return (
    <div className="pagina estagio">
      <FaixaArea area="estagio" titulo="Estágio" sub="Configuração inicial" />
      <div className="etg-corpo">
        <div className="etg-boasvindas">
          <span className="etg-robo-corpo"><Droide tamanho={84} humor="feliz" /><span className="etg-robo-marca"><Prancheta tamanho={16} /></span></span>
          <p className="etg-boasvindas-texto">Oi! Eu vou cuidar da parte burocrática com você: documentos, assinaturas, horas e prazos. Antes de tudo, me conta: qual estágio você vai fazer?</p>
        </div>
        <section className="etg-cartao etg-config-cartao" aria-label="Configuração do estágio">
          <FormConfig textoBotao="Começar o estágio" />
        </section>
      </div>
    </div>
  );
}

function CascoEstagio({ dados }: { dados: DadosDoEstagio }) {
  const { pathname } = useLocation();
  const info = ESTAGIOS[dados.cfg!.estagio];
  return (
    <div className="pagina estagio">
      <FaixaArea area="estagio" titulo="Estágio" sub={`${info.titulo} · ${info.semestre}º semestre`}>
        <span className="etg-faixa-selo" aria-hidden="true">{dados.cfg!.estagio}</span>
      </FaixaArea>
      <nav aria-label="Seções do Estágio" className="etg-abas">
        {SECOES.map(({ rota, nome, icone: Icone }) => (
          <NavLink key={rota} to={rota ? `/estagio/${rota}` : '/estagio'} end={!rota} className="etg-aba">
            <Icone size={16} strokeWidth={1.75} aria-hidden="true" />{nome}
          </NavLink>
        ))}
      </nav>
      <div className="etg-corpo"><Outlet /></div>
      {pathname !== '/estagio' && pathname !== '/estagio/' && <RecadoDoRobo />}
    </div>
  );
}

/** Fora do Painel, o robô comenta num recadinho (status de documento, dia registrado…). */
function RecadoDoRobo() {
  const { reacao } = useAcoesEstagio();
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
    <div className="etg-recado" role="status">
      <Droide tamanho={44} humor={reacao.humor} />
      <p>{reacao.texto}</p>
      <button type="button" className="etg-icone" aria-label="Fechar recado" onClick={() => setVisivel(false)}>×</button>
    </div>
  );
}
