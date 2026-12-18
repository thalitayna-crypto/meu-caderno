import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { diaDaSemanaCurto, formatarDiaCurto, hojeISO, numeroDoDia } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Rotina } from '../modelo';
import { eventosDoDia, nomeDoEvento, proximoEvento, situacaoDaRotina, textoQuando } from '../regras';
import { marcarRotina } from '../repositorios';
import { CabecalhoSaude } from './CabecalhoSaude';
import { CartaoMedico } from './CartaoMedico';
import { useAcoesSaude } from './contexto';
import { FolhaMedico } from './FolhaMedico';
import { IconeEvento } from './pecas';
import { type DadosSaude, medicoDe } from './usoSaude';

const TOM = { atrasado: 'laranja', proximo: 'amarelo', 'em-dia': 'teal', 'sem-registro': 'cinza' } as const;
const ORDEM = ['atrasado', 'proximo', 'sem-registro', 'em-dia'];

/** Quanto do intervalo entre a última vez e a próxima já passou (0 a 100). */
function passou(r: Rotina, hoje: string): number {
  if (!r.ultima) return 0;
  const total = r.frequenciaMeses * 30.4;
  const dias = (Date.parse(hoje) - Date.parse(r.ultima)) / 86400000;
  return Math.max(0, Math.min(100, (dias / total) * 100));
}

/** Painel: robô e o destaque; ao lado, os médicos de confiança; embaixo, a agenda e as rotinas. */
export function Painel({ dados }: { dados: DadosSaude }) {
  const { db } = useApp();
  const { agendar, reagir } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [novoMedico, setNovoMedico] = useState(false);
  const rotinas = dados.rotinas.map((r) => ({ r, s: situacaoDaRotina(r, hoje) }))
    .sort((a, b) => ORDEM.indexOf(a.s.status) - ORDEM.indexOf(b.s.status));
  const emDia = rotinas.filter((x) => x.s.status === 'em-dia').length;
  const confianca = dados.medicos.filter((m) => m.confianca).slice(0, 4);
  // A agenda continua de onde o destaque parou: o que vem depois do primeiro de hoje (ou do próximo).
  const destaque = eventosDoDia(dados.eventos, hoje)[0] ?? proximoEvento(dados.eventos, hoje);
  const agenda = dados.eventos.filter((e) => e.status === 'agendado' && e.dia >= hoje && e.id !== destaque?.id).slice(0, 4);
  const pctEmDia = rotinas.length ? Math.round((emDia / rotinas.length) * 100) : 0;

  return (
    <div className="sau-painel">
      <div className="sau-principal">
        <CabecalhoSaude dados={dados} />

        {agenda.length > 0 && (
          <section className="sau-cartao sau-agenda-curta" aria-labelledby="sau-p-agenda">
            <div className="sau-secao-topo">
              <h2 id="sau-p-agenda" className="titulo titulo-secao">Depois disso</h2>
              <Link to="/saude/agenda" className="sau-link">Consultas e exames</Link>
            </div>
            <ul className="sau-agenda-lista">
              {agenda.map((e) => {
                const m = medicoDe(dados, e.medicoId);
                return (
                  <li key={e.id}>
                    <Link to={`/saude/consulta/${e.id}`} className="sau-agenda-item">
                      <span className="sau-agenda-dia" aria-hidden="true"><small>{diaDaSemanaCurto(e.dia)}</small><b>{numeroDoDia(e.dia)}</b></span>
                      <IconeEvento categoria={e.categoria} />
                      <span className="sau-agenda-texto">
                        <strong>{nomeDoEvento(e, dados.medicos)}</strong>
                        <span>
                          <span className="visualmente-oculto">{formatarDiaCurto(e.dia)}, </span>
                          {[e.hora, e.local || m?.unidade].filter(Boolean).join(' · ') || 'Sem hora marcada'}
                        </span>
                        {e.preparo && <span className="sau-preparo">Preparo: {e.preparo}</span>}
                      </span>
                      <span className="sau-agenda-quando">{textoQuando(e.dia, hoje)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="sau-cartao sau-rotinas-painel" aria-labelledby="sau-p-rotinas">
          <div className="sau-secao-topo">
            <h2 id="sau-p-rotinas" className="titulo titulo-secao">Rotinas e preventivos</h2>
            <Link to="/saude/rotinas" className="sau-link">{dados.rotinas.length ? 'Ver todas' : 'Montar rotinas'}</Link>
          </div>
          {dados.rotinas.length === 0 ? (
            <p className="nota">Check-up, sangue, dentista, oftalmo… Cadastre a frequência e eu aviso quando estiver perto de vencer.</p>
          ) : (
            <>
              <div className="sau-placar">
                <span className="sau-placar-numero"><strong>{emDia}</strong> de {rotinas.length}</span>
                <span className="sau-placar-texto">{emDia === rotinas.length ? 'Tudo em dia. Que orgulho!' : `${emDia === 1 ? 'rotina em dia' : 'rotinas em dia'}`}</span>
                <span className="sau-placar-barra" role="progressbar" aria-label="Rotinas em dia" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pctEmDia}>
                  {rotinas.map(({ r, s }) => <span key={r.id} className={`sau-placar-gomo sau-st-${s.status}`} />)}
                </span>
              </div>
              <ul className="sau-rotinas-curtas">
                {rotinas.slice(0, 5).map(({ r, s }) => {
                  const pede = s.status !== 'em-dia';
                  return (
                    <li key={r.id} className={`sau-rotina-curta sau-st-${s.status}`}>
                      <span className="sau-rotina-nome">{r.nome}</span>
                      <span className={`sau-etiqueta sau-tom-${TOM[s.status]}`}>{s.texto}</span>
                      <span className="sau-trilho sau-rotina-trilho" role="progressbar" aria-label={`Tempo desde a última vez: ${r.nome}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(passou(r, hoje))}>
                        <span style={{ width: `${passou(r, hoje)}%` }} />
                      </span>
                      {pede && (
                        <span className="sau-rotina-acoes">
                          <button type="button" className="sau-mini" onClick={() => agendar({ categoria: r.especialidade ? 'consulta' : 'exame', titulo: r.especialidade ? undefined : r.nome, especialidade: r.especialidade, rotinaId: r.id })}>Agendar</button>
                          <button type="button" className="sau-mini" onClick={() => void marcarRotina(db, r.id, hoje).then(() => reagir({ texto: `Pronto: ${r.nome} marcado como feito hoje.`, humor: 'feliz' }))}>Já realizei</button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="sau-lado" aria-labelledby="sau-p-medicos">
        <div className="sau-secao-topo">
          <h2 id="sau-p-medicos" className="titulo titulo-secao">Meus médicos de confiança</h2>
          {dados.medicos.length > 0 && <Link to="/saude/medicos" className="sau-link">Todos ({dados.medicos.length})</Link>}
        </div>
        {confianca.length === 0 ? (
          <button type="button" className="sau-convite" onClick={() => setNovoMedico(true)}>
            <strong>Vamos montar sua rede de confiança?</strong>
            <span>Adicione o primeiro médico: especialidade, unidade e quem indicou.</span>
          </button>
        ) : (
          <div className="sau-medicos-coluna">{confianca.map((m) => <CartaoMedico key={m.id} medico={m} dados={dados} />)}</div>
        )}
      </section>

      <BotaoFlutuante texto="Nova consulta ou exame" onClick={() => agendar()} />
      {novoMedico && <FolhaMedico onFechar={() => setNovoMedico(false)} />}
    </div>
  );
}
