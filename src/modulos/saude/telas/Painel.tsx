import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { situacaoDaRotina } from '../regras';
import { marcarRotina } from '../repositorios';
import { CabecalhoSaude } from './CabecalhoSaude';
import { CartaoMedico } from './CartaoMedico';
import { useAcoesSaude } from './contexto';
import { FolhaMedico } from './FolhaMedico';
import { type DadosSaude } from './usoSaude';

const TOM = { atrasado: 'laranja', proximo: 'amarelo', 'em-dia': 'teal', 'sem-registro': 'cinza' } as const;

/** Painel: robô, hoje e próxima, rotinas que pedem atenção e os médicos de confiança. */
export function Painel({ dados }: { dados: DadosSaude }) {
  const { db } = useApp();
  const { agendar, reagir } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [novoMedico, setNovoMedico] = useState(false);
  const atencao = dados.rotinas.map((r) => ({ r, s: situacaoDaRotina(r, hoje) }))
    .filter((x) => x.s.status === 'atrasado' || x.s.status === 'proximo' || x.s.status === 'sem-registro')
    .sort((a, b) => ['atrasado', 'proximo', 'sem-registro'].indexOf(a.s.status) - ['atrasado', 'proximo', 'sem-registro'].indexOf(b.s.status));
  const emDia = dados.rotinas.length - atencao.length;
  const confianca = dados.medicos.filter((m) => m.confianca).slice(0, 4);

  return (
    <>
      <CabecalhoSaude dados={dados} />

      <section aria-labelledby="sau-p-medicos">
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
          <div className="sau-grade">{confianca.map((m) => <CartaoMedico key={m.id} medico={m} dados={dados} />)}</div>
        )}
      </section>

      <section aria-labelledby="sau-p-rotinas">
        <div className="sau-secao-topo">
          <h2 id="sau-p-rotinas" className="titulo titulo-secao">Rotinas e preventivos</h2>
          <Link to="/saude/rotinas" className="sau-link">{dados.rotinas.length ? 'Ver todas' : 'Montar rotinas'}</Link>
        </div>
        {dados.rotinas.length === 0 ? (
          <p className="nota">Check-up, sangue, dentista, oftalmo… Cadastre a frequência e eu aviso quando estiver perto de vencer.</p>
        ) : (
          <>
            {emDia > 0 && <p className="sau-em-dia">✓ {emDia} {emDia === 1 ? 'rotina em dia' : 'rotinas em dia'}</p>}
            <ul className="sau-rotinas-curtas">
              {atencao.slice(0, 4).map(({ r, s }) => (
                <li key={r.id} className={`sau-rotina-curta sau-st-${s.status}`}>
                  <span className="sau-rotina-nome">{r.nome}</span>
                  <span className={`sau-etiqueta sau-tom-${TOM[s.status]}`}>{s.texto}</span>
                  <span className="sau-rotina-acoes">
                    <button type="button" className="sau-mini" onClick={() => agendar({ categoria: r.especialidade ? 'consulta' : 'exame', titulo: r.especialidade ? undefined : r.nome, especialidade: r.especialidade, rotinaId: r.id })}>Agendar</button>
                    <button type="button" className="sau-mini" onClick={() => void marcarRotina(db, r.id, hoje).then(() => reagir({ texto: `Pronto: ${r.nome} marcado como feito hoje.`, humor: 'feliz' }))}>Já realizei</button>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <BotaoFlutuante texto="Nova consulta ou exame" onClick={() => agendar()} />
      {novoMedico && <FolhaMedico onFechar={() => setNovoMedico(false)} />}
    </>
  );
}
