import { useState } from 'react';
import { Link } from 'react-router';
import { formatarDiaLongo } from '../../../nucleo/datas';
import { type CategoriaEvento, NOME_DA_CATEGORIA } from '../modelo';
import { nomeDoEvento } from '../regras';
import { Estrelas, IconeEvento, Vazio } from './pecas';
import { type DadosSaude, medicoDe } from './usoSaude';

/** Linha do tempo do que já aconteceu, com filtros e detalhes que abrem. */
export function AbaHistorico({ dados }: { dados: DadosSaude }) {
  const [medico, setMedico] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [ano, setAno] = useState('');
  const [tipo, setTipo] = useState<'' | CategoriaEvento>('');
  const [aberto, setAberto] = useState<string | null>(null);
  const feitos = dados.eventos.filter((e) => e.status === 'realizado').reverse();
  const anos = [...new Set(feitos.map((e) => e.dia.slice(0, 4)))];
  const espDe = (e: typeof feitos[number]) => medicoDe(dados, e.medicoId)?.especialidade ?? e.especialidade;
  const especialidades = [...new Set(feitos.map(espDe).filter((x): x is string => Boolean(x)))].sort();
  const lista = feitos.filter((e) => (!medico || e.medicoId === medico) && (!ano || e.dia.startsWith(ano)) && (!tipo || e.categoria === tipo) && (!especialidade || espDe(e) === especialidade));
  if (!feitos.length) return <Vazio texto="Seu histórico ainda está vazio. Depois da próxima consulta ele começa a ganhar vida." />;

  return (
    <>
      <div className="sau-filtros">
        <select aria-label="Médico" value={medico} onChange={(e) => setMedico(e.target.value)}>
          <option value="">Todos os médicos</option>
          {dados.medicos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </select>
        {especialidades.length > 1 && (
          <select aria-label="Especialidade" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)}>
            <option value="">Todas as especialidades</option>
            {especialidades.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as '' | CategoriaEvento)}>
          <option value="">Consultas e exames</option>
          {(Object.keys(NOME_DA_CATEGORIA) as CategoriaEvento[]).map((c) => <option key={c} value={c}>{NOME_DA_CATEGORIA[c]}s</option>)}
        </select>
        {anos.length > 1 && (
          <select aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)}>
            <option value="">Todos os anos</option>
            {anos.map((a) => <option key={a}>{a}</option>)}
          </select>
        )}
      </div>
      {lista.length === 0 ? <p className="nota">Nada com esses filtros.</p> : (
        <ol className="sau-linha-tempo">
          {lista.map((e) => {
            const m = medicoDe(dados, e.medicoId);
            const abre = aberto === e.id;
            const temDetalhe = Boolean(e.notas || e.checklist.some((i) => i.nota || i.feito));
            return (
              <li key={e.id}>
                <IconeEvento categoria={e.categoria} />
                <div className="sau-cartao sau-hist">
                  <div className="sau-hist-topo">
                    <span className="sau-sub">{formatarDiaLongo(e.dia)}</span>
                    {e.avaliacao ? <Estrelas valor={e.avaliacao} /> : null}
                  </div>
                  <strong className="sau-hist-titulo">{nomeDoEvento(e, dados.medicos)}</strong>
                  {m && <span className="sau-sub">{m.especialidade}{(e.local || m.unidade) ? ` · ${e.local || m.unidade}` : ''}</span>}
                  {temDetalhe && (
                    <button type="button" className="sau-link" aria-expanded={abre} onClick={() => setAberto(abre ? null : e.id)}>{abre ? 'Esconder notas' : 'Ver notas e checklist'}</button>
                  )}
                  {abre && (
                    <div className="sau-hist-detalhe">
                      {e.notas && <p className="sau-texto">{e.notas}</p>}
                      <ul className="sau-checklist sau-checklist-leitura">
                        {e.checklist.filter((i) => i.feito || i.nota).map((i) => (
                          <li key={i.id} className={i.feito ? 'sau-check-feito' : ''}><span>{i.feito ? '✓ ' : '○ '}{i.texto}</span>{i.nota && <p className="sau-check-nota">{i.nota}</p>}</li>
                        ))}
                      </ul>
                      <Link to={`/saude/consulta/${e.id}`} className="sau-link">Abrir</Link>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
