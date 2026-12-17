import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto } from '../../../nucleo/datas';
import { ETAPAS_PORTAL, type EtapaPortal, etapaAtual } from '../modelo';
import { datasDoChamado } from '../regras';
import { marcarPasso, salvarPortal } from '../repositorios';
import { useAcoesEstagio } from './contexto';
import { Barra } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

const TOTAL_PASSOS = ETAPAS_PORTAL.reduce((s, e) => s + e.passos.length, 0);

/** Chamado do Portal do Aluno: gerar o TCE, assinar, enviar e, no fim, mandar relatório, avaliação e frequência. */
export function AbaPortal({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const portal = dados.portal;
  const feitos = portal?.feitos ?? [];
  const atual = etapaAtual(feitos);
  const [aberta, setAberta] = useState<string | null>(atual?.id ?? null);
  const datas = portal?.geradoEm ? datasDoChamado(portal.geradoEm) : undefined;

  const alternar = async (etapa: EtapaPortal, passo: string, feito: boolean) => {
    const novos = await marcarPasso(db, cfg.estagio, passo, feito);
    if (!feito) return;
    const etapaFechou = etapa.passos.every((p) => novos.includes(p.id));
    if (!etapaFechou) return;
    const proxima = etapaAtual(novos);
    if (!proxima) reagir({ texto: 'Tudo enviado no portal! 🎓 Agora é só aguardar a nota.', humor: 'orgulhoso' });
    else {
      reagir({ texto: `${etapa.titulo}: feito! ✓ Próximo passo: ${proxima.titulo.toLocaleLowerCase('pt-BR')}.`, humor: 'feliz' });
      setAberta(proxima.id);
    }
  };
  const salvar = (m: Parameters<typeof salvarPortal>[2]) => void salvarPortal(db, cfg.estagio, m);

  const dadosTce = [
    ['Representante da IES', cfg.representanteIes],
    ['Seguradora', cfg.seguradora],
    ['Número da apólice', cfg.apolice],
    ['Orientadora de estágio', cfg.orientadora],
    ['E-mail da orientadora', cfg.emailOrientadora],
    ['Unidade concedente', cfg.unidade],
    ['Endereço da unidade', cfg.enderecoUnidade],
  ] as const;
  const faltando = dadosTce.filter(([, v]) => !v).length;

  return (
    <>
      <div className="etg-cartao etg-portal-topo">
        <div className="etg-portal-progresso">
          <p className="etg-rotulo">Chamado do Portal do Aluno</p>
          <p className="etg-h2">{atual ? atual.titulo : 'Tudo enviado ✓'}</p>
          <Barra valor={feitos.length} total={TOTAL_PASSOS} rotulo="Passos do chamado feitos" />
          <p className="etg-sub">{feitos.length} de {TOTAL_PASSOS} passos · {atual ? atual.resumo : 'Relatório, avaliação e frequência enviados.'}</p>
        </div>
        <div className="etg-portal-campos">
          <div className="campo">
            <label htmlFor="etg-p-num">Número do chamado</label>
            <input id="etg-p-num" inputMode="numeric" defaultValue={portal?.numeroChamado ?? ''} placeholder="Ex.: 123456" onBlur={(e) => salvar({ numeroChamado: e.target.value.trim() || undefined })} />
          </div>
          <div className="campo">
            <label htmlFor="etg-p-ger">TCE gerado em</label>
            <input id="etg-p-ger" type="date" defaultValue={portal?.geradoEm ?? ''} onChange={(e) => salvar({ geradoEm: e.target.value || undefined })} />
          </div>
          <div className="campo">
            <label htmlFor="etg-p-lim">Data limite para enviar o TCE</label>
            <input id="etg-p-lim" type="date" defaultValue={portal?.prazoEnvioTce ?? ''} onChange={(e) => salvar({ prazoEnvioTce: e.target.value || undefined })} />
          </div>
        </div>
        {datas && (
          <ul className="etg-portal-datas" aria-label="Datas calculadas a partir da geração">
            <li><span>TCE deve chegar</span><strong>{formatarDiaCurto(datas.chegadaDe)} a {formatarDiaCurto(datas.chegadaAte)}</strong></li>
            <li className={cfg.inicio && cfg.inicio < datas.inicioMinimo ? 'etg-atrasado' : ''}><span>Início do estágio a partir de</span><strong>{formatarDiaCurto(datas.inicioMinimo)}</strong></li>
          </ul>
        )}
        {datas && <p className="nota">Contei só os dias úteis (segunda a sexta). Feriados nacionais e municipais não entram: confira no calendário.</p>}
      </div>

      <ol className="etg-etapas">
        {ETAPAS_PORTAL.map((etapa, i) => {
          const feitas = etapa.passos.filter((p) => feitos.includes(p.id)).length;
          const completa = feitas === etapa.passos.length;
          const estado = completa ? 'feita' : etapa.id === atual?.id ? 'atual' : 'futura';
          const aberto = aberta === etapa.id;
          const idCorpo = `etg-etapa-${etapa.id}`;
          return (
            <li key={etapa.id} className="etg-etapa" data-estado={estado}>
              <button type="button" className="etg-etapa-cabeca" aria-expanded={aberto} aria-controls={idCorpo} onClick={() => setAberta(aberto ? null : etapa.id)}>
                <span className="etg-etapa-n" aria-hidden="true">{completa ? '✓' : i + 1}</span>
                <span className="etg-etapa-texto">
                  <strong>{etapa.titulo}</strong>
                  <small>{completa ? 'Feito' : `${feitas} de ${etapa.passos.length}`}{estado === 'atual' ? ' · você está aqui' : ''}</small>
                </span>
              </button>
              {aberto && (
                <div id={idCorpo} className="etg-etapa-corpo">
                  <p className="etg-sub">{etapa.resumo}</p>
                  <ul className="etg-checklist">
                    {etapa.passos.map((p) => (
                      <li key={p.id} className={feitos.includes(p.id) ? 'etg-check-feito' : ''}>
                        <label><input type="checkbox" checked={feitos.includes(p.id)} onChange={(e) => void alternar(etapa, p.id, e.target.checked)} /><span>{p.texto}</span></label>
                      </li>
                    ))}
                  </ul>
                  {etapa.dicas.length > 0 && <ul className="etg-dicas">{etapa.dicas.map((d) => <li key={d}>{d}</li>)}</ul>}
                  {etapa.id === 'gerar' && (
                    <div className="etg-portal-dados">
                      <p className="etg-rotulo">Dados para preencher o TCE</p>
                      <dl>
                        {dadosTce.map(([k, v]) => (
                          <div key={k}><dt>{k}</dt><dd>{v || <span className="etg-sub">não preenchido</span>}</dd></div>
                        ))}
                      </dl>
                      {faltando > 0 && <p className="nota">Preencha o que falta em <Link to="/estagio/informacoes">Informações</Link> e tudo aparece aqui na hora de gerar.</p>}
                    </div>
                  )}
                  {etapa.id === 'assinar' && <p className="nota">Os passos de assinatura e envio também marcam o checklist do TCE em <Link to="/estagio/documentos">Documentação</Link>.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <section className="etg-cartao" aria-labelledby="etg-p-obs">
        <h2 id="etg-p-obs" className="titulo titulo-secao">Observações do chamado</h2>
        <label htmlFor="etg-p-obs-t" className="etg-oculto">Observações do chamado</label>
        <textarea id="etg-p-obs-t" rows={3} defaultValue={portal?.observacoes ?? ''} placeholder="Ex.: o setor pediu para corrigir a data de vigência; protocolo da resposta…" onBlur={(e) => salvar({ observacoes: e.target.value.trim() || undefined })} />
      </section>
    </>
  );
}
