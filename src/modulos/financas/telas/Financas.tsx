import { Navigate, NavLink, Route, Routes } from 'react-router';
import { Categorias } from './Categorias';
import { Contas } from './Contas';
import { useLancador } from './Lancador';
import { Movimentacoes } from './Movimentacoes';
import { Recorrentes } from './Recorrentes';
import './financas.css';

const ABAS = [
  { rota: '/financas', titulo: 'Resumo' },
  { rota: '/financas/movimentacoes', titulo: 'Movimentações' },
  { rota: '/financas/contas', titulo: 'Contas' },
  { rota: '/financas/categorias', titulo: 'Categorias' },
  { rota: '/financas/recorrentes', titulo: 'Recorrentes' },
];

/** Lugar de cada aba até a tarefa dela chegar. */
function TituloDaAba({ titulo }: { titulo: string }) {
  return <h2 className="titulo titulo-secao">{titulo}</h2>;
}

/** Área Finanças: abas em pílula, uma rota por aba e o botão "Lançar" sempre à mão. */
export function Financas() {
  const { abrir } = useLancador();
  return (
    <div className="pagina financas">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina titulo-solto">Finanças</h1>
      </header>
      <nav aria-label="Seções de Finanças" className="abas">
        {ABAS.map((a) => (
          <NavLink key={a.rota} to={a.rota} end className="aba">{a.titulo}</NavLink>
        ))}
      </nav>
      <div className="pagina-corpo">
        <Routes>
          <Route index element={<TituloDaAba titulo="Resumo" />} />
          <Route path="movimentacoes" element={<Movimentacoes />} />
          <Route path="contas" element={<Contas />} />
          <Route path="categorias" element={<Categorias />} />
          <Route path="recorrentes" element={<Recorrentes />} />
          <Route path="*" element={<Navigate to="/financas" replace />} />
        </Routes>
      </div>
      <button type="button" className="botao botao-principal lancar" onClick={() => abrir()}>Lançar</button>
    </div>
  );
}
