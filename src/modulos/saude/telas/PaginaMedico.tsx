import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useApp, useConsulta } from '../../../estado';
import { formatarDiaLongo } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { NOME_DA_CATEGORIA, NOME_DO_ATENDIMENTO } from '../modelo';
import { avaliacaoDoMedico, contatoWhatsapp } from '../regras';
import { repositorioSaude } from '../repositorios';
import { useAcoesSaude } from './contexto';
import { FolhaMedico } from './FolhaMedico';
import { Estrelas, Etiqueta } from './pecas';
import type { DadosSaude } from './usoSaude';

/** Ficha completa do médico, com o histórico de consultas com ele. */
export function PaginaMedico({ dados }: { dados: DadosSaude }) {
  const { id } = useParams();
  const { db } = useApp();
  const { agendar } = useAcoesSaude();
  const [editar, setEditar] = useState(false);
  const m = dados.medicos.find((x) => x.id === id);
  const noBanco = useConsulta(async () => ({ existe: Boolean(id && (await repositorioSaude(db).obter(id))) }), [db, id]);
  if (!m) return noBanco && !noBanco.existe ? <Navigate to="/saude/medicos" replace /> : null;
  const av = avaliacaoDoMedico(dados.eventos, m.id);
  const eventos = dados.eventos.filter((e) => e.medicoId === m.id && e.status !== 'cancelado').reverse();
  const zap = m.whatsapp ? contatoWhatsapp(m.whatsapp) : null;

  return (
    <article className="sau-pagina">
      <Link to="/saude/medicos" className="sau-voltar">← Meus médicos</Link>
      <header className="sau-ficha-cabeca">
        <div>
          <h2 className="sau-h2">{m.nome}</h2>
          <p className="sau-especialidade">{m.especialidade}</p>
          <div className="sau-medico-nota">
            {av.media ? <><Estrelas valor={av.media} tamanho={20} /><span className="sau-sub">{String(av.media).replace('.', ',')} em {av.avaliacoes} {av.avaliacoes === 1 ? 'avaliação' : 'avaliações'}</span></> : <span className="sau-sub">Sem avaliações ainda</span>}
          </div>
        </div>
      </header>
      <div className="sau-linha-etiquetas">
        {m.confianca && <Etiqueta tom="teal">De confiança</Etiqueta>}
        <Etiqueta>{NOME_DO_ATENDIMENTO[m.atendimento]}</Etiqueta>
        <Etiqueta tom="azul">{av.consultas} {av.consultas === 1 ? 'consulta' : 'consultas'}</Etiqueta>
      </div>
      <div className="acoes">
        <Botao onClick={() => agendar({ categoria: 'consulta', medicoId: m.id, local: m.unidade })}>Agendar</Botao>
        {zap && <a className="botao botao-secundario sau-botao-link" href={zap} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        {m.telefone && <a className="botao botao-secundario sau-botao-link" href={`tel:${m.telefone.replace(/[^\d+]/g, '')}`}>Ligar</a>}
        <Botao variante="secundario" onClick={() => setEditar(true)}>Editar</Botao>
      </div>
      <dl className="sau-dados">
        {m.unidade && <div><dt>Unidade</dt><dd>{m.unidade}</dd></div>}
        {m.endereco && <div><dt>Endereço</dt><dd><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.endereco)}`} target="_blank" rel="noopener noreferrer">{m.endereco} ↗</a></dd></div>}
        {m.telefone && <div><dt>Telefone</dt><dd>{m.telefone}</dd></div>}
        {m.whatsapp && <div><dt>WhatsApp</dt><dd>{m.whatsapp}</dd></div>}
        {m.referencias && <div><dt>Referências</dt><dd className="sau-texto">{m.referencias}</dd></div>}
        {m.notas && <div><dt>Observações</dt><dd className="sau-texto">{m.notas}</dd></div>}
      </dl>
      <section aria-labelledby="sau-hist-medico">
        <h3 id="sau-hist-medico" className="titulo titulo-secao">Consultas com {m.nome}</h3>
        {eventos.length === 0 ? <p className="nota">Nenhuma consulta registrada ainda.</p> : (
          <ul className="sau-lista-eventos">
            {eventos.map((e) => (
              <li key={e.id}>
                <Link to={`/saude/consulta/${e.id}`} className="sau-evento-linha">
                  <span className="sau-evento-dia">{formatarDiaLongo(e.dia)}</span>
                  <span>{NOME_DA_CATEGORIA[e.categoria]}{e.status === 'agendado' ? ' · agendada' : ''}</span>
                  {e.avaliacao ? <Estrelas valor={e.avaliacao} /> : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {editar && <FolhaMedico medico={m} onFechar={() => setEditar(false)} />}
    </article>
  );
}
