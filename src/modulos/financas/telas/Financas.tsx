import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { Categorias } from './Categorias';
import { Contas } from './Contas';
import { useLancador } from './Lancador';
import { Movimentacoes } from './Movimentacoes';
import { Recorrentes } from './Recorrentes';
import { Resumo } from './Resumo';
import { FaixaArea } from '../../../visual/componentes/FaixaArea';
import './financas.css';

const ABAS = [
  { rota: '/financas', titulo: 'Resumo' },
  { rota: '/financas/movimentacoes', titulo: 'Movimentações' },
  { rota: '/financas/contas', titulo: 'Contas' },
  { rota: '/financas/categorias', titulo: 'Categorias' },
  { rota: '/financas/recorrentes', titulo: 'Recorrentes' },
];

/** No celular o botão "Lançar" sai da frente enquanto a pessoa rola para baixo lendo, e volta ao rolar para cima. */
function useRolandoParaBaixo(): boolean {
  const [baixo, setBaixo] = useState(false);
  useEffect(() => {
    let anterior = window.scrollY;
    const aoRolar = () => {
      const atual = window.scrollY;
      if (Math.abs(atual - anterior) < 8) return;
      setBaixo(atual > anterior && atual > 80);
      anterior = atual;
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);
  return baixo;
}

/** Área Finanças: abas em pílula, uma rota por aba e o botão "Lançar" sempre à mão. */
export function Financas() {
  const { abrir } = useLancador();
  const escondido = useRolandoParaBaixo();
  return (
    <div className="pagina financas">
      <FaixaArea area="financas" titulo="Finanças" sub="Saldo, gastos e o que sobra até o fim do mês" />
      <nav aria-label="Seções de Finanças" className="abas">
        {ABAS.map((a) => (
          <NavLink key={a.rota} to={a.rota} end className="aba">{a.titulo}</NavLink>
        ))}
      </nav>
      <div className="pagina-corpo">
        <Routes>
          <Route index element={<Resumo />} />
          <Route path="movimentacoes" element={<Movimentacoes />} />
          <Route path="contas" element={<Contas />} />
          <Route path="categorias" element={<Categorias />} />
          <Route path="recorrentes" element={<Recorrentes />} />
          <Route path="*" element={<Navigate to="/financas" replace />} />
        </Routes>
      </div>
      <button type="button" className={`botao botao-principal lancar${escondido ? ' lancar-escondido' : ''}`} onClick={() => abrir()}>
        <svg className="lancar-icone" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
        <span className="lancar-texto">Lançar</span>
      </button>
    </div>
  );
}
