import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarReais } from '../../../nucleo/dinheiro';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type Meta, NOME_DO_CRITERIO } from '../modelo';
import { grupoDoStatus, progressoMeta, proximosPrazos, resumoDoAno, valores } from '../regras';
import { repositorioAcademico } from '../repositorios';
import { FolhaMeta } from './FolhaMeta';
import { FolhaProducao } from './FolhaProducao';
import { Check, Faltam, nomeDoPrazo, PontoDoPrazo, Vazio } from './pecas';
import type { DadosAcademica } from './usoAcademica';

/** Visão geral: prazos dos próximos 14 dias, andamento, valores, o ano e as metas. */
export function AbaResumo({ dados }: { dados: DadosAcademica }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const ano = Number(hoje.slice(0, 4));
  const [nova, setNova] = useState(false);
  const [meta, setMeta] = useState<{ meta?: Meta } | null>(null);
  const prazos = proximosPrazos(dados.producoes, hoje);
  const v = valores(dados.producoes, ano);
  const r = resumoDoAno(dados.producoes, ano);
  const conta = (g: string) => dados.producoes.filter((p) => grupoDoStatus(p.status) === g).length;
  const metas = dados.metas.filter((m) => m.ano === ano);
  const alternar = (pid: string, xid: string) => {
    const p = dados.producoes.find((x) => x.id === pid)!;
    void repositorioAcademico(db).atualizar(pid, { prazos: p.prazos.map((x) => (x.id === xid ? { ...x, feito: !x.feito } : x)) });
  };

  if (!dados.producoes.length) {
    return (
      <div className="aca-corpo">
        <section className="aca-cartao aca-boas-vindas">
          <h2 className="titulo titulo-secao">Nenhuma produção cadastrada ainda</h2>
          <p>Que tal adicionar o próximo congresso? Cada trabalho guarda os prazos (que vão para o calendário), os autores e os valores (que você lança nas Finanças).</p>
          <div className="acoes">
            <button type="button" className="botao botao-principal" onClick={() => setNova(true)}>Adicionar produção</button>
            <Link to="/academica/eventos" className="botao botao-secundario">Procurar eventos</Link>
          </div>
        </section>
        {nova && <FolhaProducao onFechar={() => setNova(false)} />}
      </div>
    );
  }

  return (
    <div className="aca-corpo">
      <section className="aca-cartao aca-prazos" aria-label="Prazos dos próximos 14 dias">
        <div className="aca-cartao-cabeca">
          <h2 className="titulo titulo-secao">Prazos dos próximos 14 dias</h2>
          <Link to="/academica/calendario" className="aca-link">Calendário</Link>
        </div>
        {prazos.length ? (
          <ul className="aca-lista">
            {prazos.map(({ producao: p, prazo: x }) => (
              <li key={x.id} className="aca-item">
                <Check feito={x.feito} rotulo={`Cumprido: ${nomeDoPrazo(x)} de ${p.titulo}`} onClick={() => alternar(p.id, x.id)} />
                <Link to={`/academica/producao/${p.id}`} className="aca-item-corpo aca-item-botao">
                  <span className="aca-item-titulo"><PontoDoPrazo x={x} /> {nomeDoPrazo(x)}</span>
                  <span className="aca-item-linha"><span className="aca-item-sub">{p.titulo}</span></span>
                  <span className="aca-item-linha">{formatarDiaCurto(x.dia)} <Faltam dia={x.dia} hoje={hoje} /></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Vazio texto="Nenhum prazo nas próximas duas semanas. Respira!" />}
      </section>

      <div className="aca-numeros" aria-label="Andamento">
        <Link to="/academica/producoes?grupo=andamento" className="aca-numero aca-borda-azul"><strong>{conta('andamento')}</strong><span>Em andamento</span></Link>
        <Link to="/academica/producoes?grupo=aguardando" className="aca-numero aca-borda-amarelo"><strong>{conta('aguardando')}</strong><span>Aguardando avaliação</span></Link>
        <Link to="/academica/producoes?grupo=aceitos" className="aca-numero aca-borda-verde"><strong>{conta('aceitos')}</strong><span>Aceitos e publicados</span></Link>
      </div>

      <div className="aca-grade">
        <section className="aca-cartao aca-dinheiro" aria-label="Valores">
          <h2 className="titulo titulo-secao">Valores</h2>
          <dl className="aca-valores">
            <div><dt>A pagar</dt><dd className={v.aPagar ? 'aca-valor-alerta' : ''}>{formatarReais(v.aPagar)}</dd></div>
            <div><dt>Pago em {ano}</dt><dd>{formatarReais(v.pagoNoAno)}</dd></div>
          </dl>
          <p className="nota">{v.pendentes ? `${v.pendentes} ${v.pendentes === 1 ? 'pagamento pendente' : 'pagamentos pendentes'}.` : 'Nada pendente.'} Os valores lançados aparecem nas Finanças na categoria Educação.</p>
          <Link to="/financas/movimentacoes" className="aca-link">Ver nas Finanças</Link>
        </section>

        <section className="aca-cartao" aria-label={`Seu ${ano}`}>
          <h2 className="titulo titulo-secao">Seu {ano}</h2>
          <dl className="aca-ano">
            <div><dt>Submetidos</dt><dd>{r.submetidos}</dd></div>
            <div><dt>Aceitos</dt><dd>{r.aceitos}</dd></div>
            <div><dt>Publicados</dt><dd>{r.publicados}</dd></div>
            <div><dt>Em periódico</dt><dd>{r.periodico}</dd></div>
          </dl>
          <div className="aca-cartao-cabeca aca-metas-cabeca">
            <h3 className="aca-rotulo">Metas</h3>
            <button type="button" className="aca-link" onClick={() => setMeta({})}>Nova meta</button>
          </div>
          {metas.length ? (
            <ul className="aca-metas">
              {metas.map((m) => {
                const g = progressoMeta(m, dados.producoes);
                return (
                  <li key={m.id}>
                    <button type="button" className="aca-meta" onClick={() => setMeta({ meta: m })}>
                      <span className="aca-meta-linha"><span>{NOME_DO_CRITERIO[m.criterio](m.alvo)}</span><strong>{g.feito} de {g.alvo}</strong></span>
                      <span className="aca-barra" role="progressbar" aria-label={NOME_DO_CRITERIO[m.criterio](m.alvo)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.pct}>
                        <span className={g.pct >= 100 ? 'aca-barra-cheia' : ''} style={{ width: `${g.pct}%` }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="nota">Ex.: submeter 3 trabalhos ou publicar 1 artigo em periódico este ano. O progresso conta sozinho.</p>}
        </section>
      </div>

      <BotaoFlutuante texto="Nova produção" onClick={() => setNova(true)} />
      {nova && <FolhaProducao onFechar={() => setNova(false)} />}
      {meta && <FolhaMeta meta={meta.meta} onFechar={() => setMeta(null)} />}
    </div>
  );
}
