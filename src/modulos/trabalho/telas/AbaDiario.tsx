import { useState } from 'react';
import { formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { type MarcaDoDia, NOME_DA_MARCA, type RegistroDoDia } from '../modelo';
import { FolhaItem } from './FolhaItem';
import { Etiqueta } from './pecas';
import { RegistroRapido } from './RegistroRapido';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

const TOM: Record<MarcaDoDia, 'verde' | 'amarelo' | 'lilas'> = { positivo: 'verde', atencao: 'amarelo', comunicar: 'lilas' };

/** Registro do dia (rápido, no alto) e o histórico dos turnos. */
export function AbaDiario({ dados }: { dados: DadosTrabalho }) {
  const [hoje] = useState(hojeISO);
  const [filtro, setFiltro] = useState<MarcaDoDia | null>(null);
  const [folha, setFolha] = useState<RegistroDoDia | null>(null);
  const registros = doTipo(dados.itens, 'registro').sort((a, b) => b.dia.localeCompare(a.dia));
  const deHoje = registros.find((r) => r.dia === hoje);
  const historico = registros.filter((r) => r.dia !== hoje && (!filtro || r.marcas.includes(filtro)));

  return (
    <div className="trab-corpo">
      <section className="trab-cartao" aria-label="Registro de hoje">
        <RegistroRapido key={deHoje?.id ?? 'novo'} dia={hoje} existente={deHoje} />
      </section>
      <section aria-label="Histórico de turnos" className="trab-historico">
        <div className="trab-cartao-cabeca">
          <h2 className="titulo titulo-secao">Dias anteriores</h2>
        </div>
        <div className="trab-chips" role="radiogroup" aria-label="Filtrar por marca">
          <button type="button" role="radio" aria-checked={filtro === null} className="trab-chip" onClick={() => setFiltro(null)}>Todos</button>
          {(['positivo', 'atencao', 'comunicar'] as MarcaDoDia[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={filtro === m} className="trab-chip" onClick={() => setFiltro(m)}>{NOME_DA_MARCA[m]}</button>
          ))}
        </div>
        {historico.length ? (
          <ul className="trab-notas trab-notas-uma">
            {historico.map((r) => (
              <li key={r.id}>
                <button type="button" className="trab-cartao trab-nota" onClick={() => setFolha(r)}>
                  <span className="trab-item-quando">{formatarDiaLongo(r.dia)}</span>
                  <span className="trab-nota-texto trab-nota-texto-inteiro">{r.texto}</span>
                  {r.marcas.length > 0 && <span className="trab-etiquetas">{r.marcas.map((m) => <Etiqueta key={m} tom={TOM[m]}>{NOME_DA_MARCA[m]}</Etiqueta>)}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="nota">{filtro ? 'Nenhum dia com essa marca.' : 'Os registros dos dias anteriores aparecem aqui.'}</p>}
      </section>
      {folha && <FolhaItem tipo="registro" item={folha} onFechar={() => setFolha(null)} />}
    </div>
  );
}
