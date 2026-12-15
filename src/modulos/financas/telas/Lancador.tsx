import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { type DiaISO, hojeISO, somarDias } from '../../../nucleo/datas';
import { paraCentavos } from '../../../nucleo/dinheiro';
import { Botao } from '../../../visual/componentes/Botao';
import { ErroFinancas, confirmarOcorrencia, editarMovimentacao, excluirMovimentacao, lancar } from '../nucleo/acoes';
import type { DadosFinancas } from '../nucleo/dados';
import type { Categoria, Movimentacao, Ocorrencia, TipoMov } from '../nucleo/modelo';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

export interface AlvoLancamento {
  mov?: Movimentacao;
  ocorrencia?: Ocorrencia;
}

interface Lancador {
  abrir(alvo?: AlvoLancamento): void;
}

const Contexto = createContext<Lancador | null>(null);

/** Dá `useLancador()` às telas de dentro e mostra a folha de lançamento quando aberta. */
export function ProvedorLancador({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState<{ alvo: AlvoLancamento; vez: number } | null>(null);
  const retorno = useRef<HTMLElement | null>(null);
  const lancador = useMemo<Lancador>(() => ({
    abrir(alvo = {}) {
      retorno.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setAberta((atual) => ({ alvo, vez: (atual?.vez ?? 0) + 1 }));
    },
  }), []);
  const fechar = () => {
    setAberta(null);
    retorno.current?.focus();
  };
  return (
    <Contexto.Provider value={lancador}>
      {children}
      {aberta && <FolhaLancamento key={aberta.vez} alvo={aberta.alvo} onFechar={fechar} />}
    </Contexto.Provider>
  );
}

export function useLancador(): Lancador {
  const c = useContext(Contexto);
  if (!c) throw new Error('useLancador fora do ProvedorLancador');
  return c;
}

const TIPOS: { tipo: TipoMov; nome: string }[] = [
  { tipo: 'despesa', nome: 'Despesa' },
  { tipo: 'receita', nome: 'Receita' },
  { tipo: 'transferencia', nome: 'Transferência' },
];
const QUANTAS_CATEGORIAS = 6;
const QUANTAS_DESCRICOES = 20;
const ERRO_VALOR = 'Informe um valor maior que zero.';

/** Pulos e exclusões de recorrência ficam gravados como `ignorada`: não são uso real. */
const reais = (dados: DadosFinancas) => dados.movimentacoes.filter((m) => m.situacao !== 'ignorada');

/** Centavos no formato que o campo aceita de volta: 150000 → "1500,00". */
const centavosParaCampo = (c: number) => (c / 100).toFixed(2).replace('.', ',');

/** As categorias da natureza, das mais usadas nos últimos 90 dias para as menos; empate fica na ordem padrão. */
function categoriasPorUso(dados: DadosFinancas, natureza: 'despesa' | 'receita', hoje: DiaISO): Categoria[] {
  const desde = somarDias(hoje, -90);
  const uso = new Map<string, number>();
  for (const m of reais(dados)) {
    if (m.categoriaId && m.data > desde && m.data <= hoje) uso.set(m.categoriaId, (uso.get(m.categoriaId) ?? 0) + 1);
  }
  return dados.categorias
    .filter((c) => c.natureza === natureza && !c.arquivada)
    .sort((a, b) => (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0) || a.ordem - b.ordem);
}

/** A conta da movimentação criada por último, se ainda ativa; senão a primeira conta. */
function contaPadrao(dados: DadosFinancas): string {
  const ativas = new Set(dados.contas.filter((c) => !c.arquivada).map((c) => c.id));
  const ultima = reais(dados).filter((m) => ativas.has(m.contaId)).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0];
  return ultima?.contaId ?? [...dados.contas].filter((c) => !c.arquivada).sort((a, b) => a.ordem - b.ordem)[0]?.id ?? '';
}

function descricoesRecentes(dados: DadosFinancas): string[] {
  const vistas = new Set<string>();
  for (const m of reais(dados).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))) {
    const d = m.descricao.trim();
    if (d) vistas.add(d);
    if (vistas.size === QUANTAS_DESCRICOES) break;
  }
  return [...vistas];
}

export function FolhaLancamento({ alvo, onFechar }: { alvo: AlvoLancamento; onFechar: () => void }) {
  const dados = useDadosFinancas();
  const idTitulo = useId();
  const caixa = useRef<HTMLDivElement>(null);
  const titulo = alvo.ocorrencia ? 'Confirmar com outro valor' : alvo.mov ? 'Editar lançamento' : 'Novo lançamento';

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
      } else if (e.key === 'Tab' && caixa.current) {
        // Mantém o foco dentro da folha.
        const focaveis = [...caixa.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled)')];
        const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus(); }
      }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onFechar]);

  if (!dados) return null;
  const semContas = !alvo.mov && !alvo.ocorrencia && !dados.contas.some((c) => !c.arquivada);

  return (
    <div className="folha-fundo">
      <div ref={caixa} role="dialog" aria-modal="true" aria-labelledby={idTitulo} className="folha-lancamento">
        <h2 id={idTitulo} className="titulo titulo-secao">{titulo}</h2>
        {semContas ? (
          <SemContas onFechar={onFechar} />
        ) : (
          <Formulario dados={dados} alvo={alvo} onFechar={onFechar} />
        )}
      </div>
    </div>
  );
}

function SemContas({ onFechar }: { onFechar: () => void }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus(), []);
  return (
    <div className="lancamento-sem-contas">
      <p>Cadastre uma conta para começar a lançar.</p>
      <div className="acoes">
        <Link ref={link} to="/financas/contas" className="botao botao-principal" onClick={onFechar}>Cadastrar conta</Link>
        <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
      </div>
    </div>
  );
}

function Formulario({ dados, alvo, onFechar }: { dados: DadosFinancas; alvo: AlvoLancamento; onFechar: () => void }) {
  const { db } = useApp();
  const { mov, ocorrencia } = alvo;
  const criando = !mov && !ocorrencia;
  const origem = mov ?? (ocorrencia && { ...ocorrencia.regra, data: ocorrencia.data });
  const [hoje] = useState(hojeISO);

  const [tipo, setTipo] = useState<TipoMov>(origem?.tipo ?? 'despesa');
  const [valor, setValor] = useState(origem ? centavosParaCampo(origem.valor) : '');
  const [categoriaId, setCategoriaId] = useState(origem?.categoriaId ?? '');
  const [contaId, setContaId] = useState(() => origem?.contaId ?? contaPadrao(dados));
  const [contaDestinoId, setContaDestinoId] = useState(origem?.contaDestinoId ?? '');
  const [data, setData] = useState<DiaISO>(origem?.data ?? hoje);
  const [descricao, setDescricao] = useState(origem?.descricao ?? '');
  const [repetir, setRepetir] = useState(false);
  const [todasCategorias, setTodasCategorias] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  // A frase sobre a recorrência continuar só vale se a regra ainda existe e não terminou.
  const regraViva = Boolean(mov?.recorrenciaId && dados.recorrencias.some((r) => r.id === mov.recorrenciaId && !(r.fim && r.fim < hoje)));
  const [salvando, setSalvando] = useState(false);
  const campoValor = useRef<HTMLInputElement>(null);
  // Guarda contra clique duplo: o estado `salvando` só desabilita os botões no próximo render.
  const ocupado = useRef(false);
  const ids = { valor: useId(), conta: useId(), destino: useId(), data: useId(), descricao: useId(), sugestoes: useId(), erro: useId(), aviso: useId() };

  useEffect(() => campoValor.current?.focus(), []);

  // Contas ativas, mais as já escolhidas (uma movimentação antiga pode apontar para uma conta arquivada).
  const contas = dados.contas
    .filter((c) => !c.arquivada || c.id === origem?.contaId || c.id === origem?.contaDestinoId)
    .sort((a, b) => a.ordem - b.ordem);
  const natureza = tipo === 'receita' ? 'receita' : 'despesa';
  const porUso = categoriasPorUso(dados, natureza, hoje);
  const escolhida = dados.categorias.find((c) => c.id === categoriaId);
  let visiveis = todasCategorias ? porUso : porUso.slice(0, QUANTAS_CATEGORIAS);
  if (escolhida && escolhida.natureza === natureza && !visiveis.includes(escolhida)) visiveis = [...visiveis, escolhida];
  const sugestoes = descricoesRecentes(dados);

  const antesDoSaldoInicial = [contaId, tipo === 'transferencia' ? contaDestinoId : '']
    .map((id) => dados.contas.find((c) => c.id === id))
    .some((c) => c && data && data < c.dataSaldoInicial);

  const trocarTipo = (novo: TipoMov) => {
    setTipo(novo);
    if (escolhida && escolhida.natureza !== (novo === 'receita' ? 'receita' : 'despesa')) setCategoriaId('');
  };

  const salvar = async (outro: boolean) => {
    if (ocupado.current) return;
    let centavos = 0;
    try { centavos = paraCentavos(valor); } catch { /* texto que não é valor: mesma mensagem do zero */ }
    const invalido =
      !(centavos > 0) ? ERRO_VALOR
      : !contaId ? 'Escolha uma conta.'
      : tipo === 'transferencia' && (!contaDestinoId || contaDestinoId === contaId) ? 'Escolha uma conta de destino diferente da de origem.'
      : null;
    setErro(invalido);
    if (invalido) return;
    ocupado.current = true;
    setSalvando(true);
    const campos = {
      tipo,
      valor: centavos,
      data: data || hoje,
      descricao: descricao.trim(),
      contaId,
      contaDestinoId: tipo === 'transferencia' ? contaDestinoId : undefined,
      categoriaId: tipo === 'transferencia' ? undefined : categoriaId || undefined,
    };
    try {
      if (ocorrencia) {
        await confirmarOcorrencia(db, ocorrencia, { valor: campos.valor, data: campos.data, descricao: campos.descricao, contaId, categoriaId: campos.categoriaId });
      } else if (mov) {
        await editarMovimentacao(db, mov.id, campos, hojeISO());
      } else {
        await lancar(db, { ...campos, repetirTodoMes: repetir }, hojeISO());
      }
    } catch (e) {
      setErro(e instanceof ErroFinancas ? e.message : 'Não deu para salvar. Tente de novo.');
      return;
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
    if (!outro) return onFechar();
    setValor('');
    setDescricao('');
    setCategoriaId('');
    setRepetir(false);
    campoValor.current?.focus();
  };

  const excluir = async () => {
    if (!mov || ocupado.current) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      await excluirMovimentacao(db, mov);
      onFechar();
    } catch {
      setErro('Não deu para excluir. Tente de novo.');
      setSalvando(false);
    } finally {
      ocupado.current = false;
    }
  };

  return (
    <form className="lancamento" noValidate onSubmit={(e) => { e.preventDefault(); void salvar(false); }}>
      <div className="campo">
        <label htmlFor={ids.valor}>Valor</label>
        <div className="lancamento-valor">
          <span aria-hidden="true">R$</span>
          <input
            ref={campoValor} id={ids.valor} inputMode="decimal" autoComplete="off" placeholder="0,00" value={valor}
            aria-invalid={erro === ERRO_VALOR} aria-describedby={erro ? ids.erro : undefined}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
      </div>

      <fieldset className="campo">
        <legend>Tipo</legend>
        <div className="pilulas">
          {TIPOS.map((t) => (
            <label key={t.tipo} className="pilula-opcao">
              <input type="radio" name="tipo" checked={tipo === t.tipo} disabled={!!ocorrencia} onChange={() => trocarTipo(t.tipo)} />
              {t.nome}
            </label>
          ))}
        </div>
      </fieldset>

      {tipo !== 'transferencia' && (
        <fieldset className="campo">
          <legend>Categoria</legend>
          <div className="pilulas">
            {visiveis.map((c) => (
              <label key={c.id} className="pilula-opcao">
                <input type="radio" name="categoria" checked={categoriaId === c.id} onChange={() => setCategoriaId(c.id)} />
                <span className="menu-ponto" style={{ background: c.cor }} aria-hidden="true" />
                {c.nome}
              </label>
            ))}
            {!todasCategorias && porUso.length > QUANTAS_CATEGORIAS && (
              <button type="button" className="pilula-opcao pilula-mais" onClick={() => setTodasCategorias(true)}>Mais categorias</button>
            )}
          </div>
        </fieldset>
      )}

      <div className="lancamento-linha">
        <div className="campo">
          <label htmlFor={ids.conta}>Conta</label>
          <select id={ids.conta} value={contaId} onChange={(e) => setContaId(e.target.value)}>
            <option value="">Escolha…</option>
            {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        {tipo === 'transferencia' && (
          <div className="campo">
            <label htmlFor={ids.destino}>Para a conta</label>
            <select id={ids.destino} value={contaDestinoId} disabled={!!ocorrencia} onChange={(e) => setContaDestinoId(e.target.value)}>
              <option value="">Escolha…</option>
              {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
        )}
        <div className="campo">
          <label htmlFor={ids.data}>Data</label>
          <input id={ids.data} type="date" value={data} aria-describedby={antesDoSaldoInicial ? ids.aviso : undefined} onChange={(e) => setData(e.target.value)} />
          {antesDoSaldoInicial && <p id={ids.aviso} className="nota">Antes do saldo inicial da conta: não altera o saldo.</p>}
        </div>
      </div>

      <div className="campo">
        <label htmlFor={ids.descricao}>Descrição</label>
        <input id={ids.descricao} type="text" list={ids.sugestoes} autoComplete="off" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        <datalist id={ids.sugestoes}>
          {sugestoes.map((d) => <option key={d} value={d} />)}
        </datalist>
      </div>

      {criando && (
        <label className="pilula-opcao lancamento-repetir">
          <input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} />
          Repetir todo mês
        </label>
      )}

      {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}

      {confirmandoExclusao ? (
        <div className="confirmacao">
          <p>
            {regraViva
              ? 'Excluir este lançamento? Ele sai das contas, e a recorrência continua nos outros meses.'
              : 'Excluir este lançamento? Não dá para desfazer.'}
          </p>
          <div className="acoes">
            <Botao variante="perigo" autoFocus disabled={salvando} onClick={() => void excluir()}>Sim, excluir</Botao>
            <Botao variante="secundario" onClick={() => setConfirmandoExclusao(false)}>Cancelar</Botao>
          </div>
        </div>
      ) : (
        <div className="acoes lancamento-acoes">
          <Botao type="submit" disabled={salvando}>Salvar</Botao>
          {criando && <Botao variante="secundario" disabled={salvando} onClick={() => void salvar(true)}>Salvar e lançar outro</Botao>}
          {mov && <Botao variante="perigo" onClick={() => setConfirmandoExclusao(true)}>Excluir</Botao>}
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      )}
    </form>
  );
}
