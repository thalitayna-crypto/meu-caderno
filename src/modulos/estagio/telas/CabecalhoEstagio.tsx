import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Droide } from '../../../visual/componentes/Droide';
import { diasDeEstagio, falasEstagio, fimPrevisto, formatarHoras, horasCumpridas } from '../regras';
import { useAcoesEstagio } from './contexto';
import { Barra, Prancheta } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

/** Robô organizador + balão, e o cartão das horas com a trilha dos dias. */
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
  const feitas = horasCumpridas(dados.dias, cfg);
  const fim = fimPrevisto(cfg, dados.dias, hoje);
  const pct = cfg.cargaTotal ? Math.min(100, Math.round((feitas / cfg.cargaTotal) * 100)) : 0;
  // A trilha: um pontinho por dia de estágio, do início ao fim previsto.
  const registrados = new Set(dados.dias.map((d) => d.dia));
  const trilha = cfg.inicio && fim
    ? [...new Set([...diasDeEstagio(cfg, cfg.inicio, fim, fim), ...registrados])].sort().map((dia) => ({
      dia, estado: registrados.has(dia) ? 'feito' : dia < hoje ? 'falta' : 'depois',
    }))
    : [];
  const contagem = { feito: 0, falta: 0, depois: 0 };
  for (const t of trilha) contagem[t.estado as keyof typeof contagem]++;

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

      <Link to="/estagio/agenda" className="etg-horas-hero" aria-label={`Horas cumpridas: ${formatarHoras(feitas)} de ${formatarHoras(cfg.cargaTotal)}. Abrir a agenda`}>
        <span className="etg-hh-topo">
          <span className="etg-hh-rotulo">Horas cumpridas</span>
          {fim && <span className="etg-hh-fim">{feitas >= cfg.cargaTotal ? `Concluídas em ${formatarDiaCurto(fim)}` : `Término previsto: ${formatarDiaCurto(fim)}`}</span>}
        </span>
        <span className="etg-hh-numeros">
          <strong key={feitas} className="etg-horas-numero">{formatarHoras(feitas)}</strong>
          <span className="etg-hh-de">de {formatarHoras(cfg.cargaTotal)}</span>
          <span className="etg-hh-pct">{pct}%</span>
        </span>
        <Barra valor={feitas} total={cfg.cargaTotal} rotulo="Horas cumpridas" />
        {trilha.length > 0 && (
          <span className="etg-trilha" role="img" aria-label={`Dias de estágio: ${contagem.feito} registrados, ${contagem.falta} sem registro, ${contagem.depois} por vir`}>
            {trilha.map((t) => <i key={t.dia} className={`etg-pip etg-pip-${t.estado}${t.dia === hoje ? ' etg-pip-hoje' : ''}`} aria-hidden="true" />)}
          </span>
        )}
        {trilha.length > 0 && (
          <span className="etg-hh-legenda" aria-hidden="true">
            <span><i className="etg-pip etg-pip-feito" />{contagem.feito} registrados</span>
            {contagem.falta > 0 && <span><i className="etg-pip etg-pip-falta" />{contagem.falta} sem registro</span>}
            <span><i className="etg-pip etg-pip-depois" />{contagem.depois} por vir</span>
          </span>
        )}
      </Link>
    </section>
  );
}
