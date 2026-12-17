import { useState } from 'react';
import { Link } from 'react-router';
import { diaDaSemanaCurto, formatarDiaCurto, hojeISO, numeroDoDia, somarDias } from '../../../nucleo/datas';
import { FALTA_ASSINATURA, type StatusDocumento } from '../modelo';
import { diasDeEstagio, ehDiaDeEstagio, fimPrevisto, formatarHoras, horasDoDia, paginas, prazoDoRelatorio, progressoRelatorio } from '../regras';
import { CabecalhoEstagio } from './CabecalhoEstagio';
import { useAcoesEstagio } from './contexto';
import { Barra, Secao, Status, Vazio } from './pecas';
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

  return (
    <>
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

      <Secao id="etg-p-docs" titulo="Documentos que pedem atenção" acao={<Link to="/estagio/documentos" className="etg-link">Ver todos</Link>}>
        {atencao.length ? (
          <ul className="etg-lista-compacta">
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

      <div className="etg-duas">
        <Secao id="etg-p-dias" titulo="Próximos dias de estágio" acao={<Link to="/estagio/agenda" className="etg-link">Agenda</Link>}>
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
                    <b>{numeroDoDia(d)}</b><span>{diaDaSemanaCurto(d)}</span>
                    {dados.aulasDo(d).length > 0 && <i className="etg-dia-aula" aria-hidden="true">aula</i>}
                  </button>
                </li>
              ))}
            </ul>
          ) : <Vazio texto={fim && fim < hoje ? 'O período do estágio terminou. Agora é com o relatório!' : 'Marque a data de início em Informações para ver os próximos dias.'} />}
        </Secao>

        <Secao id="etg-p-rel" titulo="Relatório final" acao={<Link to="/estagio/relatorio" className="etg-link">Abrir</Link>}>
          <div className="etg-cartao etg-rel-resumo">
            <strong>{rel.prontas} de {rel.total} partes prontas</strong>
            <Barra valor={rel.prontas} total={rel.total} rotulo="Partes do relatório prontas" />
            <span className="etg-sub">Cerca de {String(escritas).replace('.', ',')} {escritas === 1 ? 'página escrita' : 'páginas escritas'} · {dados.notas.filter((n) => n.usarNoRelatorio).length} anotações separadas</span>
            {prazoRel && <span className="etg-sub">Entrega até {formatarDiaCurto(prazoRel)} ({cfg.prazoRelatorioDias} dias corridos depois do fim)</span>}
          </div>
        </Secao>
      </div>
    </>
  );
}
