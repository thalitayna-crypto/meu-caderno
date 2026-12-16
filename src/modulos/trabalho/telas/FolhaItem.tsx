import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import {
  type CategoriaNota, type DadosItem, type ItemTrabalho, NOME_DA_CATEGORIA, NOME_DA_MARCA, NOME_DA_PRIORIDADE, NOME_DO_STATUS, type TipoItem,
} from '../modelo';
import { repositorioItens } from '../repositorios';

type Opcao = { valor: string; nome: string };
type Campo =
  | { chave: string; rotulo: string; tipo: 'texto' | 'area' | 'data' | 'hora' | 'tel'; obrigatorio?: boolean; dica?: string }
  | { chave: string; rotulo: string; tipo: 'escolha' | 'marcas'; opcoes: Opcao[] }
  | { chave: string; rotulo: string; tipo: 'caixa' };

export type TipoEditavel = Exclude<TipoItem, 'projeto'>;

const opcoes = <K extends string>(nomes: Record<K, string>, ordem: K[]): Opcao[] => ordem.map((v) => ({ valor: v, nome: nomes[v] }));
export const PAPEIS = ['Responsável', 'Coordenação', 'Professora', 'Direção', 'Secretaria', 'Terapeuta', 'Outro'];

interface Formulario { novo: string; editar: string; campos: (Campo | Campo[])[]; padrao: Record<string, unknown>; artigo: 'o' | 'a' }

const FORMULARIOS: Record<TipoEditavel, Formulario> = {
  evento: {
    novo: 'Novo evento da escola', editar: 'Editar evento', artigo: 'o', padrao: {},
    campos: [
      { chave: 'titulo', rotulo: 'Evento', tipo: 'texto', obrigatorio: true, dica: 'Ex.: Reunião de pais, Festa junina' },
      { chave: 'dia', rotulo: 'Dia', tipo: 'data', obrigatorio: true },
      [{ chave: 'hora', rotulo: 'Começa (opcional)', tipo: 'hora' }, { chave: 'horaFim', rotulo: 'Termina (opcional)', tipo: 'hora' }],
      { chave: 'notas', rotulo: 'Anotações (opcional)', tipo: 'area' },
    ],
  },
  tarefa: {
    novo: 'Nova demanda', editar: 'Editar demanda', artigo: 'a', padrao: { prioridade: 'media', status: 'a-fazer', relatorio: false },
    campos: [
      { chave: 'titulo', rotulo: 'O que fazer', tipo: 'texto', obrigatorio: true },
      { chave: 'dia', rotulo: 'Prazo (opcional)', tipo: 'data' },
      { chave: 'prioridade', rotulo: 'Prioridade', tipo: 'escolha', opcoes: opcoes(NOME_DA_PRIORIDADE, ['baixa', 'media', 'alta']) },
      { chave: 'status', rotulo: 'Situação', tipo: 'escolha', opcoes: opcoes(NOME_DO_STATUS, ['a-fazer', 'fazendo', 'feito']) },
      { chave: 'relatorio', rotulo: 'É prazo de relatório ou devolutiva', tipo: 'caixa' },
      { chave: 'notas', rotulo: 'Anotações (opcional)', tipo: 'area' },
    ],
  },
  lembrete: {
    novo: 'Novo lembrete para os pais', editar: 'Editar lembrete', artigo: 'o', padrao: { comunicado: false },
    campos: [
      { chave: 'texto', rotulo: 'Recado', tipo: 'area', obrigatorio: true, dica: 'Ex.: Mandar troca de roupa amanhã' },
      { chave: 'dia', rotulo: 'Quando avisar', tipo: 'data', obrigatorio: true },
      { chave: 'comunicado', rotulo: 'Já comuniquei', tipo: 'caixa' },
    ],
  },
  contato: {
    novo: 'Novo contato', editar: 'Editar contato', artigo: 'o', padrao: { papel: 'Responsável' },
    campos: [
      { chave: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
      { chave: 'papel', rotulo: 'Quem é', tipo: 'escolha', opcoes: PAPEIS.map((p) => ({ valor: p, nome: p })) },
      { chave: 'telefone', rotulo: 'Telefone (opcional)', tipo: 'tel', dica: '(11) 98765-4321' },
      { chave: 'notas', rotulo: 'Anotações (opcional)', tipo: 'area' },
    ],
  },
  nota: {
    novo: 'Nova anotação', editar: 'Editar anotação', artigo: 'a', padrao: { categoria: 'observacao' },
    campos: [
      { chave: 'categoria', rotulo: 'Tipo', tipo: 'escolha', opcoes: [] },
      { chave: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true },
      { chave: 'dia', rotulo: 'Dia (opcional)', tipo: 'data' },
      { chave: 'texto', rotulo: 'Anotação (opcional)', tipo: 'area' },
    ],
  },
  material: {
    novo: 'Novo material', editar: 'Editar material', artigo: 'o', padrao: { resolvido: false },
    campos: [
      { chave: 'nome', rotulo: 'Material', tipo: 'texto', obrigatorio: true },
      { chave: 'quantidade', rotulo: 'Quantidade (opcional)', tipo: 'texto', dica: 'Ex.: 2 pacotes' },
      { chave: 'resolvido', rotulo: 'Já separei ou repus', tipo: 'caixa' },
    ],
  },
  registro: {
    novo: 'Registro do dia', editar: 'Editar registro', artigo: 'o', padrao: { marcas: [] },
    campos: [
      { chave: 'dia', rotulo: 'Dia', tipo: 'data', obrigatorio: true },
      { chave: 'texto', rotulo: 'Como foi o turno', tipo: 'area', obrigatorio: true },
      { chave: 'marcas', rotulo: 'Marcas', tipo: 'marcas', opcoes: opcoes(NOME_DA_MARCA, ['positivo', 'atencao', 'comunicar']) },
    ],
  },
};

const ehVazio = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim());

/**
 * Folha genérica para criar ou editar um item do Trabalho (evento, demanda, lembrete, contato, anotação, material, registro).
 * `categorias` limita os tipos de anotação mostrados; `repetir` oferece "Salvar e adicionar outro" (para passar o calendário da escola).
 */
export function FolhaItem({ tipo, item, predefinido, categorias, repetir = false, onFechar }: {
  tipo: TipoEditavel; item?: ItemTrabalho; predefinido?: Record<string, unknown>; categorias?: CategoriaNota[]; repetir?: boolean; onFechar: () => void;
}) {
  const { db } = useApp();
  const base = useId();
  const erroId = `${base}-erro`;
  const primeiro = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const ocupado = useRef(false);
  const form = FORMULARIOS[tipo];
  const inicial = () => ({ dia: tipo === 'tarefa' || tipo === 'nota' ? '' : hojeISO(), ...form.padrao, ...predefinido, ...(item ?? {}) }) as Record<string, unknown>;
  const [valores, setValores] = useState<Record<string, unknown>>(inicial);
  const [erro, setErro] = useState<{ texto: string; campo?: string } | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvos, setSalvos] = useState(0);
  useEffect(() => primeiro.current?.focus(), [salvos]);

  const mudar = (chave: string, valor: unknown) => setValores((v) => ({ ...v, [chave]: valor }));
  const campos = form.campos.map((c) => (Array.isArray(c) ? c : [c])).map((linha) => linha.map((c) => (
    c.chave === 'categoria' && c.tipo === 'escolha'
      ? { ...c, opcoes: opcoes(NOME_DA_CATEGORIA, categorias ?? ['observacao', 'reuniao', 'recado']) }
      : c
  )));

  const salvar = async (e: FormEvent | null, outro = false) => {
    e?.preventDefault();
    if (ocupado.current) return;
    const todos = campos.flat();
    const faltando = todos.find((c) => 'obrigatorio' in c && c.obrigatorio && ehVazio(valores[c.chave]));
    let problema: { texto: string; campo?: string } | null = faltando ? { texto: `Preencha: ${faltando.rotulo.toLowerCase()}.`, campo: faltando.chave } : null;
    if (!problema && tipo === 'evento' && valores.hora && valores.horaFim && String(valores.horaFim) <= String(valores.hora)) problema = { texto: 'O evento precisa terminar depois de começar.', campo: 'horaFim' };
    setErro(problema);
    if (problema) return;
    const dados: Record<string, unknown> = { tipo };
    for (const c of todos) {
      const v = valores[c.chave];
      dados[c.chave] = typeof v === 'string' ? (v.trim() || undefined) : v;
    }
    if (tipo === 'lembrete') dados.comunicadoEm = dados.comunicado ? ((item as { comunicadoEm?: string } | undefined)?.comunicadoEm ?? hojeISO()) : undefined;
    ocupado.current = true;
    setSalvando(true);
    try {
      const repo = repositorioItens(db);
      if (item) await repo.atualizar(item.id, dados as Partial<DadosItem>);
      else await repo.criar(dados as DadosItem);
      if (outro) {
        // Mantém o dia: no calendário da escola, os eventos costumam vir em sequência.
        setValores({ ...form.padrao, ...predefinido, dia: valores.dia });
        setSalvos((n) => n + 1);
      } else onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!item) return;
    await repositorioItens(db).excluir(item.id);
    onFechar();
  };

  let primeiroCampo = true;
  const renderCampo = (c: Campo) => {
    const id = `${base}-${c.chave}`;
    const invalido = erro?.campo === c.chave ? { 'aria-invalid': true as const, 'aria-describedby': erroId } : {};
    const ref = primeiroCampo && (c.tipo === 'texto' || c.tipo === 'area') ? primeiro : undefined;
    if (ref) primeiroCampo = false;
    const valor = valores[c.chave];
    if (c.tipo === 'escolha' || c.tipo === 'marcas') {
      const lista = (valor as string[] | undefined) ?? [];
      return (
        <fieldset key={c.chave} className="campo">
          <legend>{c.rotulo}</legend>
          <div className="trab-opcoes">
            {c.opcoes.map((o) => (
              <label key={o.valor} className="pilula-opcao">
                {c.tipo === 'escolha'
                  ? <input type="radio" name={id} checked={valor === o.valor} onChange={() => mudar(c.chave, o.valor)} />
                  : <input type="checkbox" checked={lista.includes(o.valor)} onChange={(e) => mudar(c.chave, e.target.checked ? [...lista, o.valor] : lista.filter((x) => x !== o.valor))} />}
                {o.nome}
              </label>
            ))}
          </div>
        </fieldset>
      );
    }
    if (c.tipo === 'caixa') {
      return (
        <label key={c.chave} className="pilula-opcao trab-caixa">
          <input type="checkbox" checked={Boolean(valor)} onChange={(e) => mudar(c.chave, e.target.checked)} />
          {c.rotulo}
        </label>
      );
    }
    const comum = { id, value: (valor as string | undefined) ?? '', onChange: (e: { target: { value: string } }) => mudar(c.chave, e.target.value), ...invalido };
    return (
      <div key={c.chave} className="campo">
        <label htmlFor={id}>{c.rotulo}</label>
        {c.tipo === 'area'
          ? <textarea ref={ref} rows={3} maxLength={4000} placeholder={'dica' in c ? c.dica : undefined} {...comum} />
          : <input
              ref={ref} autoComplete="off" maxLength={c.tipo === 'texto' ? 140 : 30} placeholder={'dica' in c ? c.dica : undefined}
              type={c.tipo === 'data' ? 'date' : c.tipo === 'hora' ? 'time' : c.tipo === 'tel' ? 'tel' : 'text'}
              inputMode={c.tipo === 'tel' ? 'tel' : undefined} {...comum}
            />}
      </div>
    );
  };

  return (
    <Folha titulo={item ? form.editar : form.novo} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        {campos.map((linha, i) => (linha.length > 1 ? <div key={i} className="folha-linha">{linha.map(renderCampo)}</div> : renderCampo(linha[0])))}
        {salvos > 0 && <p className="nota" role="status">{salvos === 1 ? '1 evento salvo.' : `${salvos} eventos salvos.`} Pode continuar.</p>}
        {erro && <p id={erroId} className="aviso" role="alert">{erro.texto}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir? Não dá para desfazer.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void excluir()}>Excluir de vez</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit" disabled={salvando}>Salvar</Botao>
            {repetir && !item && <Botao variante="secundario" disabled={salvando} onClick={() => void salvar(null, true)}>Salvar e adicionar outro</Botao>}
            {item && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
