import { useState } from 'react';
import { Link } from 'react-router';
import { diaDaSemanaCurto, diasEntre, formatarDiaCurto, hojeISO, numeroDoDia, somarDias } from '../../../nucleo/datas';
import { FALTA_ASSINATURA, type StatusDocumento } from '../modelo';
import { diasDeEstagio, ehDiaDeEstagio, fimPrevisto, formatarHoras, horasDoDia, paginas, prazoDoRelatorio, progressoDocumentos, progressoRelatorio } from '../regras';
import { CabecalhoEstagio } from './CabecalhoEstagio';
import { useAcoesEstagio } from './contexto';
import { Anel, Barra, Secao, Status, Vazio } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

const URGENCIA: StatusDocumento[] = ['pendente', ...FALTA_ASSINATURA, 'andamento'];

export function Painel({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const { abrirDia } = useAcoesEstagio();
  const [hoje] = useState(hojeISO);
  const fim = fimPrevisto(cfg, dados.dias, hoje);
  const registrados = new Map(dados.dias.map((d) => [d.dia, d]));
  const proximos = diasDeEstagio(cfg, hoje, somarDias(hoje, 30), fim).slice(0, 5);
  const semRegistro = diasDeEstagio(cfg, somarDias(hoje, -30), somarDias(hoje, -1)).filter((d) => !registrados.has(d));
  const atencao = dados.docs.filter((d) => URGENCIA.includes(d.status)).sort((a, b) => URGENCIA.indexOf(a.status) - URGENCIA.indexOf(b.status)).slice(0, 4);
  const rel = progressoRelatorio(dados.relatorio, cfg.estagio);
  const escritas = Object.values(dados.relatorio?.secoes ?? {}).reduce((s, x) => s + paginas(x.texto), 0);
  const prazoRel = prazoDoRelatorio(cfg, fim);
  const hojeTem = ehDiaDeEstagio(cfg, hoje);
  const aulas = dados.aulasDo(hoje);

  const docsProg = progressoDocumentos(dados.docs);
  const grupos = [
    { chave: 'feito', nome: 'Concluídos', n: dados.docs.filter((d) => d.status === 'concluido' || d.status === 'nao-se-aplica').length },
    { chave: 'assina', nome: 'Falta assinatura', n: dados.docs.filter((d) => FALTA_ASSINATURA.includes(d.status)).length },
    { chave: 'andamento', nome: 'Em andamento', n: dados.docs.filter((d) => d.status === 'andamento').length },
    { chave: 'pendente', nome: 'Pendentes', n: dados.docs.filter((d) => d.status === 'pendente').length },
  ];
  const prazos = dados.docs.filter((d) => d.prazo && d.status !== 'concluido' && d.status !== 'nao-se-aplica').map((d) => ({ nome: d.nome, dia: d.prazo! }));
  if (dados.portal?.prazoEnvioTce && !dados.portal.feitos.includes('e2')) prazos.push({ nome: 'Enviar o TCE no portal', dia: dados.portal.prazoEnvioTce });
  if (prazoRel && !dados.relatorio?.entregue) prazos.push({ nome: 'Entrega do relatório', dia: prazoRel });
  const proximo = prazos.sort((a, b) => a.dia.localeCompare(b.dia))[0];

  return (
    <div className="etg-painel">
      <div className="etg-principal">
        <CabecalhoEstagio dados={dados} />

        {hojeTem && (
          <section className="etg-modo-dia" aria-labelledby="etg-modo">
            <div>
              <p className="etg-rotulo">Modo dia de estágio</p>
              <h2 id="etg-modo" className="etg-h2">{registrados.has(hoje) ? `Hoje: ${formatarHoras(horasDoDia(registrados.get(hoje)!, cfg.horasPorDia))} registradas` : 'Hoje é dia de estágio'}</h2>
              {aulas.length > 0 && <p className="etg-alerta">Atenção: você tem aula ({aulas.join(', ')}) e estágio no mesmo dia.</p>}
            </div>
            <div className="etg-modo-acoes">
              <button type="button" className="etg-grande etg-grande-forte" onClick={() => abrirDia(hoje)}>{registrados.has(hoje) ? 'Editar o registro' : 'Registrar o dia'}</button>
              <Link to="/estagio/diario" className="etg-grande">Anotar no diário</Link>
              <Link to="/estagio/documentos" className="etg-grande">Ficha de frequência</Link>
            </div>
          </section>
        )}

        <Secao id="etg-p-dias" titulo="Próximos dias de estágio" acao={<Link to="/estagio/agenda" className="etg-link">Agenda</Link>}>
          <div className="etg-cartao etg-dias-cartao">
            {semRegistro.length > 0 && (
              <button type="button" className="etg-pendente-dia" onClick={() => abrirDia(semRegistro[semRegistro.length - 1])}>
                {semRegistro.length === 1 ? `O dia ${formatarDiaCurto(semRegistro[0])} ficou sem registro.` : `${semRegistro.length} dias de estágio ficaram sem registro.`} <strong>Registrar</strong>
              </button>
            )}
            {proximos.length ? (
              <ul className="etg-dias-lista">
                {proximos.map((d) => (
                  <li key={d}>
                    <button type="button" className={`etg-dia-chip${d === hoje ? ' etg-dia-hoje' : ''}${registrados.has(d) ? ' etg-dia-feito' : ''}`} onClick={() => abrirDia(d)}
                      aria-label={`${formatarDiaCurto(d)}${registrados.has(d) ? ', registrado' : ''}${dados.aulasDo(d).length ? ', tem aula' : ''}`}>
                      <span>{diaDaSemanaCurto(d)}</span><b>{numeroDoDia(d)}</b><span>{formatarDiaCurto(d).split(' ').pop()}</span>
                      {dados.aulasDo(d).length > 0 && <i className="etg-dia-aula" aria-hidden="true">aula</i>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Vazio texto={fim && fim < hoje ? 'O período do estágio terminou. Agora é com o relatório!' : 'Marque a data de início em Informações para ver os próximos dias.'} />}
          </div>
        </Secao>

        <Secao id="etg-p-docs" titulo="Documentos que pedem atenção" acao={<Link to="/estagio/documentos" className="etg-link">Ver todos</Link>}>
          {atencao.length ? (
            <ul className="etg-cartao etg-lista-atencao">
              {atencao.map((d) => (
                <li key={d.id}>
                  <Link to={`/estagio/documentos?doc=${d.id}`} className={`etg-doc-linha etg-borda-${d.status}`}>
                    <span className="etg-doc-linha-nome">{d.nome}</span>
                    <Status status={d.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : dados.docs.length ? <p className="etg-tudo-ok">✓ Nenhum documento pendente. Que alívio!</p> : <Vazio texto="Vamos começar pelo TCE? Ele é a base de tudo." />}
        </Secao>
      </div>

      <aside className="etg-lado" aria-label="Resumo do estágio">
        <section className="etg-cartao etg-lado-cartao" aria-labelledby="etg-l-docs">
          <div className="etg-secao-topo">
            <h2 id="etg-l-docs" className="titulo titulo-secao">Documentação</h2>
            <Link to="/estagio/documentos" className="etg-link">Abrir</Link>
          </div>
          <div className="etg-docs-topo">
            <Anel valor={docsProg.concluidos} total={docsProg.total} rotulo={`${docsProg.concluidos} de ${docsProg.total} documentos concluídos`} tamanho={72} />
            <p><strong>{docsProg.concluidos} de {docsProg.total}</strong> concluídos</p>
          </div>
          <span className="etg-docs-barra" aria-hidden="true">
            {grupos.filter((g) => g.n).map((g) => <span key={g.chave} className={`etg-docs-${g.chave}`} style={{ flexGrow: g.n }} />)}
          </span>
          <ul className="etg-docs-legenda">
            {grupos.map((g) => (
              <li key={g.chave}><i className={`etg-docs-${g.chave}`} aria-hidden="true" />{g.nome}<b>{g.n}</b></li>
            ))}
          </ul>
        </section>

        <section className={`etg-cartao etg-lado-cartao etg-prazo${proximo && proximo.dia < hoje ? ' etg-atrasado' : ''}`} aria-labelledby="etg-l-prazo">
          <h2 id="etg-l-prazo" className="etg-rotulo">Próximo prazo</h2>
          {proximo ? (
            <div className="etg-prazo-linha">
              <span className="etg-prazo-dia" aria-hidden="true"><small>{diaDaSemanaCurto(proximo.dia)}</small><b>{numeroDoDia(proximo.dia)}</b><small>{formatarDiaCurto(proximo.dia).split(' ').pop()}</small></span>
              <span className="etg-prazo-texto">
                <strong>{proximo.nome}</strong>
                <span className="etg-sub">{formatarDiaCurto(proximo.dia)} · {proximo.dia < hoje ? 'atrasado' : diasEntre(hoje, proximo.dia) === 0 ? 'é hoje' : `faltam ${diasEntre(hoje, proximo.dia)} dias`}</span>
              </span>
            </div>
          ) : <p className="etg-sub">Nenhum prazo marcado.</p>}
        </section>

        <section className="etg-cartao etg-lado-cartao" aria-labelledby="etg-p-rel">
          <div className="etg-secao-topo">
            <h2 id="etg-p-rel" className="titulo titulo-secao">Relatório final</h2>
            <Link to="/estagio/relatorio" className="etg-link">Abrir</Link>
          </div>
          <div className="etg-rel-resumo">
            <strong>{rel.prontas} de {rel.total} partes prontas</strong>
            <Barra valor={rel.prontas} total={rel.total} rotulo="Partes do relatório prontas" />
            <span className="etg-sub">Cerca de {String(escritas).replace('.', ',')} {escritas === 1 ? 'página escrita' : 'páginas escritas'} · {dados.notas.filter((n) => n.usarNoRelatorio).length} anotações separadas</span>
            {prazoRel && <span className="etg-sub">Entrega até {formatarDiaCurto(prazoRel)} ({cfg.prazoRelatorioDias} dias corridos depois do fim)</span>}
          </div>
        </section>
      </aside>
    </div>
  );
}
