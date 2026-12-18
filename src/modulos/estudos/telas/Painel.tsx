import { Link } from 'react-router';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { formatarMinutos, sequencia, somaMinutos } from '../regras';
import { CabecalhoVivo } from './CabecalhoVivo';
import { CartaoCurso, CartaoProjeto } from './Cartoes';
import { useAcoesEstudos } from './contexto';
import { Anel } from './pecas';
import { type DadosEstudos, usePeriodos } from './usoEstudos';
import { useState } from 'react';
import { FolhaCurso, FolhaLancarCurso } from './FolhaCurso';
import type { Curso } from '../modelo';

/** Painel: o robô, os hiperfocos, o que está em andamento e os números da semana. */
export function Painel({ dados }: { dados: DadosEstudos }) {
  const per = usePeriodos();
  const { registrar } = useAcoesEstudos();
  const [editar, setEditar] = useState<Curso | null>(null);
  const [lancar, setLancar] = useState<Curso | null>(null);
  const minSemana = somaMinutos(dados.sessoes, per.semana, per.fimSemana);
  const minMes = somaMinutos(dados.sessoes, per.mes, per.fimMes);
  const seq = sequencia(dados.sessoes, per.hoje);
  const pct = dados.meta ? (minSemana / dados.meta) * 100 : 0;
  const cursos = dados.cursos.filter((c) => c.status === 'ativo').slice(0, 2);
  const projetos = dados.projetos.filter((p) => p.status === 'ativo').slice(0, 2);
  const topicosMes = dados.projetos.flatMap((p) => p.topicos).filter((t) => t.feitoEm && t.feitoEm >= per.mes && t.feitoEm <= per.fimMes).length;

  return (
    <>
      <CabecalhoVivo dados={dados} />

      <section className="est-numeros" aria-label="Números da semana">
        <Anel pct={pct} rotulo="Meta da semana" cor={pct >= 100 ? '#E0603A' : '#7B4BB5'}>
          <strong>{formatarMinutos(minSemana)}</strong>
          <span>de {formatarMinutos(dados.meta)}</span>
        </Anel>
        <dl className="est-numeros-lista">
          <div><dt>Este mês</dt><dd>{formatarMinutos(minMes)}</dd></div>
          <div><dt>Tópicos no mês</dt><dd>{topicosMes}</dd></div>
          <div className={seq >= 2 ? 'est-fogo' : ''}><dt>Sequência</dt><dd>{seq} {seq === 1 ? 'dia' : 'dias'}{seq >= 2 ? ' 🔥' : ''}</dd></div>
        </dl>
        {pct >= 100 && <p className="est-meta-batida">Meta da semana batida!</p>}
      </section>

      <section aria-labelledby="est-andamento">
        <div className="est-secao-topo">
          <h2 id="est-andamento" className="titulo titulo-secao">Em andamento</h2>
          {dados.cursos.length + dados.projetos.length > 0 && <Link to="/estudos/cursos" className="est-link">Todos os cursos</Link>}
        </div>
        {cursos.length + projetos.length === 0 ? (
          <div className="est-grade-vazia">
            <Link to="/estudos/cursos" className="est-atalho-grande"><strong>Cadastrar um curso</strong><span>Preço, certificado e progresso</span></Link>
            <Link to="/estudos/faculdade" className="est-atalho-grande"><strong>Montar um mini-projeto</strong><span>Cole a ementa e estude por tópicos</span></Link>
          </div>
        ) : (
          <div className="est-grade">
            {cursos.map((c) => (
              <CartaoCurso key={c.id} curso={c} dados={dados} onRegistrar={() => registrar({ cursoId: c.id })} onEditar={() => setEditar(c)} onLancar={() => setLancar(c)} />
            ))}
            {projetos.map((p) => <CartaoProjeto key={p.id} projeto={p} dados={dados} />)}
          </div>
        )}
      </section>

      {dados.sessoes.length > 0 && (
        <section aria-labelledby="est-ultimos">
          <div className="est-secao-topo">
            <h2 id="est-ultimos" className="titulo titulo-secao">Últimos registros</h2>
            <Link to="/estudos/diario" className="est-link">Diário</Link>
          </div>
          <ul className="est-ultimos">
            {dados.sessoes.slice(0, 3).map((s) => (
              <li key={s.id}>
                <span className="est-ultimo-tempo">{s.minutos ? formatarMinutos(s.minutos) : '—'}</span>
                <span>{s.estudei || s.aprendi || 'Estudo registrado'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <BotaoFlutuante texto="Registrar estudo" onClick={() => registrar()} />
      {editar && <FolhaCurso dados={dados} curso={editar} onFechar={() => setEditar(null)} />}
      {lancar && <FolhaLancarCurso dados={dados} curso={lancar} onFechar={() => setLancar(null)} />}
    </>
  );
}
