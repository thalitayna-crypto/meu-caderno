import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { NOME_DO_FORMATO, PROXIMO_PASSO, type TipoProducao } from '../modelo';
import { type GrupoStatus, grupoDoStatus, proximoPrazo } from '../regras';
import { repositorioAcademico } from '../repositorios';
import { FolhaProducao } from './FolhaProducao';
import { CartaoProducao, Vazio } from './pecas';
import type { DadosAcademica } from './usoAcademica';

const GRUPOS: { id: GrupoStatus | 'todas'; nome: string }[] = [
  { id: 'todas', nome: 'Todas' }, { id: 'andamento', nome: 'Em andamento' }, { id: 'aguardando', nome: 'Aguardando' },
  { id: 'aceitos', nome: 'Aceitos' }, { id: 'encerrados', nome: 'Encerrados' },
];

/** Todas as produções em cartões, com filtros por etapa, tipo, ano e prazo aberto. */
export function AbaProducoes({ dados }: { dados: DadosAcademica }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [params, setParams] = useSearchParams();
  const grupo = (params.get('grupo') as GrupoStatus | null) ?? 'todas';
  const [formato, setFormato] = useState<TipoProducao | ''>('');
  const [ano, setAno] = useState('');
  const [comPrazo, setComPrazo] = useState(false);
  const [nova, setNova] = useState(false);
  const anos = [...new Set(dados.producoes.map((p) => p.ano))].sort((a, b) => b - a);
  const lista = dados.producoes
    .filter((p) => grupo === 'todas' || grupoDoStatus(p.status) === grupo)
    .filter((p) => !formato || p.formato === formato)
    .filter((p) => !ano || p.ano === Number(ano))
    .filter((p) => !comPrazo || proximoPrazo(p, hoje))
    .sort((a, b) => (proximoPrazo(a, hoje)?.dia ?? '9999').localeCompare(proximoPrazo(b, hoje)?.dia ?? '9999'));
  const filtrando = grupo !== 'todas' || formato || ano || comPrazo;

  return (
    <div className="aca-corpo">
      <div className="aca-filtros">
        <div className="aca-chips" role="radiogroup" aria-label="Etapa">
          {GRUPOS.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={grupo === g.id} className="aca-chip"
              onClick={() => setParams(g.id === 'todas' ? {} : { grupo: g.id }, { replace: true })}>{g.nome}</button>
          ))}
        </div>
        <div className="aca-filtros-linha">
          <select aria-label="Tipo de produção" value={formato} onChange={(e) => setFormato(e.target.value as TipoProducao | '')}>
            <option value="">Todos os tipos</option>
            {(Object.keys(NOME_DO_FORMATO) as TipoProducao[]).map((f) => <option key={f} value={f}>{NOME_DO_FORMATO[f]}</option>)}
          </select>
          {anos.length > 1 && (
            <select aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)}>
              <option value="">Todos os anos</option>
              {anos.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          )}
          <label className="pilula-opcao"><input type="checkbox" checked={comPrazo} onChange={(e) => setComPrazo(e.target.checked)} />Só com prazo aberto</label>
        </div>
      </div>
      {lista.length ? (
        <div className="aca-producoes">
          {lista.map((p) => {
            const passo = PROXIMO_PASSO[p.status];
            return (
              <CartaoProducao key={p.id} p={p} hoje={hoje} acao={passo && (
                <button type="button" className="aca-mini-botao aca-mini-forte aca-passo" onClick={() => void repositorioAcademico(db).atualizar(p.id, { status: passo.para })}>{passo.texto}</button>
              )} />
            );
          })}
        </div>
      ) : (
        <section className="aca-cartao">
          {filtrando
            ? <Vazio texto="Nada com esses filtros." />
            : <Vazio texto="Nenhuma produção cadastrada ainda. Que tal adicionar o próximo congresso?" acao="Adicionar a primeira" onAcao={() => setNova(true)} />}
        </section>
      )}
      <BotaoFlutuante texto="Nova produção" onClick={() => setNova(true)} />
      {nova && <FolhaProducao onFechar={() => setNova(false)} />}
    </div>
  );
}
