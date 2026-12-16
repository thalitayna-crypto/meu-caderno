import { Link } from 'react-router';
import { NOME_DO_ATENDIMENTO, type Medico } from '../modelo';
import { avaliacaoDoMedico, contatoWhatsapp } from '../regras';
import { useAcoesSaude } from './contexto';
import { Estrelas, Etiqueta } from './pecas';
import type { DadosSaude } from './usoSaude';

const iniciais = (nome: string) => nome.replace(/^(dra?\.?|doutora?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

/** Cartão de médico: nome, especialidade, estrelas, unidade, etiquetas e ações rápidas. */
export function CartaoMedico({ medico: m, dados }: { medico: Medico; dados: DadosSaude }) {
  const { agendar } = useAcoesSaude();
  const av = avaliacaoDoMedico(dados.eventos, m.id);
  const zap = m.whatsapp ? contatoWhatsapp(m.whatsapp) : null;
  return (
    <article className={`sau-cartao sau-medico${m.confianca ? ' sau-medico-confianca' : ''}`} aria-label={m.nome}>
      <div className="sau-medico-topo">
        <span className="sau-avatar" aria-hidden="true">{iniciais(m.nome)}</span>
        <div className="sau-medico-nome">
          <Link to={`/saude/medico/${m.id}`} className="sau-medico-link">{m.nome}</Link>
          <span className="sau-especialidade">{m.especialidade}</span>
        </div>
      </div>
      <div className="sau-medico-nota">
        {av.media ? <><Estrelas valor={av.media} /> <span className="sau-sub">{String(av.media).replace('.', ',')} · {av.consultas} {av.consultas === 1 ? 'consulta' : 'consultas'}</span></>
          : <span className="sau-sub">{av.consultas ? `${av.consultas} ${av.consultas === 1 ? 'consulta' : 'consultas'}, sem avaliação` : 'Ainda não consultou'}</span>}
      </div>
      {(m.unidade || m.endereco) && <p className="sau-onde"><span aria-hidden="true">📍 </span>{[m.unidade, m.endereco].filter(Boolean).join(' · ')}</p>}
      <div className="sau-linha-etiquetas">
        {m.confianca && <Etiqueta tom="teal">De confiança</Etiqueta>}
        {m.referencias && <Etiqueta tom="amarelo">Tem referência</Etiqueta>}
        {av.consultas > 0 && <Etiqueta tom="azul">Já consultei</Etiqueta>}
        <Etiqueta>{NOME_DO_ATENDIMENTO[m.atendimento]}</Etiqueta>
      </div>
      <div className="sau-medico-acoes">
        <button type="button" className="sau-mini sau-mini-forte" onClick={() => agendar({ categoria: 'consulta', medicoId: m.id, local: m.unidade })}>Agendar</button>
        {zap && <a className="sau-mini" href={zap} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        {m.telefone && <a className="sau-mini" href={`tel:${m.telefone.replace(/[^\d+]/g, '')}`}>Ligar</a>}
        <Link className="sau-mini" to={`/saude/medico/${m.id}`}>Ficha</Link>
      </div>
    </article>
  );
}
