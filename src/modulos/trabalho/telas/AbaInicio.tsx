import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto, formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { ItemTrabalho, PerfilTrabalho } from '../modelo';
import { avisos, demandasAbertas, ehDiaDeTrabalho, lembretesPendentes } from '../regras';
import { alternarDemanda, alternarLembrete } from './acoes';
import { FolhaFimDoExpediente } from './FolhaFimDoExpediente';
import { FolhaItem, type TipoEditavel } from './FolhaItem';
import { ItemDemanda, ItemLembrete, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** Início: o dia, avisos, lembretes para os pais (apoio), demandas e eventos da escola. */
export function AbaInicio({ dados, perfil }: { dados: DadosTrabalho; perfil: PerfilTrabalho }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [fim, setFim] = useState(false);
  const [folha, setFolha] = useState<{ tipo: TipoEditavel; item?: ItemTrabalho } | null>(null);
  const apoio = perfil.cargo === 'apoio';
  const trabalha = ehDiaDeTrabalho(perfil, hoje);
  const lista = avisos(dados.itens, hoje);
  const lembretes = lembretesPendentes(dados.itens).slice(0, 5);
  const demandas = demandasAbertas(dados.itens).slice(0, 5);
  const eventos = doTipo(dados.itens, 'evento').filter((e) => e.dia >= hoje).sort((a, b) => a.dia.localeCompare(b.dia)).slice(0, 3);
  const c = dados.crianca;

  return (
    <div className="trab-corpo">
      <section className="trab-cartao trab-hoje" aria-label="Hoje">
        <div>
          <h2 className="titulo titulo-secao">{formatarDiaLongo(hoje)}</h2>
          <p className="nota">{trabalha ? `Dia de trabalho${perfil.entrada && perfil.saida ? `, das ${perfil.entrada} às ${perfil.saida}` : ''}.` : 'Hoje é folga.'}</p>
        </div>
        <Botao onClick={() => setFim(true)}>Final do expediente</Botao>
      </section>

      {lista.length > 0 && (
        <section className="trab-cartao" aria-label="Avisos">
          <ul className="trab-avisos">
            {lista.map((a) => (
              <li key={a.texto} className={`trab-aviso trab-aviso-${a.tom}`}>
                <Link to={`/trabalho/${a.rota}`}>{a.texto}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {apoio && c && (
        <details className="trab-cartao trab-crianca-resumo">
          <summary><span className="titulo titulo-secao">{c.nome}</span>{c.turma && <span className="nota"> · {c.turma}</span>}</summary>
          <dl className="trab-ficha">
            {c.preferencias && <><dt>Gosta de</dt><dd>{c.preferencias}</dd></>}
            {c.gatilhos && <><dt>Cuidado com</dt><dd>{c.gatilhos}</dd></>}
          </dl>
          <Link to="/trabalho/crianca" className="trab-link">Ver perfil e estratégias</Link>
        </details>
      )}

      <div className="trab-grade">
        {apoio && (
          <section className="trab-cartao trab-destaque-pais" aria-label="Lembretes para os pais">
            <div className="trab-cartao-cabeca">
              <h2 className="titulo titulo-secao">Lembretes para os pais</h2>
              <Link to="/trabalho/pais" className="trab-link">Ver todos</Link>
            </div>
            {lembretes.length ? (
              <ul className="trab-lista">
                {lembretes.map((l) => <ItemLembrete key={l.id} l={l} hoje={hoje} onAbrir={() => setFolha({ tipo: 'lembrete', item: l })} onAlternar={() => void alternarLembrete(db, l)} />)}
              </ul>
            ) : <Vazio texto="Nenhum lembrete pendente para os pais." acao="Novo lembrete" onAcao={() => setFolha({ tipo: 'lembrete' })} />}
          </section>
        )}

        <section className="trab-cartao" aria-label="Próximas demandas">
          <div className="trab-cartao-cabeca">
            <h2 className="titulo titulo-secao">Demandas</h2>
            <Link to="/trabalho/demandas" className="trab-link">Ver todas</Link>
          </div>
          {demandas.length ? (
            <ul className="trab-lista">
              {demandas.map((d) => <ItemDemanda key={d.id} d={d} hoje={hoje} onAbrir={() => setFolha({ tipo: 'tarefa', item: d })} onAlternar={() => void alternarDemanda(db, d)} />)}
            </ul>
          ) : <Vazio texto="Nenhuma demanda pendente." acao="Nova demanda" onAcao={() => setFolha({ tipo: 'tarefa' })} />}
        </section>

        <section className="trab-cartao" aria-label="Eventos da escola">
          <div className="trab-cartao-cabeca">
            <h2 className="titulo titulo-secao">Eventos da escola</h2>
            <Link to="/trabalho/calendario" className="trab-link">Calendário</Link>
          </div>
          {eventos.length ? (
            <ul className="trab-eventos">
              {eventos.map((e) => (
                <li key={e.id}>
                  <button type="button" className="trab-evento" onClick={() => setFolha({ tipo: 'evento', item: e })}>
                    <span className="trab-item-quando">{formatarDiaCurto(e.dia)}{e.hora ? ` · ${e.hora}` : ''}</span>
                    <span className="trab-item-titulo">{e.titulo}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <Vazio texto="Nenhum evento marcado. Passe o calendário do mês da escola para cá." acao="Adicionar evento" onAcao={() => setFolha({ tipo: 'evento' })} />}
        </section>
      </div>

      <BotaoFlutuante texto="Nova demanda" onClick={() => setFolha({ tipo: 'tarefa' })} />
      {folha && <FolhaItem tipo={folha.tipo} item={folha.item} repetir={folha.tipo === 'evento'} onFechar={() => setFolha(null)} />}
      {fim && <FolhaFimDoExpediente dados={dados} onFechar={() => setFim(false)} />}
    </div>
  );
}
