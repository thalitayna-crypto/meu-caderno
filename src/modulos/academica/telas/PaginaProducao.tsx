import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useApp, useConsulta } from '../../../estado';
import { formatarReais } from '../../../nucleo/dinheiro';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { desfazerPagamento, registrarPagamento } from '../financeiro';
import {
  type Custo, ETAPAS, NOME_DA_MODALIDADE, NOME_DO_FORMATO, NOME_DO_STATUS, NOME_DO_VEICULO, PROXIMO_PASSO, type Status, TOM_DO_STATUS,
} from '../modelo';
import { duplicar, indiceDaEtapa, referencia } from '../regras';
import { repositorioAcademico } from '../repositorios';
import { FolhaCusto, FolhaLancar } from './FolhasValor';
import { FolhaProducao } from './FolhaProducao';
import { Check, Etiqueta, EtiquetaStatus, Faltam, nomeDoPrazo, PontoDoPrazo } from './pecas';
import type { DadosAcademica } from './usoAcademica';

const TOM_SITUACAO = { pendente: 'amarelo', pago: 'verde', isento: 'cinza' } as const;
const NOME_SITUACAO = { pendente: 'A pagar', pago: 'Pago', isento: 'Isento' } as const;

/** Uma produção: etapa, prazos, autores, valores (ligados às Finanças), links e anotações. */
export function PaginaProducao({ dados }: { dados: DadosAcademica }) {
  const { id } = useParams();
  const { db } = useApp();
  const navegar = useNavigate();
  const [hoje] = useState(hojeISO);
  const [editando, setEditando] = useState(false);
  const [folhaCusto, setFolhaCusto] = useState<{ custo?: Custo } | null>(null);
  const [lancando, setLancando] = useState<Custo | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const p = dados.producoes.find((x) => x.id === id);
  // Logo depois de criar ou duplicar, a lista ainda não chegou: confere no banco antes de voltar.
  const noBanco = useConsulta(async () => ({ existe: Boolean(id && (await repositorioAcademico(db).obter(id))) }), [db, id]);
  if (!p) return noBanco && !noBanco.existe ? <Navigate to="/academica/producoes" replace /> : null;

  const repo = repositorioAcademico(db);
  const mudarStatus = (s: Status) => void repo.atualizar(p.id, { status: s });
  const alternarPrazo = (pid: string) => void repo.atualizar(p.id, { prazos: p.prazos.map((x) => (x.id === pid ? { ...x, feito: !x.feito } : x)) });
  const passo = PROXIMO_PASSO[p.status];
  const etapa = indiceDaEtapa(p.status);
  const encerrado = p.status === 'rejeitado' || p.status === 'desistiu';
  const total = p.custos.reduce((s, c) => s + (c.situacao === 'isento' ? 0 : c.valor), 0);
  const aPagar = p.custos.reduce((s, c) => s + (c.situacao === 'pendente' ? c.valor : 0), 0);

  const copiar = async () => {
    try { await navigator.clipboard.writeText(referencia(p)); setCopiado(true); } catch { setCopiado(false); }
  };
  const fazerCopia = async () => {
    const nova = await repo.criar(duplicar(p));
    navegar(`/academica/producao/${nova.id}`);
  };
  const excluir = async () => { await repo.excluir(p.id); navegar('/academica/producoes'); };

  return (
    <div className="aca-corpo">
      <Link to="/academica/producoes" className="aca-voltar">← Produções</Link>
      <section className="aca-cartao aca-detalhe-topo" aria-label="Produção">
        <div className="aca-producao-topo">
          <Etiqueta tom="lilas">{NOME_DO_FORMATO[p.formato]}</Etiqueta>
          <EtiquetaStatus status={p.status} />
          {p.modalidade && <Etiqueta>{NOME_DA_MODALIDADE[p.modalidade]}</Etiqueta>}
        </div>
        <h2 className="aca-detalhe-titulo">{p.titulo}</h2>
        <p className="aca-producao-evento">{[p.evento, NOME_DO_VEICULO[p.veiculo], p.ano].filter(Boolean).join(' · ')}</p>

        <ol className="aca-etapas" aria-label="Etapas do trabalho">
          {ETAPAS.map((e, i) => (
            <li key={e}>
              <button
                type="button" aria-current={p.status === e ? 'step' : undefined}
                className={`aca-etapa${!encerrado && i <= etapa ? ` aca-etapa-feita aca-fundo-${TOM_DO_STATUS[p.status]}` : ''}`}
                onClick={() => mudarStatus(e)}
              >
                <span className="aca-etapa-bolinha" aria-hidden="true">{i + 1}</span>
                <span className="aca-etapa-nome">{NOME_DO_STATUS[e]}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="aca-detalhe-acoes">
          {passo && <Botao onClick={() => mudarStatus(passo.para)}>{passo.texto}</Botao>}
          {(p.status === 'submetido' || p.status === 'avaliacao') && <Botao variante="secundario" onClick={() => mudarStatus('rejeitado')}>Não foi aceito</Botao>}
          {!encerrado && p.status !== 'publicado' && <button type="button" className="aca-link" onClick={() => mudarStatus('desistiu')}>Desisti deste</button>}
          {encerrado && <Botao variante="secundario" onClick={() => mudarStatus('escrita')}>Retomar</Botao>}
        </div>
      </section>

      <div className="aca-grade-detalhe">
        <section className="aca-cartao" aria-label="Prazos">
          <div className="aca-cartao-cabeca">
            <h3 className="titulo titulo-secao">Prazos</h3>
            <button type="button" className="aca-link" onClick={() => setEditando(true)}>Adicionar prazo</button>
          </div>
          {p.prazos.length ? (
            <ul className="aca-lista">
              {[...p.prazos].sort((a, b) => a.dia.localeCompare(b.dia)).map((x) => (
                <li key={x.id} className={`aca-item${x.feito ? ' aca-item-feito' : ''}`}>
                  <Check feito={x.feito} rotulo={x.feito ? `Reabrir: ${nomeDoPrazo(x)}` : `Cumprido: ${nomeDoPrazo(x)}`} onClick={() => alternarPrazo(x.id)} />
                  <div className="aca-item-corpo">
                    <span className="aca-item-titulo"><PontoDoPrazo x={x} /> {nomeDoPrazo(x)}</span>
                    <span className="aca-item-linha">{formatarDiaCurto(x.dia)} {!x.feito && !encerrado && <Faltam dia={x.dia} hoje={hoje} />}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="nota">Sem prazos. Anote inscrição, submissão e data do evento: eles aparecem no calendário.</p>}
        </section>

        <section className="aca-cartao" aria-label="Valores">
          <div className="aca-cartao-cabeca">
            <h3 className="titulo titulo-secao">Valores</h3>
            <button type="button" className="aca-link" onClick={() => setFolhaCusto({})}>Adicionar valor</button>
          </div>
          {p.custos.length ? (
            <>
              <ul className="aca-lista">
                {p.custos.map((c) => {
                  const lancado = Boolean(c.movimentacaoId && dados.lancados.has(c.movimentacaoId));
                  return (
                    <li key={c.id} className="aca-item aca-custo">
                      <button type="button" className="aca-item-corpo aca-item-botao" onClick={() => setFolhaCusto({ custo: c })}>
                        <span className="aca-item-titulo">{c.descricao} <span className="aca-valor">{formatarReais(c.valor)}</span></span>
                        <span className="aca-item-linha">
                          <Etiqueta tom={TOM_SITUACAO[c.situacao]}>{NOME_SITUACAO[c.situacao]}</Etiqueta>
                          {c.vencimento && c.situacao === 'pendente' && <span>até {formatarDiaCurto(c.vencimento)}</span>}
                          {lancado && <Etiqueta tom="azul">Nas Finanças</Etiqueta>}
                        </span>
                      </button>
                      <div className="aca-custo-acoes">
                        {c.situacao === 'pendente' && <button type="button" className="aca-mini-botao aca-mini-forte" onClick={() => void registrarPagamento(db, p, c.id, hoje)}>Registrar pagamento</button>}
                        {c.situacao === 'pago' && <button type="button" className="aca-mini-botao" onClick={() => void desfazerPagamento(db, p, c.id)}>Desfazer</button>}
                        {!lancado && c.situacao !== 'isento' && <button type="button" className="aca-mini-botao" onClick={() => setLancando(c)}>Lançar nas Finanças</button>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="aca-total">Total {formatarReais(total)}{aPagar > 0 && <> · <strong>a pagar {formatarReais(aPagar)}</strong></>}</p>
            </>
          ) : <p className="nota">Inscrição, hospedagem, passagem… Cadastre aqui e lance nas Finanças com um toque.</p>}
        </section>

        <section className="aca-cartao" aria-label="Autoria">
          <div className="aca-cartao-cabeca">
            <h3 className="titulo titulo-secao">{p.sozinha ? 'Autoria individual' : 'Autores'}</h3>
            <button type="button" className="aca-link" onClick={() => setEditando(true)}>Editar</button>
          </div>
          {p.sozinha ? <p className="nota">Você está fazendo sozinha.</p> : (
            <ol className="aca-autores-lista">
              {p.autores.map((a) => (
                <li key={a.id}>
                  <span className="aca-item-titulo">{a.nome || 'Você'}{a.eu && a.nome ? ' (você)' : ''}</span>
                  {a.correspondente && <Etiqueta tom="azul">Correspondente</Etiqueta>}
                  {a.aguardando && <Etiqueta tom="amarelo">Aguardando confirmação</Etiqueta>}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="aca-cartao" aria-label="Links e anotações">
          <div className="aca-cartao-cabeca">
            <h3 className="titulo titulo-secao">Links e anotações</h3>
            <button type="button" className="aca-link" onClick={() => setEditando(true)}>Editar</button>
          </div>
          <div className="aca-links">
            {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className="aca-link-externo">Edital ou site do evento ↗</a>}
            {p.linkPublicacao && <a href={p.linkPublicacao} target="_blank" rel="noopener noreferrer" className="aca-link-externo">Publicação ou certificado ↗</a>}
          </div>
          {p.parecer && <><h4 className="aca-rotulo">Parecer dos avaliadores</h4><p className="aca-texto">{p.parecer}</p></>}
          {p.notas && <><h4 className="aca-rotulo">Anotações</h4><p className="aca-texto">{p.notas}</p></>}
          {!p.link && !p.linkPublicacao && !p.parecer && !p.notas && <p className="nota">Guarde o link do edital, o DOI ou o certificado, e o que os avaliadores disseram.</p>}
          <div className="aca-referencia">
            <h4 className="aca-rotulo">Referência simples</h4>
            <p className="aca-texto">{referencia(p)}</p>
            <button type="button" className="aca-link" onClick={() => void copiar()}>{copiado ? 'Copiada!' : 'Copiar referência'}</button>
          </div>
        </section>
      </div>

      {confirmando ? (
        <div className="confirmacao aca-cartao">
          <p>Excluir “{p.titulo}”? Não dá para desfazer. Lançamentos nas Finanças continuam lá.</p>
          <div className="acoes">
            <Botao variante="perigo" autoFocus onClick={() => void excluir()}>Excluir de vez</Botao>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
          </div>
        </div>
      ) : (
        <div className="acoes aca-rodape">
          <Botao onClick={() => setEditando(true)}>Editar produção</Botao>
          <Botao variante="secundario" onClick={() => void fazerCopia()}>Duplicar (outro formato no mesmo evento)</Botao>
          <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>
        </div>
      )}

      {editando && <FolhaProducao producao={p} onFechar={() => setEditando(false)} />}
      {folhaCusto && <FolhaCusto producao={p} custo={folhaCusto.custo} contas={dados.contas} onFechar={() => setFolhaCusto(null)} />}
      {lancando && <FolhaLancar producao={p} custo={lancando} contas={dados.contas} onFechar={() => setLancando(null)} />}
    </div>
  );
}
