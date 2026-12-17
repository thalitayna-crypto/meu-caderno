import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Droide } from '../../../visual/componentes/Droide';
import { ehDiaDeEstagio, falasEstagio, fimPrevisto, formatarHoras, horasCumpridas, prazoDoRelatorio, progressoDocumentos } from '../regras';
import { useAcoesEstagio } from './contexto';
import { Anel, Barra, Prancheta } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

/** Robô organizador + balão, e os cartões de status geral. */
export function CabecalhoEstagio({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const navegar = useNavigate();
  const { abrirDia, reacao } = useAcoesEstagio();
  const [hoje] = useState(hojeISO);
  const [indice, setIndice] = useState(0);
  const [aberto, setAberto] = useState(false);
  const [toque, setToque] = useState(0);
  const [mostrarReacao, setMostrarReacao] = useState(false);
  useEffect(() => {
    if (!reacao) return;
    const resta = 6000 - (Date.now() - reacao.chave);
    if (resta <= 0) return;
    setMostrarReacao(true);
    const t = setTimeout(() => setMostrarReacao(false), resta);
    return () => clearTimeout(t);
  }, [reacao]);

  const lista = falasEstagio({ hoje, cfg, docs: dados.docs, dias: dados.dias, notas: dados.notas, relatorio: dados.relatorio, portal: dados.portal, aulasHoje: dados.aulasDo(hoje) });
  const fala = mostrarReacao && reacao ? reacao : lista[indice % lista.length];
  const docs = progressoDocumentos(dados.docs);
  const feitas = horasCumpridas(dados.dias, cfg);
  const fim = fimPrevisto(cfg, dados.dias, hoje);
  const prazoRel = prazoDoRelatorio(cfg, fim);
  const prazos = dados.docs.filter((d) => d.prazo && d.status !== 'concluido' && d.status !== 'nao-se-aplica').map((d) => ({ nome: d.nome, dia: d.prazo! }));
  if (dados.portal?.prazoEnvioTce && !dados.portal.feitos.includes('e2')) prazos.push({ nome: 'Enviar o TCE no portal', dia: dados.portal.prazoEnvioTce });
  if (prazoRel && !dados.relatorio?.entregue) prazos.push({ nome: 'Entrega do relatório', dia: prazoRel });
  const proximo = prazos.sort((a, b) => a.dia.localeCompare(b.dia))[0];
  const diaDeEstagio = ehDiaDeEstagio(cfg, hoje);
  const registrado = dados.dias.some((d) => d.dia === hoje);

  return (
    <section className="etg-vivo" aria-label="Seu robô do estágio">
      <div className="etg-vivo-topo">
        <button type="button" key={toque} className={`etg-robo${toque ? ' etg-robo-reage' : ''}`} aria-label="Robô: tocar para outra mensagem"
          onClick={() => { if (mostrarReacao) setMostrarReacao(false); else setIndice((i) => i + 1); setToque((t) => t + 1); }}>
          <span className="etg-robo-corpo">
            <Droide tamanho={84} humor={fala.humor} />
            <span className="etg-robo-marca" aria-hidden="true"><Prancheta tamanho={16} /></span>
          </span>
        </button>
        <div className="etg-pensamento">
          <span className="etg-bolinha etg-b1" aria-hidden="true" />
          <span className="etg-bolinha etg-b2" aria-hidden="true" />
          <button type="button" className="etg-balao" aria-expanded={aberto} aria-controls="etg-atalhos" onClick={() => setAberto((a) => !a)}>
            <span key={`${fala.texto}${reacao?.chave ?? ''}`} className="etg-balao-texto" aria-live="polite">{fala.texto}</span>
            <span className="etg-balao-dica" aria-hidden="true">{aberto ? 'Fechar atalhos' : `Toque para atalhos · ${(indice % lista.length) + 1} de ${lista.length}`}</span>
          </button>
          {aberto && (
            <div id="etg-atalhos" className="etg-atalhos">
              <button type="button" className="etg-mini etg-mini-forte" onClick={() => { setAberto(false); abrirDia(hoje); }}>Registrar o dia</button>
              <button type="button" className="etg-mini" onClick={() => navegar('/estagio/diario')}>Anotar no diário</button>
              <button type="button" className="etg-mini" onClick={() => navegar('/estagio/portal')}>Chamado do portal</button>
              <button type="button" className="etg-mini" onClick={() => navegar('/estagio/documentos?filtro=assinatura')}>Assinaturas pendentes</button>
              <button type="button" className="etg-mini" onClick={() => navegar('/estagio/relatorio')}>Escrever o relatório</button>
            </div>
          )}
        </div>
      </div>

      <div className="etg-resumo">
        <Link to="/estagio/documentos" className="etg-resumo-cartao">
          <Anel valor={docs.concluidos} total={docs.total} rotulo={`${docs.concluidos} de ${docs.total} documentos concluídos`} />
          <span><span className="etg-rotulo">Documentação</span><strong>{docs.concluidos} de {docs.total} concluídos</strong></span>
        </Link>
        <Link to="/estagio/agenda" className="etg-resumo-cartao etg-resumo-horas">
          <span className="etg-rotulo">Horas cumpridas</span>
          <strong className="etg-horas"><span key={feitas} className="etg-horas-numero">{formatarHoras(feitas)}</span> / {formatarHoras(cfg.cargaTotal)}</strong>
          <Barra valor={feitas} total={cfg.cargaTotal} rotulo="Horas cumpridas" />
          {fim && <span className="etg-sub">{feitas >= cfg.cargaTotal ? `Concluídas em ${formatarDiaCurto(fim)}` : `Término previsto: ${formatarDiaCurto(fim)}`}</span>}
        </Link>
        <div className={`etg-resumo-cartao etg-resumo-prazo${proximo && proximo.dia < hoje ? ' etg-atrasado' : ''}`}>
          <span className="etg-rotulo">Próximo prazo</span>
          {proximo ? <><strong>{proximo.nome}</strong><span className="etg-sub">{formatarDiaCurto(proximo.dia)}{proximo.dia < hoje ? ' · atrasado' : ''}</span></> : <span className="etg-sub">Nenhum prazo marcado.</span>}
        </div>
        <button type="button" className={`etg-resumo-cartao etg-resumo-hoje${diaDeEstagio ? ' etg-hoje-sim' : ''}`} onClick={() => abrirDia(hoje)}>
          <span className="etg-rotulo">Hoje</span>
          <strong>{diaDeEstagio ? (registrado ? 'Dia registrado ✓' : 'Dia de estágio') : 'Sem estágio hoje'}</strong>
          <span className="etg-sub">{diaDeEstagio && !registrado ? 'Toque para registrar' : 'Registrar um dia'}</span>
        </button>
      </div>
    </section>
  );
}
