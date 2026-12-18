import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useApp, useEstadoSync, usePreferencias } from '../estado';
import { AREAS, type Area } from '../visual/areas';
import { LogoThali } from '../visual/componentes/LogoThali';
import { IconeArea } from '../visual/componentes/IconeArea';
import { COPIA_DE_TESTE, ENDERECO_DO_APP } from '../servicos';
import { textoDoEstado } from './textoDoEstado';

/** Áreas que ainda não existem: um texto recolhido, nunca um link para um beco sem saída. */
function EmBreve({ areas }: { areas: Area[] }) {
  if (!areas.length) return null;
  return (
    <details className="em-breve">
      <summary>Em breve</summary>
      <ul>
        {areas.map((a) => (
          <li key={a.id}>
            <IconeArea id={a.id} tamanho={16} />
            {a.nome}
          </li>
        ))}
      </ul>
    </details>
  );
}

function RodapeSync() {
  const { motor } = useApp();
  const estado = useEstadoSync();
  if (!motor && COPIA_DE_TESTE) {
    return (
      <p className="rodape-sync rodape-teste" role="status">
        <span className="sinal sinal-desconectado" aria-hidden="true" />
        Cópia de teste, sem Dropbox · <a href={ENDERECO_DO_APP}>abrir o app de verdade</a>
      </p>
    );
  }
  // Sem Dropbox configurado não há o que conectar: o rodapé não convida a nada.
  if (!motor) return null;
  const texto = textoDoEstado(estado);
  const precisaAgir = estado.tipo === 'desconectado' || estado.tipo === 'reconectar';
  return (
    <p className="rodape-sync" role="status">
      <span className={`sinal sinal-${estado.tipo}`} aria-hidden="true" />
      {precisaAgir ? <Link to="/configuracoes">{texto}</Link> : texto}
    </p>
  );
}

function ItemDoMenu({ area }: { area: Area }) {
  return (
    <NavLink to={area.rota} end={area.rota === '/'} className="menu-item" title={area.nome}>
      <IconeArea id={area.id} tamanho={18} />
      <span className="menu-rotulo">{area.nome}</span>
    </NavLink>
  );
}

/**
 * A pílula vinho que fica sob a aba aberta e desliza até a próxima quando a área muda:
 * o único movimento do casco. Mede a aba ativa a cada troca de rota e a cada mudança de largura.
 */
function usePilulaDaAba(pathname: string, abas: string) {
  const nav = useRef<HTMLElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const medir = () => {
      const ativa = el.querySelector<HTMLElement>('.menu-item.active');
      setPos(ativa ? { x: ativa.offsetLeft, y: ativa.offsetTop, w: ativa.offsetWidth, h: ativa.offsetHeight } : null);
    };
    medir();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', medir);
      return () => window.removeEventListener('resize', medir);
    }
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [pathname, abas]);
  return { nav, pos };
}

export function Casco({ children }: { children: ReactNode }) {
  const prefs = usePreferencias();
  const ocultas = new Set(prefs?.areasOcultas ?? []);
  const visiveis = AREAS.filter((a) => a.id === 'hoje' || !ocultas.has(a.id));
  const prontas = visiveis.filter((a) => a.pronta);
  const emBreve = visiveis.filter((a) => !a.pronta);
  // No celular cabem 4 áreas e o "Mais"; as outras ficam na folha do Mais.
  const naBarra = prontas.slice(0, 4);
  const noMais = prontas.slice(4);
  const [maisAberto, setMaisAberto] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const local = useLocation();
  // A lista de abas entra na dependência: o menu só existe depois que as preferências chegam.
  const { nav, pos } = usePilulaDaAba(local.pathname, prefs ? prontas.map((a) => a.id).join() : '');

  useEffect(() => setMaisAberto(false), [local.pathname]);
  useEffect(() => {
    const d = dialogo.current;
    if (!d?.showModal) return;
    if (maisAberto && !d.open) d.showModal();
    if (!maisAberto && d.open) d.close();
  }, [maisAberto]);

  // Espera as preferências para o menu não piscar mostrando áreas ocultas.
  if (!prefs) return null;

  return (
    <div className="casco">
      <header className="topo">
        <div className="topo-faixa">
          <Link to="/" className="marca-app">
            <LogoThali />
          </Link>
          <nav aria-label="Áreas" className="abas-topo" ref={nav}>
            {pos && <span className="topo-pilula" aria-hidden="true" style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, width: pos.w, height: pos.h }} />}
            {prontas.map((a) => <ItemDoMenu key={a.id} area={a} />)}
          </nav>
          <div className="topo-direita">
            <EmBreve areas={emBreve} />
            <RodapeSync />
            <NavLink to="/configuracoes" className="topo-config" aria-label="Configurações" title="Configurações">
              <IconeArea id="configuracoes" />
            </NavLink>
          </div>
        </div>
        <div className="babado" aria-hidden="true" />
      </header>

      <main className="conteudo" key={local.pathname.split('/')[1] || 'hoje'}>{children}</main>

      <div className="barra-celular">
        <nav aria-label="Áreas principais" className="barra">
          {naBarra.map((a) => (
            <NavLink key={a.id} to={a.rota} end={a.rota === '/'} className="barra-item">
              <IconeArea id={a.id} tamanho={22} />
              {a.nome}
            </NavLink>
          ))}
          <button type="button" className={noMais.some((a) => local.pathname.startsWith(a.rota)) ? 'barra-item barra-item-fora' : 'barra-item'}
            aria-haspopup="dialog" onClick={() => setMaisAberto(true)}>
            <IconeArea id="mais" tamanho={22} />
            Mais
          </button>
        </nav>
      </div>

      <dialog ref={dialogo} className="folha" aria-label="Mais áreas" onClose={() => setMaisAberto(false)}>
        <nav aria-label="Mais áreas" className="menu">
          {noMais.map((a) => <ItemDoMenu key={a.id} area={a} />)}
          <NavLink to="/configuracoes" className="menu-item"><IconeArea id="configuracoes" /><span className="menu-rotulo">Configurações</span></NavLink>
        </nav>
        <EmBreve areas={emBreve} />
        <button type="button" className="botao botao-secundario folha-fechar" onClick={() => setMaisAberto(false)}>Fechar</button>
      </dialog>
    </div>
  );
}
