import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import {
  type Avaliacao, type DadosAvaliacao, type Disciplina, NOME_DA_PRIORIDADE, NOME_DO_STATUS, NOME_DO_TIPO, type Prioridade,
  type StatusTarefa, type TipoAvaliacao,
} from '../modelo';
import { lerNota, statusDe } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

const TIPOS: TipoAvaliacao[] = ['prova', 'trabalho', 'lista', 'projeto', 'atividade', 'questionario'];
const STATUS: StatusTarefa[] = ['nao-iniciado', 'em-andamento', 'entregue'];
const PRIORIDADES: Prioridade[] = ['baixa', 'media', 'alta'];
const decimal = (n: number) => String(n).replace('.', ',');
const lerPositivo = (t: string) => {
  const s = t.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? Number(s) : null;
};
const lerNaoNegativo = (t: string) => {
  const s = t.trim().replace(',', '.');
  if (!s) return undefined;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : null;
};

function tituloDaFolha(avaliacao?: Avaliacao, predefinido?: Partial<DadosAvaliacao>): string {
  if (avaliacao) return 'Editar avaliação';
  if (!predefinido?.tipo) return 'Nova avaliação';
  if (predefinido.tipo === 'prova') return 'Nova prova';
  if (predefinido.tipo === 'questionario') return 'Novo questionário';
  return 'Nova tarefa';
}

/**
 * Criar ou editar uma prova, tarefa ou questionário.
 * Com `disciplinas` (e sem editar), pergunta a disciplina; senão, usa `disciplinaId`.
 * `predefinido` preenche campos de uma nova (ex.: os questionários do AVA).
 */
export function FolhaAvaliacao({ disciplinaId, disciplinas, avaliacao, predefinido, onFechar }: {
  disciplinaId?: string; disciplinas?: Disciplina[]; avaliacao?: Avaliacao; predefinido?: Partial<DadosAvaliacao>; onFechar: () => void;
}) {
  const { db } = useApp();
  const ids = {
    disciplina: useId(), nome: useId(), data: useId(), hora: useId(), peso: useId(), nota: useId(), maxima: useId(),
    pontos: useId(), topicos: useId(), feedback: useId(), erro: useId(),
  };
  const campoNome = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);
  const inicial = { ...predefinido, ...avaliacao };
  const escolheDisciplina = !avaliacao && Boolean(disciplinas);

  const [disciplina, setDisciplina] = useState(avaliacao?.disciplinaId ?? disciplinaId ?? disciplinas?.[0]?.id ?? '');
  const [tipo, setTipo] = useState<TipoAvaliacao>(inicial.tipo ?? 'prova');
  const [titulo, setTitulo] = useState(inicial.titulo ?? '');
  const [data, setData] = useState(inicial.data ?? hojeISO());
  const [hora, setHora] = useState(inicial.hora ?? '');
  const [peso, setPeso] = useState(decimal(inicial.peso ?? 1));
  const [nota, setNota] = useState(inicial.nota === undefined ? '' : decimal(inicial.nota));
  const [maxima, setMaxima] = useState(decimal(inicial.notaMaxima ?? 10));
  const [status, setStatus] = useState<StatusTarefa>(avaliacao ? statusDe(avaliacao) : 'nao-iniciado');
  const [prioridade, setPrioridade] = useState<Prioridade>(inicial.prioridade ?? 'media');
  const [extra, setExtra] = useState(inicial.extra ?? false);
  const [pontos, setPontos] = useState(inicial.pontosGuardados === undefined ? '' : decimal(inicial.pontosGuardados));
  const [topicos, setTopicos] = useState(inicial.topicos ?? '');
  const [feedback, setFeedback] = useState(inicial.feedback ?? '');
  const [erro, setErro] = useState<{ texto: string; campo?: string } | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => campoNome.current?.focus(), []);
  const eProva = tipo === 'prova';

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado.current) return;
    const pesoN = lerPositivo(peso);
    const maximaN = lerPositivo(maxima);
    const notaN = maximaN === null ? null : lerNota(nota, maximaN);
    const pontosN = eProva ? lerNaoNegativo(pontos) : undefined;
    let problema: { texto: string; campo?: string } | null = null;
    if (!disciplina) problema = { texto: 'Escolha a disciplina.', campo: ids.disciplina };
    else if (!titulo.trim()) problema = { texto: 'Dê um nome à avaliação.', campo: ids.nome };
    else if (!data) problema = { texto: 'Escolha o dia.', campo: ids.data };
    else if (pesoN === null) problema = { texto: 'O peso precisa ser um número maior que zero.', campo: ids.peso };
    else if (maximaN === null) problema = { texto: 'A nota máxima precisa ser maior que zero.', campo: ids.maxima };
    else if (notaN === null) problema = { texto: `A nota vai de 0 a ${decimal(maximaN)}.`, campo: ids.nota };
    else if (pontosN === null) problema = { texto: 'Os pontos garantidos precisam ser um número.', campo: ids.pontos };
    setErro(problema);
    if (problema) return;
    const statusFinal: StatusTarefa = eProva ? (notaN === undefined ? 'nao-iniciado' : 'entregue') : status;
    const dados: DadosAvaliacao = {
      disciplinaId: disciplina, titulo: titulo.trim(), tipo, data, hora: hora || undefined,
      peso: pesoN!, nota: notaN ?? undefined, notaMaxima: maximaN!,
      entregue: statusFinal === 'entregue', status: statusFinal,
      prioridade: eProva ? undefined : prioridade,
      extra: tipo === 'questionario' ? extra : undefined,
      pontosGuardados: pontosN ?? undefined,
      topicos: eProva && topicos.trim() ? topicos.trim() : undefined,
      feedback: notaN !== undefined && feedback.trim() ? feedback.trim() : undefined,
    };
    ocupado.current = true;
    setSalvando(true);
    try {
      const { avaliacoes } = repositoriosFaculdade(db);
      if (avaliacao) await avaliacoes.atualizar(avaliacao.id, dados);
      else await avaliacoes.criar(dados);
      onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!avaliacao || ocupado.current) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      await repositoriosFaculdade(db).avaliacoes.excluir(avaliacao.id);
      onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const invalido = (id: string) => (erro?.campo === id ? { 'aria-invalid': true, 'aria-describedby': ids.erro } : {});

  return (
    <Folha titulo={tituloDaFolha(avaliacao, predefinido)} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        {escolheDisciplina && (
          <div className="campo">
            <label htmlFor={ids.disciplina}>Disciplina</label>
            <select id={ids.disciplina} value={disciplina} {...invalido(ids.disciplina)} onChange={(e) => setDisciplina(e.target.value)}>
              {disciplinas!.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
            </select>
          </div>
        )}
        <fieldset className="campo">
          <legend>Tipo</legend>
          <div className="faculdade-tipos">
            {TIPOS.map((t) => (
              <label key={t} className="pilula-opcao">
                <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} />
                {NOME_DO_TIPO[t]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="campo">
          <label htmlFor={ids.nome}>Nome</label>
          <input id={ids.nome} ref={campoNome} type="text" value={titulo} autoComplete="off" maxLength={100} placeholder="Ex.: P1, Lista 3, Seminário" {...invalido(ids.nome)} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={ids.data}>{eProva ? 'Dia' : 'Prazo'}</label>
            <input id={ids.data} type="date" value={data} {...invalido(ids.data)} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.hora}>Hora (opcional)</label>
            <input id={ids.hora} type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>

        {!eProva && (
          <>
            <fieldset className="campo">
              <legend>Situação</legend>
              <div className="faculdade-tipos">
                {STATUS.map((s) => (
                  <label key={s} className="pilula-opcao">
                    <input type="radio" name="status" checked={status === s} onChange={() => setStatus(s)} />
                    {NOME_DO_STATUS[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="campo">
              <legend>Prioridade</legend>
              <div className="faculdade-tipos">
                {PRIORIDADES.map((p) => (
                  <label key={p} className="pilula-opcao">
                    <input type="radio" name="prioridade" checked={prioridade === p} onChange={() => setPrioridade(p)} />
                    {NOME_DA_PRIORIDADE[p]}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        <div className="folha-linha faculdade-numeros">
          <div className="campo">
            <label htmlFor={ids.peso}>Peso</label>
            <input id={ids.peso} type="text" inputMode="decimal" value={peso} maxLength={5} disabled={extra} {...invalido(ids.peso)} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.nota}>Nota (opcional)</label>
            <input id={ids.nota} type="text" inputMode="decimal" value={nota} maxLength={6} placeholder="—" {...invalido(ids.nota)} onChange={(e) => setNota(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.maxima}>Nota máxima</label>
            <input id={ids.maxima} type="text" inputMode="decimal" value={maxima} maxLength={6} {...invalido(ids.maxima)} onChange={(e) => setMaxima(e.target.value)} />
          </div>
        </div>

        {tipo === 'questionario' && (
          <label className="pilula-opcao faculdade-entregue">
            <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
            Ponto extra: a nota soma direto na média
          </label>
        )}

        {eProva && (
          <>
            <div className="campo">
              <label htmlFor={ids.pontos}>Pontos já garantidos (opcional)</label>
              <input id={ids.pontos} type="text" inputMode="decimal" value={pontos} maxLength={5} placeholder="Ex.: 2 de um trabalho" {...invalido(ids.pontos)} onChange={(e) => setPontos(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor={ids.topicos}>O que estudar (opcional)</label>
              <textarea id={ids.topicos} value={topicos} rows={4} maxLength={4000} placeholder="Um tópico por linha" onChange={(e) => setTopicos(e.target.value)} />
            </div>
          </>
        )}

        {nota.trim() !== '' && (
          <div className="campo">
            <label htmlFor={ids.feedback}>Como foi? (opcional)</label>
            <textarea id={ids.feedback} value={feedback} rows={2} maxLength={1000} placeholder="O que deu certo, o que revisar" onChange={(e) => setFeedback(e.target.value)} />
          </div>
        )}

        {erro && <p id={ids.erro} className="aviso" role="alert">{erro.texto}</p>}

        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir esta avaliação? Não dá para desfazer.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus disabled={salvando} onClick={() => void excluir()}>Excluir de vez</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit" disabled={salvando}>Salvar</Botao>
            {avaliacao && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
