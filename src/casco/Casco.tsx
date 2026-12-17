import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useApp, useEstadoSync, usePreferencias } from '../estado';
import { AREAS, type Area } from '../visual/areas';
import { Droide } from '../visual/componentes/Droide';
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
            <span className="menu-ponto" style={{ background: a.cor }} aria-hidden="true" />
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
    <NavLink to={area.rota} end={area.rota === '/'} className="menu-item">
      <span className="menu-ponto" style={{ background: area.cor }} aria-hidden="true" />
      {area.nome}
    </NavLink>
  );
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
      <aside className="lateral">
        <Link to="/" className="marca-app">
          <Droide tamanho={34} />
          Meu Caderno
        </Link>
        <nav aria-label="Áreas" className="menu">
          {prontas.map((a) => <ItemDoMenu key={a.id} area={a} />)}
        </nav>
        <EmBreve areas={emBreve} />
        <div className="lateral-pe">
          <NavLink to="/configuracoes" className="menu-item menu-config">Configurações</NavLink>
          <RodapeSync />
        </div>
      </aside>

      <main className="conteudo">{children}</main>

      <div className="barra-celular">
        <div className="barra-sync"><RodapeSync /></div>
        <nav aria-label="Áreas principais" className="barra">
          {naBarra.map((a) => (
            <NavLink key={a.id} to={a.rota} end={a.rota === '/'} className="barra-item">
              <span className="menu-ponto" style={{ background: a.cor }} aria-hidden="true" />
              {a.nome}
            </NavLink>
          ))}
          <button type="button" className={noMais.some((a) => local.pathname.startsWith(a.rota)) ? 'barra-item barra-item-fora' : 'barra-item'}
            aria-haspopup="dialog" onClick={() => setMaisAberto(true)}>
            <span className="mais-pontos" aria-hidden="true">•••</span>
            Mais
          </button>
        </nav>
      </div>

      <dialog ref={dialogo} className="folha" aria-label="Mais áreas" onClose={() => setMaisAberto(false)}>
        <nav aria-label="Mais áreas" className="menu">
          {noMais.map((a) => <ItemDoMenu key={a.id} area={a} />)}
          <NavLink to="/configuracoes" className="menu-item menu-config">Configurações</NavLink>
        </nav>
        <EmBreve areas={emBreve} />
        <button type="button" className="botao botao-secundario folha-fechar" onClick={() => setMaisAberto(false)}>Fechar</button>
      </dialog>
    </div>
  );
}
