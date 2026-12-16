import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Droide } from '../../../visual/componentes/Droide';
import { formatarDiaLongo } from '../../../nucleo/datas';
import { NOME_DA_CATEGORIA } from '../modelo';
import { eventosDoDia, falasSaude, nomeDoEvento, proximoEvento, textoQuando } from '../regras';
import { useAcoesSaude } from './contexto';
import { IconeEvento } from './pecas';
import { type DadosSaude, medicoDe } from './usoSaude';
import { hojeISO } from '../../../nucleo/datas';

/** Robô cuidador + balão, e os cartões "Hoje" e "Próxima". */
export function CabecalhoSaude({ dados }: { dados: DadosSaude }) {
  const navegar = useNavigate();
  const { agendar, reacao } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [indice, setIndice] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [toque, setToque] = useState(0);
  const [mostrarReacao, setMostrarReacao] = useState(false);
  useEffect(() => {
    if (!reacao) return;
    const resta = 6000 - (Date.now() - reacao.chave);
    if (resta <= 0) return;
    setMostrarReacao(true);
    const t = setTimeout(() => setMostrarReacao(false), resta);
    return () => clearTimeout(t);
  }, [reacao]);

  const lista = falasSaude({ hoje, eventos: dados.eventos, medicos: dados.medicos, rotinas: dados.rotinas });
  const fala = mostrarReacao && reacao ? reacao : lista[indice % lista.length];
  const doDia = eventosDoDia(dados.eventos, hoje);
  const prox = proximoEvento(dados.eventos, hoje);

  return (
    <section className="sau-vivo" aria-label="Seu robô da saúde">
      <div className="sau-vivo-topo">
        <button type="button" key={toque} className={`sau-robo${toque ? ' sau-robo-reage' : ''}`} aria-label="Robô: tocar para outra mensagem"
          onClick={() => { if (mostrarReacao) setMostrarReacao(false); else setIndice((i) => i + 1); setToque((t) => t + 1); }}>
          <span className="sau-robo-corpo">
            <Droide tamanho={84} humor={fala.humor} />
            <span className="sau-robo-cruz" aria-hidden="true">+</span>
          </span>
        </button>
        <div className="sau-pensamento">
          <span className="sau-bolinha sau-b1" aria-hidden="true" />
          <span className="sau-bolinha sau-b2" aria-hidden="true" />
          <button type="button" className="sau-balao" aria-expanded={aberto} aria-controls="sau-atalhos" onClick={() => setAberto((a) => !a)}>
            <span key={`${fala.texto}${reacao?.chave ?? ''}`} className="sau-balao-texto" aria-live="polite">{fala.texto}</span>
            <span className="sau-balao-dica" aria-hidden="true">{aberto ? 'Fechar atalhos' : 'Toque para atalhos'}</span>
          </button>
          {aberto && (
            <div id="sau-atalhos" className="sau-atalhos">
              <button type="button" className="sau-mini sau-mini-forte" onClick={() => { setAberto(false); agendar(); }}>Agendar consulta ou exame</button>
              <button type="button" className="sau-mini" onClick={() => navegar('/saude/rotinas')}>Ver rotinas</button>
              <button type="button" className="sau-mini" onClick={() => navegar('/saude/historico')}>Histórico</button>
            </div>
          )}
        </div>
      </div>

      <div className="sau-destaques">
        {doDia.length > 0 ? (
          <div className="sau-destaque sau-destaque-hoje">
            <span className="sau-destaque-rotulo">Hoje</span>
            {doDia.map((e) => {
              const m = medicoDe(dados, e.medicoId);
              return (
                <Link key={e.id} to={`/saude/consulta/${e.id}`} className="sau-destaque-evento">
                  <IconeEvento categoria={e.categoria} />
                  <span className="sau-destaque-corpo">
                    <strong>{e.hora ?? 'Sem hora'} · {nomeDoEvento(e, dados.medicos)}</strong>
                    <span>{[m?.especialidade, e.local || m?.unidade].filter(Boolean).join(' · ')}</span>
                    {e.preparo && <span className="sau-preparo">Preparo: {e.preparo}</span>}
                  </span>
                  <span className="sau-destaque-acao">Abrir</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="sau-destaque sau-destaque-livre">
            <span className="sau-destaque-rotulo">Hoje</span>
            <p className="sau-destaque-nada">Nenhuma consulta ou exame hoje.</p>
          </div>
        )}
        {prox ? (
          <Link to={`/saude/consulta/${prox.id}`} className="sau-destaque sau-destaque-proxima">
            <span className="sau-destaque-rotulo">Próxima · {textoQuando(prox.dia, hoje)}</span>
            <strong className="sau-destaque-titulo">{nomeDoEvento(prox, dados.medicos)}</strong>
            <span>{formatarDiaLongo(prox.dia)}{prox.hora ? `, ${prox.hora}` : ''}</span>
            <span className="sau-sub">{NOME_DA_CATEGORIA[prox.categoria]}{(prox.local || medicoDe(dados, prox.medicoId)?.unidade) ? ` · ${prox.local || medicoDe(dados, prox.medicoId)?.unidade}` : ''}</span>
          </Link>
        ) : (
          <button type="button" className="sau-destaque sau-destaque-vazio" onClick={() => agendar()}>
            <span className="sau-destaque-rotulo">Próxima</span>
            <strong className="sau-destaque-titulo">Nenhuma consulta agendada.</strong>
            <span className="sau-link">Registrar a próxima</span>
          </button>
        )}
      </div>
    </section>
  );
}
