import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Droide } from '../../../visual/componentes/Droide';
import { diaDaSemanaCurto, formatarDiaCurto, formatarDiaLongo, numeroDoDia } from '../../../nucleo/datas';
import { NOME_DA_CATEGORIA } from '../modelo';
import { eventosDoDia, falasSaude, nomeDoEvento, proximoEvento, textoQuando } from '../regras';
import { useAcoesSaude } from './contexto';
import { type DadosSaude, medicoDe } from './usoSaude';
import { hojeISO } from '../../../nucleo/datas';

/** Robô cuidador + balão, e o destaque: a consulta de hoje ou a próxima. */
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
  // Em destaque: o primeiro de hoje ou, sem nada hoje, o próximo agendado.
  const hojeTem = doDia.length > 0;
  const destaque = doDia[0] ?? prox;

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

      {destaque ? (
        <Link to={`/saude/consulta/${destaque.id}`} className="sau-proxima" aria-label={`${hojeTem ? 'Hoje' : 'Próxima'}: ${nomeDoEvento(destaque, dados.medicos)}`}>
          {hojeTem ? (
            <span className="sau-proxima-dia sau-proxima-hora" aria-hidden="true">
              <small>hoje</small>
              <b>{destaque.hora ?? '—'}</b>
            </span>
          ) : (
            <span className="sau-proxima-dia" aria-hidden="true">
              <small>{diaDaSemanaCurto(destaque.dia)}</small>
              <b>{numeroDoDia(destaque.dia)}</b>
              <small>{formatarDiaCurto(destaque.dia).split(' ').pop()}</small>
            </span>
          )}
          <span className="sau-proxima-texto">
            <span className="sau-proxima-rotulo">{hojeTem ? 'Hoje' : 'Próxima'} · {NOME_DA_CATEGORIA[destaque.categoria]}</span>
            <strong className="sau-proxima-nome">{nomeDoEvento(destaque, dados.medicos)}</strong>
            <span className="sau-proxima-linha">
              {[destaque.hora ? `às ${destaque.hora}` : 'sem hora marcada', destaque.local || medicoDe(dados, destaque.medicoId)?.unidade].filter(Boolean).join(' · ')}
            </span>
            {destaque.preparo && <span className="sau-proxima-preparo">Preparo: {destaque.preparo}</span>}
          </span>
          <span className="sau-proxima-fim">
            <span className="sau-proxima-conta">{hojeTem ? 'é hoje' : textoQuando(destaque.dia, hoje)}</span>
            <span className="sau-proxima-data">{formatarDiaLongo(destaque.dia)}</span>
          </span>
        </Link>
      ) : (
        <button type="button" className="sau-proxima sau-proxima-vazia" onClick={() => agendar()}>
          <strong className="sau-destaque-titulo">Próxima: nenhuma consulta agendada.</strong>
          <span className="sau-link">Registrar a próxima</span>
        </button>
      )}
    </section>
  );
}
