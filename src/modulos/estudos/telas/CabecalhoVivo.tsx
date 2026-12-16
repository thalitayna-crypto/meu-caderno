import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Droide } from '../../../visual/componentes/Droide';
import type { Area, Foco } from '../modelo';
import { falas, focoAtual, formatarMinutos, minutosPorArea, proximoTopico, sequencia, somaMinutos, trocas } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { useAcoesEstudos } from './contexto';
import { Barra } from './pecas';
import { type DadosEstudos, usePeriodos } from './usoEstudos';

const CORES_FESTA = ['#E0603A', '#3F7BD9', '#2BA39A', '#D9A521', '#7D6BB0', '#C0517A'];

/** O robô com o balão de pensamento e os dois cartões de hiperfoco. */
export function CabecalhoVivo({ dados }: { dados: DadosEstudos }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const per = usePeriodos();
  const { registrar, escolherFoco, reacao } = useAcoesEstudos();
  const [indice, setIndice] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [toque, setToque] = useState(0);
  const [mostrarReacao, setMostrarReacao] = useState(false);
  useEffect(() => {
    if (!reacao) return;
    setMostrarReacao(true);
    const t = setTimeout(() => setMostrarReacao(false), 6000);
    return () => clearTimeout(t);
  }, [reacao]);

  const area = (id?: string): Area | undefined => dados.areas.find((a) => a.id === id);
  const focoSemana = focoAtual(dados.focos, 'semana', per.semana);
  const focoMes = focoAtual(dados.focos, 'mes', per.mes);
  const aSemana = area(focoSemana?.areaId);
  const aMes = area(focoMes?.areaId);
  const minSemana = somaMinutos(dados.sessoes, per.semana, per.fimSemana);
  const porAreaSemana = minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.semana, per.fimSemana);
  const porAreaMes = minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.mes, per.fimMes);
  const projetoAtivo = dados.projetos.find((p) => p.status === 'ativo' && proximoTopico(p));
  const lista = falas({
    focoSemana: aSemana?.nome, focoMes: aMes?.nome, minSemana,
    minHoje: somaMinutos(dados.sessoes, per.hoje, per.hoje), minOntem: somaMinutos(dados.sessoes, per.ontem, per.ontem), meta: dados.meta,
    cursosAtivos: dados.cursos.filter((c) => c.status === 'ativo').length, projetosAtivos: dados.projetos.filter((p) => p.status === 'ativo').length,
    sequencia: sequencia(dados.sessoes, per.hoje), trocasMes: trocas(dados.focos, 'mes', per.mes),
    temAlgo: dados.areas.length + dados.cursos.length + dados.projetos.length + dados.sessoes.length > 0,
    proximoTopico: projetoAtivo && { projeto: projetoAtivo.titulo, topico: proximoTopico(projetoAtivo)!.texto },
  });
  const fala = mostrarReacao && reacao ? reacao : lista[indice % lista.length];
  const proxima = () => { if (mostrarReacao) setMostrarReacao(false); else setIndice((i) => i + 1); setToque((t) => t + 1); };

  const alternarItem = (f: Foco, id: string) =>
    void repositorioEstudos(db).atualizar(f.id, { checklist: f.checklist.map((t) => (t.id === id ? { ...t, feito: !t.feito } : t)) });

  return (
    <section className="est-vivo" aria-label="Seu robô de estudos">
      <div className="est-vivo-topo">
        <button type="button" key={toque} className={`est-robo${toque ? ' est-robo-reage' : ''}`} onClick={proxima} aria-label="Robô: tocar para outra mensagem">
          <span className="est-robo-respira"><Droide tamanho={92} humor={fala.humor} /></span>
        </button>
        <div className="est-pensamento">
          <span className="est-pensamento-bolinha est-pb1" aria-hidden="true" />
          <span className="est-pensamento-bolinha est-pb2" aria-hidden="true" />
          <button type="button" className="est-balao" aria-expanded={aberto} aria-controls="est-atalhos" onClick={() => setAberto((a) => !a)}>
            <span key={`${fala.texto}${reacao?.chave ?? ''}`} className="est-balao-texto" aria-live="polite">{fala.texto}</span>
            <span className="est-balao-dica" aria-hidden="true">{aberto ? 'Fechar atalhos' : 'Toque para atalhos'}</span>
          </button>
          {aberto && (
            <div id="est-atalhos" className="est-atalhos">
              <button type="button" className="est-mini est-mini-forte" onClick={() => { setAberto(false); registrar(); }}>Registrar estudo</button>
              <button type="button" className="est-mini" onClick={() => { setAberto(false); escolherFoco('semana'); }}>Trocar hiperfoco</button>
              <button type="button" className="est-mini" onClick={() => navegar('/estudos/diario')}>Ver histórico</button>
            </div>
          )}
        </div>
        {mostrarReacao && reacao?.festa && (
          <div className="est-festa" key={reacao.chave} aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} style={{ ['--x' as string]: `${(i * 37) % 100}%`, ['--d' as string]: `${(i % 5) * 60}ms`, background: CORES_FESTA[i % CORES_FESTA.length] }} />
            ))}
          </div>
        )}
      </div>

      <div className="est-focos">
        {focoSemana && aSemana ? (
          <div className="est-foco est-foco-semana" style={{ ['--cor' as string]: aSemana.cor }} key={focoSemana.id}>
            <div className="est-foco-cabeca">
              <span className="est-foco-rotulo">Hiperfoco da semana</span>
              <button type="button" className="est-link" onClick={() => escolherFoco('semana')}>Trocar</button>
            </div>
            <p className="est-foco-nome">{aSemana.nome}</p>
            <p className="est-foco-tempo"><strong>{formatarMinutos(porAreaSemana.get(aSemana.id) ?? 0)}</strong> nele · {formatarMinutos(minSemana)} de {formatarMinutos(dados.meta)} na semana</p>
            <Barra pct={dados.meta ? (minSemana / dados.meta) * 100 : 0} rotulo="Horas da semana em relação à meta" cor={aSemana.cor} />
            {focoSemana.checklist.length > 0 && (
              <ul className="est-foco-lista">
                {focoSemana.checklist.map((t) => (
                  <li key={t.id}>
                    <label className={t.feito ? 'est-feito' : ''}><input type="checkbox" checked={t.feito} onChange={() => alternarItem(focoSemana, t.id)} />{t.texto}</label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <button type="button" className="est-foco est-foco-vazio" onClick={() => escolherFoco('semana')}>
            <span className="est-foco-rotulo">Hiperfoco da semana</span>
            <span className="est-foco-nome">Qual vai ser o foco dessa semana?</span>
            <span className="est-link">Escolher</span>
          </button>
        )}
        {focoMes && aMes ? (
          <div className="est-foco est-foco-mes" style={{ ['--cor' as string]: aMes.cor }} key={focoMes.id}>
            <div className="est-foco-cabeca">
              <span className="est-foco-rotulo">Hiperfoco do mês</span>
              <button type="button" className="est-link" onClick={() => escolherFoco('mes')}>Trocar</button>
            </div>
            <p className="est-foco-nome">{aMes.nome}</p>
            <p className="est-foco-tempo"><strong>{formatarMinutos(porAreaMes.get(aMes.id) ?? 0)}</strong> este mês</p>
            {trocas(dados.focos, 'mes', per.mes) > 0 && <p className="est-sub">Trocou {trocas(dados.focos, 'mes', per.mes)} {trocas(dados.focos, 'mes', per.mes) === 1 ? 'vez' : 'vezes'} este mês</p>}
          </div>
        ) : (
          <button type="button" className="est-foco est-foco-vazio est-foco-mes" onClick={() => escolherFoco('mes')}>
            <span className="est-foco-rotulo">Hiperfoco do mês</span>
            <span className="est-foco-nome">E o do mês?</span>
            <span className="est-link">Escolher</span>
          </button>
        )}
      </div>
    </section>
  );
}
