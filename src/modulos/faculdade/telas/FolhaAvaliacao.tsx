import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type Avaliacao, type DadosAvaliacao, NOME_DO_TIPO, type TipoAvaliacao } from '../modelo';
import { lerNota } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

const TIPOS: TipoAvaliacao[] = ['prova', 'trabalho', 'atividade'];
const decimal = (n: number) => String(n).replace('.', ',');
const lerPositivo = (t: string) => {
  const s = t.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? Number(s) : null;
};

/** Criar ou editar uma prova, trabalho ou atividade de uma disciplina, com peso e nota. */
export function FolhaAvaliacao({ disciplinaId, avaliacao, onFechar }: { disciplinaId: string; avaliacao?: Avaliacao; onFechar: () => void }) {
  const { db } = useApp();
  const ids = { nome: useId(), data: useId(), hora: useId(), peso: useId(), nota: useId(), maxima: useId(), erro: useId() };
  const campoNome = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);

  const [tipo, setTipo] = useState<TipoAvaliacao>(avaliacao?.tipo ?? 'prova');
  const [titulo, setTitulo] = useState(avaliacao?.titulo ?? '');
  const [data, setData] = useState(avaliacao?.data ?? hojeISO());
  const [hora, setHora] = useState(avaliacao?.hora ?? '');
  const [peso, setPeso] = useState(avaliacao ? decimal(avaliacao.peso) : '1');
  const [nota, setNota] = useState(avaliacao?.nota === undefined ? '' : decimal(avaliacao.nota));
  const [maxima, setMaxima] = useState(avaliacao ? decimal(avaliacao.notaMaxima) : '10');
  const [entregue, setEntregue] = useState(avaliacao?.entregue ?? false);
  const [erro, setErro] = useState<{ texto: string; campo?: string } | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => campoNome.current?.focus(), []);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado.current) return;
    const pesoN = lerPositivo(peso);
    const maximaN = lerPositivo(maxima);
    const notaN = maximaN === null ? null : lerNota(nota, maximaN);
    let problema: { texto: string; campo?: string } | null = null;
    if (!titulo.trim()) problema = { texto: 'Dê um nome à avaliação.', campo: ids.nome };
    else if (!data) problema = { texto: 'Escolha o dia.', campo: ids.data };
    else if (pesoN === null) problema = { texto: 'O peso precisa ser um número maior que zero.', campo: ids.peso };
    else if (maximaN === null) problema = { texto: 'A nota máxima precisa ser maior que zero.', campo: ids.maxima };
    else if (notaN === null) problema = { texto: `A nota vai de 0 a ${decimal(maximaN)}.`, campo: ids.nota };
    setErro(problema);
    if (problema) return;
    const dados: DadosAvaliacao = {
      disciplinaId, titulo: titulo.trim(), tipo, data, hora: hora || undefined,
      peso: pesoN!, nota: notaN ?? undefined, notaMaxima: maximaN!, entregue,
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
    <Folha titulo={avaliacao ? 'Editar avaliação' : 'Nova avaliação'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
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
            <label htmlFor={ids.data}>Dia</label>
            <input id={ids.data} type="date" value={data} {...invalido(ids.data)} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.hora}>Hora (opcional)</label>
            <input id={ids.hora} type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>
        <div className="folha-linha faculdade-numeros">
          <div className="campo">
            <label htmlFor={ids.peso}>Peso</label>
            <input id={ids.peso} type="text" inputMode="decimal" value={peso} maxLength={5} {...invalido(ids.peso)} onChange={(e) => setPeso(e.target.value)} />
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
        <label className="pilula-opcao faculdade-entregue">
          <input type="checkbox" checked={entregue} onChange={(e) => setEntregue(e.target.checked)} />
          Já entreguei
        </label>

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
