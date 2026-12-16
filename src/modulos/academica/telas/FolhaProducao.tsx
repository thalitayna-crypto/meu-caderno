import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { paraCentavos } from '../../../nucleo/dinheiro';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import {
  type Autor, type DadosProducao, type Modalidade, NOME_DA_MODALIDADE, NOME_DO_FORMATO, NOME_DO_PRAZO, NOME_DO_STATUS, NOME_DO_VEICULO,
  type Prazo, type Producao, type Status, type TipoPrazo, type TipoProducao, VEICULO_DO_FORMATO, type Veiculo,
} from '../modelo';
import { repositorioAcademico } from '../repositorios';

const FORMATOS = Object.keys(NOME_DO_FORMATO) as TipoProducao[];
const STATUS = Object.keys(NOME_DO_STATUS) as Status[];
const TIPOS_PRAZO = Object.keys(NOME_DO_PRAZO) as TipoPrazo[];
const ATALHOS: TipoPrazo[] = ['inscricao', 'resumo', 'completo', 'final', 'evento'];
const novoId = () => crypto.randomUUID();
const NOME_DO_EVENTO: Record<Veiculo, string> = { anais: 'Evento', periodico: 'Periódico', livro: 'Livro ou e-book', outro: 'Evento ou publicação' };

/** Criar ou editar uma produção: dados, autoria e prazos. Os valores ficam na página da produção. */
export function FolhaProducao({ producao, predefinido, onFechar }: { producao?: Producao; predefinido?: Partial<DadosProducao>; onFechar: () => void }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const base = useId();
  const id = (n: string) => `${base}-${n}`;
  const primeiro = useRef<HTMLInputElement>(null);
  const [hoje] = useState(hojeISO);
  const p = producao ?? predefinido;
  const [titulo, setTitulo] = useState(p?.titulo ?? '');
  const [formato, setFormato] = useState<TipoProducao>(p?.formato ?? 'resumo-expandido');
  const [veiculo, setVeiculo] = useState<Veiculo>(p?.veiculo ?? 'anais');
  const [evento, setEvento] = useState(p?.evento ?? '');
  const [modalidade, setModalidade] = useState<Modalidade | undefined>(p?.modalidade);
  const [ano, setAno] = useState(String(p?.ano ?? Number(hoje.slice(0, 4))));
  const [status, setStatus] = useState<Status>(p?.status ?? 'ideia');
  const [link, setLink] = useState(p?.link ?? '');
  const [linkPublicacao, setLinkPublicacao] = useState(p?.linkPublicacao ?? '');
  const [sozinha, setSozinha] = useState(p?.sozinha ?? true);
  const [autores, setAutores] = useState<Autor[]>(p?.autores?.length ? p.autores : [{ id: novoId(), nome: '', eu: true, correspondente: true }]);
  const [prazos, setPrazos] = useState<Prazo[]>(p?.prazos ?? []);
  const [valor, setValor] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [notas, setNotas] = useState(p?.notas ?? '');
  const [parecer, setParecer] = useState(p?.parecer ?? '');
  const [erro, setErro] = useState<{ texto: string; campo?: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => primeiro.current?.focus(), []);

  const escolherFormato = (f: TipoProducao) => { setFormato(f); setVeiculo(VEICULO_DO_FORMATO[f]); };
  const mudarAutor = (i: number, m: Partial<Autor>) => setAutores((l) => l.map((a, j) => (j === i ? { ...a, ...m } : m.correspondente ? { ...a, correspondente: false } : a)));
  const moverAutor = (i: number, d: -1 | 1) => setAutores((l) => {
    const n = [...l];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    return n;
  });
  const mudarPrazo = (i: number, m: Partial<Prazo>) => setPrazos((l) => l.map((x, j) => (j === i ? { ...x, ...m } : x)));
  const addPrazo = (tipo: TipoPrazo) => setPrazos((l) => [...l, { id: novoId(), tipo, dia: '', feito: false }]);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    const anoN = Number(ano);
    let custo: number | null = null;
    let problema: { texto: string; campo?: string } | null = null;
    if (!titulo.trim()) problema = { texto: 'Dê um título ao trabalho.', campo: 'titulo' };
    else if (!Number.isInteger(anoN) || anoN < 1990 || anoN > 2100) problema = { texto: 'Confira o ano.', campo: 'ano' };
    else if (prazos.some((x) => !x.dia)) problema = { texto: 'Cada prazo precisa de uma data (ou remova o que não usar).' };
    else if (!sozinha && !autores.some((a) => a.nome.trim())) problema = { texto: 'Escreva o nome de pelo menos um autor.' };
    else if (valor.trim()) {
      try { custo = paraCentavos(valor); if (custo <= 0) throw new Error(); } catch { problema = { texto: 'Valor inválido. Use, por exemplo, 120,00.', campo: 'valor' }; }
    }
    setErro(problema);
    if (problema) return;
    const dados: DadosProducao = {
      tipo: 'producao', titulo: titulo.trim(), formato, veiculo, evento: evento.trim() || undefined, modalidade: veiculo === 'anais' ? modalidade : undefined,
      ano: anoN, status, link: link.trim() || undefined, linkPublicacao: linkPublicacao.trim() || undefined, sozinha,
      autores: sozinha ? autores.filter((a) => a.eu).map((a) => ({ ...a, correspondente: true, aguardando: false })) : autores.filter((a) => a.nome.trim() || a.eu),
      prazos: [...prazos].sort((a, b) => a.dia.localeCompare(b.dia)).map((x) => ({ ...x, rotulo: x.tipo === 'outro' ? x.rotulo?.trim() || undefined : undefined })),
      custos: producao?.custos ?? (custo ? [{ id: novoId(), descricao: 'Inscrição', valor: custo, vencimento: vencimento || undefined, situacao: 'pendente' }] : []),
      notas: notas.trim() || undefined, parecer: parecer.trim() || undefined,
    };
    setSalvando(true);
    try {
      const repo = repositorioAcademico(db);
      if (producao) { await repo.atualizar(producao.id, dados); onFechar(); } else {
        const novo = await repo.criar(dados);
        onFechar();
        navegar(`/academica/producao/${novo.id}`);
      }
    } finally { setSalvando(false); }
  };

  const invalido = (campo: string) => (erro?.campo === campo ? { 'aria-invalid': true as const, 'aria-describedby': id('erro') } : {});

  return (
    <Folha titulo={producao ? 'Editar produção' : 'Nova produção'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={id('titulo')}>Título do trabalho</label>
          <input id={id('titulo')} ref={primeiro} type="text" maxLength={240} autoComplete="off" value={titulo} onChange={(e) => setTitulo(e.target.value)} {...invalido('titulo')} />
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={id('formato')}>Tipo de produção</label>
            <select id={id('formato')} value={formato} onChange={(e) => escolherFormato(e.target.value as TipoProducao)}>
              {FORMATOS.map((f) => <option key={f} value={f}>{NOME_DO_FORMATO[f]}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={id('status')}>Etapa</label>
            <select id={id('status')} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {STATUS.map((s) => <option key={s} value={s}>{NOME_DO_STATUS[s]}</option>)}
            </select>
          </div>
        </div>
        <fieldset className="campo">
          <legend>Onde vai sair</legend>
          <div className="aca-opcoes">
            {(Object.keys(NOME_DO_VEICULO) as Veiculo[]).map((v) => (
              <label key={v} className="pilula-opcao"><input type="radio" name={id('veiculo')} checked={veiculo === v} onChange={() => setVeiculo(v)} />{NOME_DO_VEICULO[v]}</label>
            ))}
          </div>
        </fieldset>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={id('evento')}>{NOME_DO_EVENTO[veiculo]} (opcional)</label>
            <input id={id('evento')} type="text" maxLength={160} autoComplete="off" value={evento} onChange={(e) => setEvento(e.target.value)} />
          </div>
          <div className="campo aca-campo-ano">
            <label htmlFor={id('ano')}>Ano</label>
            <input id={id('ano')} type="text" inputMode="numeric" maxLength={4} value={ano} onChange={(e) => setAno(e.target.value)} {...invalido('ano')} />
          </div>
        </div>
        {veiculo === 'anais' && (
          <fieldset className="campo">
            <legend>Modalidade do evento (opcional)</legend>
            <div className="aca-opcoes">
              {(Object.keys(NOME_DA_MODALIDADE) as Modalidade[]).map((m) => (
                <label key={m} className="pilula-opcao"><input type="checkbox" checked={modalidade === m} onChange={(e) => setModalidade(e.target.checked ? m : undefined)} />{NOME_DA_MODALIDADE[m]}</label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="campo">
          <label htmlFor={id('link')}>Link do edital ou do site (opcional)</label>
          <input id={id('link')} type="url" inputMode="url" maxLength={500} autoComplete="off" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
        </div>

        <fieldset className="campo">
          <legend>Autoria</legend>
          <div className="aca-opcoes">
            <label className="pilula-opcao"><input type="radio" name={id('autoria')} checked={sozinha} onChange={() => setSozinha(true)} />Sozinha</label>
            <label className="pilula-opcao"><input type="radio" name={id('autoria')} checked={!sozinha} onChange={() => setSozinha(false)} />Em coautoria</label>
          </div>
        </fieldset>
        <div className="aca-autores">
          {autores.map((a, i) => (!sozinha || a.eu) && (
            <div key={a.id} className={`aca-autor-linha${sozinha ? ' aca-autor-so' : ''}`}>
              {!sozinha && <span className="aca-autor-ordem" aria-hidden="true">{`${i + 1}º`}</span>}
              <input
                type="text" maxLength={120} autoComplete="off" value={a.nome} aria-label={a.eu ? 'Seu nome como autora' : `Autor ${i + 1}`}
                placeholder={a.eu ? 'Seu nome como autora (opcional)' : 'Nome do autor'} onChange={(e) => mudarAutor(i, { nome: e.target.value })}
              />
              {!sozinha && (
                <div className="aca-autor-acoes">
                  <label className="aca-mini"><input type="radio" name={id('corresp')} checked={Boolean(a.correspondente)} onChange={() => mudarAutor(i, { correspondente: true })} />Correspondente</label>
                  {!a.eu && <label className="aca-mini"><input type="checkbox" checked={Boolean(a.aguardando)} onChange={(e) => mudarAutor(i, { aguardando: e.target.checked })} />Aguardando confirmação</label>}
                  <button type="button" className="aca-icone" aria-label={`Subir ${a.nome || `autor ${i + 1}`}`} disabled={i === 0} onClick={() => moverAutor(i, -1)}>↑</button>
                  <button type="button" className="aca-icone" aria-label={`Descer ${a.nome || `autor ${i + 1}`}`} disabled={i === autores.length - 1} onClick={() => moverAutor(i, 1)}>↓</button>
                  {!a.eu && <button type="button" className="aca-icone" aria-label={`Remover ${a.nome || `autor ${i + 1}`}`} onClick={() => setAutores((l) => l.filter((_, j) => j !== i))}>×</button>}
                </div>
              )}
            </div>
          ))}
          {!sozinha && <button type="button" className="aca-link" onClick={() => setAutores((l) => [...l, { id: novoId(), nome: '' }])}>+ Adicionar autor</button>}
        </div>

        <fieldset className="campo aca-prazos-form">
          <legend>Prazos</legend>
          {prazos.map((x, i) => (
            <div key={x.id} className="aca-prazo-linha">
              <select aria-label={`Tipo do prazo ${i + 1}`} value={x.tipo} onChange={(e) => mudarPrazo(i, { tipo: e.target.value as TipoPrazo })}>
                {TIPOS_PRAZO.map((t) => <option key={t} value={t}>{NOME_DO_PRAZO[t]}</option>)}
              </select>
              <input type="date" aria-label={`Data: ${NOME_DO_PRAZO[x.tipo]}`} value={x.dia} onChange={(e) => mudarPrazo(i, { dia: e.target.value })} />
              <button type="button" className="aca-icone" aria-label={`Remover prazo ${NOME_DO_PRAZO[x.tipo]}`} onClick={() => setPrazos((l) => l.filter((_, j) => j !== i))}>×</button>
              {x.tipo === 'outro' && <input type="text" className="aca-prazo-rotulo" aria-label="Nome do prazo" placeholder="Qual prazo?" maxLength={80} value={x.rotulo ?? ''} onChange={(e) => mudarPrazo(i, { rotulo: e.target.value })} />}
            </div>
          ))}
          <div className="aca-atalhos" role="group" aria-label="Adicionar prazo">
            {ATALHOS.map((t) => <button key={t} type="button" className="aca-chip" onClick={() => addPrazo(t)}>+ {NOME_DO_PRAZO[t]}</button>)}
            <button type="button" className="aca-chip" onClick={() => addPrazo('outro')}>+ Outro</button>
          </div>
        </fieldset>

        {!producao && (
          <div className="folha-linha">
            <div className="campo">
              <label htmlFor={id('valor')}>Valor da inscrição (opcional)</label>
              <input id={id('valor')} type="text" inputMode="decimal" placeholder="R$ 0,00" value={valor} onChange={(e) => setValor(e.target.value)} {...invalido('valor')} />
            </div>
            <div className="campo">
              <label htmlFor={id('venc')}>Pagar até</label>
              <input id={id('venc')} type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
            </div>
          </div>
        )}
        {(producao || status === 'aceito' || status === 'publicado') && (
          <div className="campo">
            <label htmlFor={id('pub')}>Link da publicação, DOI ou certificado (opcional)</label>
            <input id={id('pub')} type="url" inputMode="url" maxLength={500} autoComplete="off" placeholder="https://" value={linkPublicacao} onChange={(e) => setLinkPublicacao(e.target.value)} />
          </div>
        )}
        <div className="campo">
          <label htmlFor={id('notas')}>Anotações (opcional)</label>
          <textarea id={id('notas')} rows={3} maxLength={4000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {producao && (
          <div className="campo">
            <label htmlFor={id('parecer')}>Parecer dos avaliadores (opcional)</label>
            <textarea id={id('parecer')} rows={3} maxLength={4000} placeholder="O que disseram e o que melhorar na próxima" value={parecer} onChange={(e) => setParecer(e.target.value)} />
          </div>
        )}
        {erro && <p id={id('erro')} className="aviso" role="alert">{erro.texto}</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit" disabled={salvando}>{producao ? 'Salvar' : 'Criar produção'}</Botao>
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
