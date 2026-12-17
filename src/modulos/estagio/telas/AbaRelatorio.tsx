import { useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { ANEXOS, DICAS_ESCRITA, type EstadoSecao, FORMATACAO, MONTAGEM, type Relatorio, type SecaoRelatorio, idRelatorio, secoesDoRelatorio } from '../modelo';
import { fimPrevisto, paginas, prazoDoRelatorio, progressoRelatorio, diaNaFrase } from '../regras';
import { repositorioEstagio } from '../repositorios';
import { useAcoesEstagio } from './contexto';
import { Barra } from './pecas';
import type { DadosDoEstagio } from './usoEstagio';

const fmt = (n: number) => String(n).replace('.', ',');

/** Relatório final: guia de escrita por seção, com as anotações do diário à mão e o checklist de formatação. */
export function AbaRelatorio({ dados }: { dados: DadosDoEstagio }) {
  const cfg = dados.cfg!;
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const [hoje] = useState(hojeISO);
  const [aberta, setAberta] = useState<string | null>(null);
  const rel: Relatorio = dados.relatorio ?? { tipo: 'relatorio', estagio: cfg.estagio, secoes: {}, formatacao: [] };
  const secoes = secoesDoRelatorio(cfg.estagio);
  const prog = progressoRelatorio(dados.relatorio, cfg.estagio);
  const fim = fimPrevisto(cfg, dados.dias, hoje);
  const prazo = prazoDoRelatorio(cfg, fim);
  const total = secoes.reduce((s, x) => s + paginas(rel.secoes[x.id]?.texto), 0);
  const separadas = dados.notas.filter((n) => n.usarNoRelatorio);

  const gravar = async (m: Partial<Relatorio>) => {
    const repo = repositorioEstagio(db);
    const id = idRelatorio(cfg.estagio);
    if (await repo.obter(id)) await repo.atualizar(id, m); else await repo.criar({ ...rel, ...m }, id);
  };
  /** Lê o relatório do banco na hora de salvar: duas gravações seguidas não apagam uma à outra. */
  const salvarSecao = async (id: string, m: EstadoSecao) => {
    const atual = ((await repositorioEstagio(db).obter(idRelatorio(cfg.estagio))) as Relatorio | undefined)?.secoes ?? rel.secoes;
    await gravar({ secoes: { ...atual, [id]: { ...atual[id], ...m } } });
  };
  const marcarFormatacao = (item: string) => void gravar({ formatacao: rel.formatacao.includes(item) ? rel.formatacao.filter((x) => x !== item) : [...rel.formatacao, item] });

  return (
    <>
      <div className="etg-cartao etg-rel-topo">
        <div className="etg-rel-topo-texto">
          <p className="etg-rotulo">Relatório final</p>
          <p className="etg-h2">{prog.prontas} de {prog.total} partes prontas</p>
          <Barra valor={prog.prontas} total={prog.total} rotulo="Partes do relatório prontas" />
          <p className="etg-sub">Cerca de {fmt(total)} {total === 1 ? 'página escrita' : 'páginas escritas'} · {separadas.length} {separadas.length === 1 ? 'anotação separada' : 'anotações separadas'} do diário</p>
        </div>
        <div className={`etg-prazo-rel${prazo && prazo < hoje && !rel.entregue ? ' etg-atrasado' : ''}`}>
          <span className="etg-rotulo">Entrega</span>
          <strong>{rel.entregue ? 'Entregue ✓' : prazo ? `até ${formatarDiaCurto(prazo)}` : 'Sem data ainda'}</strong>
          <span className="etg-sub">{cfg.prazoRelatorioDias} dias corridos depois do fim do estágio{fim ? ` (${diaNaFrase(fim)})` : ''}</span>
          <label className="etg-check"><input type="checkbox" checked={!!rel.entregue} onChange={(e) => { void gravar({ entregue: e.target.checked }); if (e.target.checked) reagir({ texto: 'Relatório entregue! 🎓 Que orgulho. Estágio fechado com chave de ouro.', humor: 'orgulhoso' }); }} />Já entreguei</label>
        </div>
      </div>

      {prog.prontas === 0 && !Object.values(rel.secoes).some((s) => s.texto) && (
        <p className="etg-dica">Comece pela Seção 1. Eu te guio no que precisa ser contemplado em cada parte.</p>
      )}

      <ol className="etg-secoes">
        {secoes.map((s) => (
          <SecaoDoRelatorio key={s.id} secao={s} estado={rel.secoes[s.id] ?? {}} aberta={aberta === s.id} separadas={separadas}
            onAbrir={() => setAberta(aberta === s.id ? null : s.id)}
            onSalvar={(m) => salvarSecao(s.id, m)}
            onPronta={(pronta) => {
              void salvarSecao(s.id, { concluida: pronta });
              if (pronta) {
                const faltam = prog.total - prog.prontas - 1;
                reagir(faltam > 0 ? { texto: `${s.titulo.split(' – ')[0]} pronta! Faltam ${faltam}.`, humor: 'feliz' } : { texto: 'Todas as partes prontas! Agora é conferir a formatação e entregar.', humor: 'orgulhoso' });
              }
            }} />
        ))}
      </ol>

      <section className="etg-cartao" aria-labelledby="etg-form">
        <h2 id="etg-form" className="titulo titulo-secao">Checklist de formatação <span className="etg-chip-n">{rel.formatacao.filter((f) => FORMATACAO.includes(f)).length}/{FORMATACAO.length}</span></h2>
        <ul className="etg-checklist">
          {FORMATACAO.map((f) => (
            <li key={f} className={rel.formatacao.includes(f) ? 'etg-check-feito' : ''}>
              <label><input type="checkbox" checked={rel.formatacao.includes(f)} onChange={() => marcarFormatacao(f)} /><span>{f}</span></label>
            </li>
          ))}
        </ul>
        <p className="nota">Confira sempre com o guia e com a orientadora: se algo for diferente, anote em “Informações importantes” da seção.</p>
      </section>

      <section className="etg-cartao" aria-labelledby="etg-escrita">
        <h2 id="etg-escrita" className="titulo titulo-secao">Dicas de escrita</h2>
        <ul className="etg-dicas">{DICAS_ESCRITA.map((d) => <li key={d}>{d}</li>)}</ul>
      </section>

      <section className="etg-cartao etg-impresso" aria-labelledby="etg-anexos">
        <h2 id="etg-anexos" className="titulo titulo-secao">Ordem dos anexos no impresso <span className="etg-chip-n">{ANEXOS.filter((a) => rel.formatacao.includes(`anexo:${a}`)).length}/{ANEXOS.length}</span></h2>
        <p className="etg-sub">Depois das Seções 1 a 6, nesta ordem. Marque cada um quando estiver no lugar.</p>
        <ol className="etg-anexos">
          {ANEXOS.map((a, i) => {
            const k = `anexo:${a}`;
            return (
              <li key={a} className={rel.formatacao.includes(k) ? 'etg-check-feito' : ''}>
                <span className="etg-anexo-n" aria-hidden="true">{i + 1}</span>
                <label><input type="checkbox" checked={rel.formatacao.includes(k)} onChange={() => marcarFormatacao(k)} /><span>{a}</span></label>
              </li>
            );
          })}
        </ol>
        <h3 className="etg-rotulo">Montagem do relatório</h3>
        <ul className="etg-checklist">
          {MONTAGEM.map((m) => {
            const k = `montagem:${m}`;
            return (
              <li key={m} className={rel.formatacao.includes(k) ? 'etg-check-feito' : ''}>
                <label><input type="checkbox" checked={rel.formatacao.includes(k)} onChange={() => marcarFormatacao(k)} /><span>{m}</span></label>
              </li>
            );
          })}
        </ul>
        <p className="nota">No portal vão o relatório em PDF, a Avaliação de Desempenho e a Ficha de Frequência. Acompanhe em <Link to="/estagio/portal">Chamado do portal</Link>. Na entrega, todos assinam as atas.</p>
      </section>
    </>
  );
}

function SecaoDoRelatorio({ secao, estado, aberta, separadas, onAbrir, onSalvar, onPronta }: {
  secao: SecaoRelatorio; estado: EstadoSecao; aberta: boolean; separadas: DadosDoEstagio['notas'];
  onAbrir: () => void; onSalvar: (m: EstadoSecao) => Promise<void>; onPronta: (p: boolean) => void;
}) {
  const [texto, setTexto] = useState(estado.texto ?? '');
  const [info, setInfo] = useState(estado.info ?? '');
  const [orientacao, setOrientacao] = useState(estado.orientacao ?? '');
  const [editandoOrientacao, setEditandoOrientacao] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const marcados = estado.marcados ?? [];
  const pags = paginas(texto);
  const situacao = estado.concluida ? 'pronta' : (secao.escrita ? texto.trim() : marcados.length) ? 'andamento' : 'vazia';
  const idCorpo = `etg-sec-${secao.id}`;

  const guardar = async () => {
    if (texto === (estado.texto ?? '') && info === (estado.info ?? '')) return;
    await onSalvar({ texto: texto || undefined, info: info || undefined });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 1800);
  };
  const inserir = (n: DadosDoEstagio['notas'][number]) => {
    const novo = `${texto.trim() ? `${texto.trimEnd()}\n\n` : ''}[${formatarDiaCurto(n.dia)}] ${n.texto}`;
    setTexto(novo);
    void onSalvar({ texto: novo });
  };

  return (
    <li className={`etg-secao-rel etg-secao-${situacao}`}>
      <button type="button" className="etg-secao-cabeca" aria-expanded={aberta} aria-controls={idCorpo} onClick={onAbrir}>
        <span className="etg-secao-indicador" aria-hidden="true">{situacao === 'pronta' ? '✓' : situacao === 'andamento' ? '•' : ''}</span>
        <span className="etg-secao-titulo">{secao.titulo}</span>
        <span className="etg-sub">
          {situacao === 'pronta' ? 'Pronta' : situacao === 'andamento' ? (secao.escrita ? `Em escrita · ≈ ${fmt(pags)} ${pags === 1 ? 'página' : 'páginas'}` : `${marcados.length} de ${secao.itens!.length}`) : 'Incompleta'}
        </span>
      </button>
      {aberta && (
        <div id={idCorpo} className="etg-secao-corpo">
          <div className="etg-orientacao">
            <p className="etg-rotulo">O que precisa ter</p>
            {editandoOrientacao ? (
              <>
                <label htmlFor={`${idCorpo}-or`} className="etg-oculto">Orientação da seção</label>
                <textarea id={`${idCorpo}-or`} rows={4} value={orientacao || secao.orientacao} onChange={(e) => setOrientacao(e.target.value)} />
                <div className="acoes">
                  <button type="button" className="etg-mini etg-mini-forte" onClick={() => { void onSalvar({ orientacao: orientacao.trim() && orientacao.trim() !== secao.orientacao ? orientacao.trim() : undefined }); setEditandoOrientacao(false); }}>Salvar orientação</button>
                  {estado.orientacao && <button type="button" className="etg-mini" onClick={() => { setOrientacao(''); void onSalvar({ orientacao: undefined }); setEditandoOrientacao(false); }}>Voltar ao texto padrão</button>}
                </div>
              </>
            ) : (
              <>
                <p className="etg-texto">{estado.orientacao || secao.orientacao}</p>
                <button type="button" className="etg-link" onClick={() => setEditandoOrientacao(true)}>Ajustar conforme o meu guia</button>
              </>
            )}
          </div>

          {secao.itens && (
            <ul className="etg-checklist">
              {secao.itens.map((i) => (
                <li key={i} className={marcados.includes(i) ? 'etg-check-feito' : ''}>
                  <label><input type="checkbox" checked={marcados.includes(i)} onChange={() => void onSalvar({ marcados: marcados.includes(i) ? marcados.filter((x) => x !== i) : [...marcados, i] })} /><span>{i}</span></label>
                </li>
              ))}
            </ul>
          )}

          {secao.escrita && (
            <div className="campo">
              <label htmlFor={`${idCorpo}-t`}>Texto da seção <span className="etg-sub">≈ {fmt(pags)} {pags === 1 ? 'página' : 'páginas'}</span></label>
              <textarea id={`${idCorpo}-t`} rows={10} className="etg-texto-secao" value={texto} placeholder="Vá escrevendo ou colando trechos aqui…" onChange={(e) => setTexto(e.target.value)} onBlur={() => void guardar()} />
            </div>
          )}
          <div className="campo">
            <label htmlFor={`${idCorpo}-i`}>Informações importantes (opcional)</label>
            <textarea id={`${idCorpo}-i`} rows={2} value={info} placeholder="Ex.: a orientadora pediu no mínimo 3 páginas; citar o PPP da escola." onChange={(e) => setInfo(e.target.value)} onBlur={() => void guardar()} />
          </div>

          {secao.escrita && separadas.length > 0 && (
            <details className="etg-puxar">
              <summary>Puxar do diário de campo ({separadas.length})</summary>
              <ul>
                {separadas.map((n) => (
                  <li key={n.id}>
                    <p><strong>{formatarDiaCurto(n.dia)}</strong> {n.texto.length > 160 ? `${n.texto.slice(0, 160)}…` : n.texto}</p>
                    <button type="button" className="etg-mini" onClick={() => inserir(n)}>Inserir no texto</button>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="etg-secao-pe">
            {secao.escrita && <button type="button" className="etg-mini" onClick={() => void guardar()}>Salvar texto</button>}
            {salvo && <span className="etg-salvo" role="status">Salvo ✓</span>}
            <label className="etg-check"><input type="checkbox" checked={!!estado.concluida} onChange={(e) => { const pronta = e.target.checked; void guardar().then(() => onPronta(pronta)); }} />Esta parte está pronta</label>
          </div>
        </div>
      )}
    </li>
  );
}
