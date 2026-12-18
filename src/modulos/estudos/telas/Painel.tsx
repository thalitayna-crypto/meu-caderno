import { Link } from 'react-router';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { diaDaSemanaCurto, formatarDiaCurto, formatarMes, mesDe, somarDias } from '../../../nucleo/datas';
import { NOME_DA_ENERGIA } from '../modelo';
import { areaDaSessao, formatarMinutos, minutosPorArea, sequencia, somaMinutos } from '../regras';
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
  // Os sete dias da semana, com o tempo de cada um, para o gráfico de colunas.
  const dias = Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(per.semana, i);
    return { dia, min: somaMinutos(dados.sessoes, dia, dia) };
  });
  const maiorDia = Math.max(60, ...dias.map((d) => d.min));
  const porArea = [...minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.mes, per.fimMes)]
    .map(([id, min]) => ({ area: dados.areas.find((a) => a.id === id), min }))
    .filter((x) => x.area)
    .sort((a, b) => b.min - a.min);
  const totalAreas = porArea.reduce((t, x) => t + x.min, 0);
  const quandoFoi = (dia: string) => (dia === per.hoje ? 'Hoje' : dia === per.ontem ? 'Ontem' : formatarDiaCurto(dia));
  const topicosMes = dados.projetos.flatMap((p) => p.topicos).filter((t) => t.feitoEm && t.feitoEm >= per.mes && t.feitoEm <= per.fimMes).length;

  return (
    <>
      <CabecalhoVivo dados={dados} />

      <section className="est-numeros" aria-label="Números da semana">
        <div className="est-numeros-topo">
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
        </div>

        <div className="est-semana">
          <h3 className="est-mini-titulo">Esta semana</h3>
          <ol className="est-colunas" aria-label={`Tempo por dia: ${dias.map((d) => `${diaDaSemanaCurto(d.dia)} ${d.min ? formatarMinutos(d.min) : 'nada'}`).join(', ')}`}>
            {dias.map(({ dia, min }) => (
              <li key={dia} data-hoje={dia === per.hoje || undefined} data-futuro={dia > per.hoje || undefined} aria-hidden="true">
                <span className="est-coluna-valor">{min ? formatarMinutos(min) : ''}</span>
                <span className="est-coluna-trilho"><span style={{ height: `${(min / maiorDia) * 100}%` }} /></span>
                <span className="est-coluna-dia">{diaDaSemanaCurto(dia)}</span>
              </li>
            ))}
          </ol>
        </div>

        {porArea.length > 0 && (
          <div className="est-areas-mes">
            <h3 className="est-mini-titulo">Tempo por área em {formatarMes(mesDe(per.hoje)).split(' ')[0]}</h3>
            <div className="est-areas-mes-barra" role="img" aria-label={porArea.map((x) => `${x.area!.nome} ${formatarMinutos(x.min)}`).join(', ')}>
              {porArea.map((x) => <span key={x.area!.id} style={{ flexGrow: x.min, background: x.area!.cor }} />)}
            </div>
            <ul className="est-areas-mes-legenda" aria-hidden="true">
              {porArea.map((x) => (
                <li key={x.area!.id}>
                  <span className="est-ponto" style={{ background: x.area!.cor }} />
                  {x.area!.nome} <strong>{formatarMinutos(x.min)}</strong>
                  <span className="est-areas-mes-pct">{Math.round((x.min / totalAreas) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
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
            {dados.sessoes.slice(0, 4).map((s) => {
              const area = dados.areas.find((a) => a.id === areaDaSessao(s, dados.cursos, dados.projetos));
              const origem = dados.cursos.find((c) => c.id === s.cursoId)?.titulo ?? dados.projetos.find((p) => p.id === s.projetoId)?.titulo;
              return (
                <li key={s.id} style={{ ['--cor' as string]: area?.cor ?? '#B9A8D6' }}>
                  <span className="est-ultimo-quando">{quandoFoi(s.dia)}</span>
                  <span className="est-ultimo-ponto" aria-hidden="true" />
                  <span className="est-ultimo-texto">
                    <span className="est-ultimo-titulo">{s.estudei || s.aprendi || 'Estudo registrado'}</span>
                    <span className="est-sub">
                      {[area?.nome, origem, s.energia ? NOME_DA_ENERGIA[s.energia] : undefined].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="est-ultimo-tempo">{s.minutos ? formatarMinutos(s.minutos) : '—'}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <BotaoFlutuante texto="Registrar estudo" onClick={() => registrar()} />
      {editar && <FolhaCurso dados={dados} curso={editar} onFechar={() => setEditar(null)} />}
      {lancar && <FolhaLancarCurso dados={dados} curso={lancar} onFechar={() => setLancar(null)} />}
    </>
  );
}
