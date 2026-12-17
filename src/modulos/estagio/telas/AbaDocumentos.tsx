import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { FALTA_ASSINATURA, type StatusDocumento } from '../modelo';
import { progressoDocumentos } from '../regras';
import { FolhaDocumento } from './FolhaDocumento';
import { Anel, Status, Vazio } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

type Filtro = 'todos' | 'pendentes' | 'assinatura' | 'concluidos';
const FILTROS: { id: Filtro; nome: string; status?: StatusDocumento[] }[] = [
  { id: 'todos', nome: 'Todos' },
  { id: 'pendentes', nome: 'Pendentes', status: ['pendente', 'andamento'] },
  { id: 'assinatura', nome: 'Falta assinatura', status: FALTA_ASSINATURA },
  { id: 'concluidos', nome: 'Concluídos', status: ['concluido'] },
];

/** Documentação: todos os documentos com status bem visível, filtros e a ficha de cada um. */
export function AbaDocumentos({ dados }: { dados: DadosDoEstagio }) {
  const [busca, setBusca] = useSearchParams();
  const filtro = (FILTROS.some((f) => f.id === busca.get('filtro')) ? busca.get('filtro') : 'todos') as Filtro;
  const [aberto, setAberto] = useState<string | 'novo' | null>(busca.get('doc'));
  const [celebrando, setCelebrando] = useState<string | null>(null);
  const [hoje] = useState(hojeISO);
  useEffect(() => {
    if (!celebrando) return;
    const t = setTimeout(() => setCelebrando(null), 1800);
    return () => clearTimeout(t);
  }, [celebrando]);
  const def = FILTROS.find((f) => f.id === filtro)!;
  const lista = dados.docs.filter((d) => !def.status || def.status.includes(d.status));
  const prog = progressoDocumentos(dados.docs);
  const doc = aberto && aberto !== 'novo' ? dados.docs.find((d) => d.id === aberto) : undefined;
  const fechar = () => { setAberto(null); if (busca.get('doc')) { busca.delete('doc'); setBusca(busca, { replace: true }); } };
  const contar = (f: (typeof FILTROS)[number]) => (f.status ? dados.docs.filter((d) => f.status!.includes(d.status)).length : dados.docs.length);

  return (
    <>
      <div className="etg-docs-topo">
        <Anel valor={prog.concluidos} total={prog.total} rotulo={`${prog.concluidos} de ${prog.total} documentos concluídos`} tamanho={72} />
        <div>
          <p className="etg-h2">{prog.concluidos === prog.total && prog.total ? 'Documentação completa! 🎉' : `${prog.concluidos} de ${prog.total} documentos concluídos`}</p>
          <p className="etg-sub">Toque num documento para ver o checklist, mudar o status e anotar.</p>
        </div>
      </div>
      <div className="etg-filtros" role="group" aria-label="Filtrar documentos">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" className="etg-chip" aria-pressed={filtro === f.id}
            onClick={() => { if (f.id === 'todos') busca.delete('filtro'); else busca.set('filtro', f.id); setBusca(busca, { replace: true }); }}>
            {f.nome} <span className="etg-chip-n">{contar(f)}</span>
          </button>
        ))}
      </div>
      {lista.length ? (
        <ul className="etg-docs">
          {lista.map((d) => {
            const feitos = d.checklist.filter((c) => c.feito).length;
            return (
              <li key={d.id}>
                <button type="button" className={`etg-doc etg-borda-${d.status}${celebrando === d.id ? ' etg-celebra' : ''}`} onClick={() => setAberto(d.id)}>
                  <span className="etg-doc-topo">
                    <strong className="etg-doc-nome">{d.nome}</strong>
                    <Status status={d.status} />
                  </span>
                  {d.checklist.length > 0 && (
                    <span className="etg-doc-check">
                      <span className="etg-doc-trilho" aria-hidden="true"><span style={{ width: `${(feitos / d.checklist.length) * 100}%` }} /></span>
                      <span className="etg-sub">{feitos} de {d.checklist.length} no checklist</span>
                    </span>
                  )}
                  <span className="etg-doc-pe">
                    {d.prazo && <span className={d.prazo < hoje && d.status !== 'concluido' ? 'etg-prazo etg-prazo-atrasado' : 'etg-prazo'}>Prazo {formatarDiaCurto(d.prazo)}</span>}
                    {d.observacoes && <span className="etg-sub">📝 Tem observações</span>}
                    {d.link && <span className="etg-sub">📎 Arquivo</span>}
                  </span>
                  {celebrando === d.id && <span className="etg-confete" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Vazio texto={filtro === 'assinatura' ? 'Nenhum documento esperando assinatura. 🎉' : filtro === 'concluidos' ? 'Nada concluído ainda. Vamos começar pelo TCE? Ele é a base de tudo.' : filtro === 'pendentes' ? 'Nada pendente por aqui.' : 'Vamos começar pelo TCE? Ele é a base de tudo.'} />
      )}
      <BotaoFlutuante texto="Novo documento" onClick={() => setAberto('novo')} />
      {aberto && (aberto === 'novo' || doc) && (
        <FolhaDocumento key={aberto} doc={doc} estagio={dados.cfg!.estagio} ordem={dados.docs.length} onFechar={fechar} onConcluido={setCelebrando} />
      )}
    </>
  );
}
