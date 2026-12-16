import { type ReactElement, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router';
import { Droide } from '../../../visual/componentes/Droide';
import { Folha } from '../../../visual/componentes/Folha';
import { NOME_DO_CARGO, NOME_DO_SETOR, NOME_DO_TURNO, type PerfilTrabalho } from '../modelo';
import { secoesDoCargo } from '../regras';
import { AbaCalendario } from './AbaCalendario';
import { AbaContatos } from './AbaContatos';
import { AbaCrianca } from './AbaCrianca';
import { AbaDemandas } from './AbaDemandas';
import { AbaDiario } from './AbaDiario';
import { AbaInicio } from './AbaInicio';
import { AbaMateriais } from './AbaMateriais';
import { AbaNotas } from './AbaNotas';
import { AbaPais } from './AbaPais';
import { AbaProjetos } from './AbaProjetos';
import { FormPerfil } from './FormPerfil';
import { type DadosTrabalho, useDadosTrabalho } from './usoTrabalho';
import logoEscola from './logo-escola.webp';
import './trabalho.css';

const NOME_DA_ESCOLA = 'Centro Educacional São Francisco';
/** A logo aparece quando a escola do perfil é o CESF. */
const temLogo = (p: PerfilTrabalho) => /cesf|s[aã]o francisco/i.test(p.escola ?? '');

/** Área Trabalho: perfil na primeira vez; depois, abas que mudam com o cargo (apoio ou sala). */
export function Trabalho() {
  const dados = useDadosTrabalho();
  if (!dados) return null;
  if (!dados.perfil) return <PrimeiraVez />;
  const perfil = dados.perfil;
  const apoio = perfil.cargo === 'apoio';
  const so = (cond: boolean, el: ReactElement) => (cond ? el : <Navigate to="/trabalho" replace />);
  return (
    <Routes>
      <Route element={<CascoTrabalho perfil={perfil} />}>
        <Route index element={<AbaInicio dados={dados} perfil={perfil} />} />
        <Route path="calendario" element={<AbaCalendario dados={dados} />} />
        <Route path="demandas" element={<AbaDemandas dados={dados} />} />
        <Route path="pais" element={so(apoio, <AbaPais dados={dados} />)} />
        <Route path="crianca" element={so(apoio, <AbaCrianca dados={dados} perfil={perfil} />)} />
        <Route path="projetos" element={so(!apoio, <AbaProjetos dados={dados} />)} />
        <Route path="ideias" element={so(!apoio, <AbaNotas dados={dados} categorias={['ideia']} vazio="Guarde aqui ideias de atividades, brincadeiras e recursos." />)} />
        <Route path="materiais" element={so(!apoio, <AbaMateriais dados={dados} />)} />
        <Route path="diario" element={<AbaDiario dados={dados} />} />
        <Route path="anotacoes" element={<AbaNotas dados={dados} categorias={['reuniao', 'recado', 'observacao']} vazio="Anote o que foi falado em reuniões e formações, recados da escola e observações." />} />
        <Route path="contatos" element={<AbaContatos dados={dados} />} />
      </Route>
      <Route path="*" element={<Navigate to="/trabalho" replace />} />
    </Routes>
  );
}

function PrimeiraVez() {
  return (
    <div className="pagina trabalho">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina titulo-solto">Trabalho</h1>
      </header>
      <div className="trab-corpo">
        <section className="trab-cartao trab-boas-vindas" aria-label="Perfil de trabalho">
          <div className="trab-boas-vindas-topo">
            <Droide tamanho={64} humor="feliz" />
            <div>
              <h2 className="titulo titulo-secao">Como é o seu trabalho?</h2>
              <p className="nota">Isso escolhe as seções que aparecem. Dá para mudar depois sem perder nada.</p>
            </div>
          </div>
          <FormPerfil onSalvo={() => undefined} />
        </section>
      </div>
    </div>
  );
}

/** "CESF · Auxiliar de apoio · Educação Infantil · Tarde, 13:00–17:30" */
export function linhaDoPerfil(p: PerfilTrabalho): string {
  const horario = p.entrada && p.saida ? `, ${p.entrada}–${p.saida}` : '';
  return [p.escola, NOME_DO_CARGO[p.cargo], NOME_DO_SETOR[p.setor], `${NOME_DO_TURNO[p.turno]}${horario}`].filter(Boolean).join(' · ');
}

function CascoTrabalho({ perfil }: { perfil: PerfilTrabalho }) {
  const [editando, setEditando] = useState(false);
  return (
    <div className="pagina trabalho">
      <header className={`trab-faixa-escola${temLogo(perfil) ? ' trab-faixa-com-logo' : ''}`}>
        <div className="trab-faixa-texto">
          <h1 className="titulo titulo-pagina titulo-solto">Trabalho</h1>
          <p className="trab-perfil-linha">{linhaDoPerfil(perfil)}</p>
          <button type="button" className="trab-link" onClick={() => setEditando(true)}>Editar perfil de trabalho</button>
        </div>
        {temLogo(perfil) && <img className="trab-logo" src={logoEscola} alt={`Logo do ${NOME_DA_ESCOLA}`} width={500} height={265} />}
      </header>
      <nav aria-label="Seções do Trabalho" className="trab-abas">
        {secoesDoCargo(perfil.cargo, perfil.setor).map((s) => (
          <NavLink key={s.rota} to={s.rota ? `/trabalho/${s.rota}` : '/trabalho'} end={!s.rota} className="trab-aba">{s.nome}</NavLink>
        ))}
      </nav>
      <Outlet />
      {editando && (
        <Folha titulo="Perfil de trabalho" onFechar={() => setEditando(false)}>
          <FormPerfil perfil={perfil} onSalvo={() => setEditando(false)} onCancelar={() => setEditando(false)} />
        </Folha>
      )}
    </div>
  );
}

export type { DadosTrabalho };
