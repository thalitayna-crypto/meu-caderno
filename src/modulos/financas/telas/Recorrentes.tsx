import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useApp } from '../../../estado';
import { type DiaISO, formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { formatarReais, paraCentavos } from '../../../nucleo/dinheiro';
import { Botao } from '../../../visual/componentes/Botao';
import { EstadoVazio } from '../../../visual/componentes/EstadoVazio';
import {
  ErroFinancas, editarRecorrencia, encerrarRecorrencia, excluirRecorrencia, pausarRecorrencia, reativarRecorrencia,
} from '../nucleo/acoes';
import type { DadosFinancas } from '../nucleo/dados';
import { type Frequencia, type Recorrencia, type TipoMov, idDaOcorrencia } from '../nucleo/modelo';
import { datasDaRegra, proximaOcorrencia } from '../nucleo/recorrencia';
import { repositoriosFinancas } from '../nucleo/repositorios';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

const TIPOS: { tipo: TipoMov; nome: string }[] = [
  { tipo: 'despesa', nome: 'Despesa' },
  { tipo: 'receita', nome: 'Receita' },
  { tipo: 'transferencia', nome: 'Transferência' },
];
const FREQUENCIAS: { valor: Frequencia; nome: string }[] = [
  { valor: 'mensal', nome: 'Mensal' },
  { valor: 'semanal', nome: 'Semanal' },
  { valor: 'anual', nome: 'Anual' },
];
const nomeDaFrequencia = (f: Frequencia) => FREQUENCIAS.find((x) => x.valor === f)?.nome ?? f;
const ERRO_VALOR = 'Informe um valor maior que zero.';
const ERRO_GENERICO = 'Não deu para salvar. Tente de novo.';

/** Centavos no formato que o campo aceita de volta: 150000 → "1500,00". */
const centavosParaCampo = (c: number) => (c / 100).toFixed(2).replace('.', ',');

const mensagemDe = (e: unknown, padrao: string) => {
  if (e instanceof ErroFinancas) return e.message;
  console.error(e);
  return padrao;
};

function FormularioRecorrente({ regra, dados, hoje, onFechar }: { regra?: Recorrencia; dados: DadosFinancas; hoje: DiaISO; onFechar: () => void }) {
  const { db } = useApp();
  const ids = { valor: useId(), conta: useId(), destino: useId(), categoria: useId(), descricao: useId(), frequencia: useId(), inicio: useId(), erro: useId() };
  const valorRef = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState<TipoMov>(regra?.tipo ?? 'despesa');
  const [valor, setValor] = useState(regra ? centavosParaCampo(regra.valor) : '');
  const [descricao, setDescricao] = useState(regra?.descricao ?? '');
  const [contaId, setContaId] = useState(() => regra?.contaId ?? [...dados.contas].filter((c) => !c.arquivada).sort((a, b) => a.ordem - b.ordem)[0]?.id ?? '');
  const [contaDestinoId, setContaDestinoId] = useState(regra?.contaDestinoId ?? '');
  const [categoriaId, setCategoriaId] = useState(regra?.categoriaId ?? '');
  const [frequencia, setFrequencia] = useState<Frequencia>(regra?.frequencia ?? 'mensal');
  const [inicio, setInicio] = useState<DiaISO>(regra?.inicio ?? hoje);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const trabalhando = useRef(false);

  useEffect(() => valorRef.current?.focus(), []);

  const contas = dados.contas
    .filter((c) => !c.arquivada || c.id === regra?.contaId || c.id === regra?.contaDestinoId)
    .sort((a, b) => a.ordem - b.ordem);
  const natureza = tipo === 'receita' ? 'receita' : 'despesa';
  const categorias = dados.categorias
    .filter((c) => c.natureza === natureza && (!c.arquivada || c.id === regra?.categoriaId))
    .sort((a, b) => a.ordem - b.ordem);

  const trocarTipo = (novo: TipoMov) => {
    setTipo(novo);
    const atual = dados.categorias.find((c) => c.id === categoriaId);
    if (atual && atual.natureza !== (novo === 'receita' ? 'receita' : 'despesa')) setCategoriaId('');
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (trabalhando.current) return;
    let centavos = 0;
    try { centavos = paraCentavos(valor); } catch { /* texto que não é valor: mesma mensagem do zero */ }
    const invalido =
      !(centavos > 0) ? ERRO_VALOR
      : !contaId ? 'Escolha uma conta.'
      : tipo === 'transferencia' && (!contaDestinoId || contaDestinoId === contaId) ? 'Escolha uma conta de destino diferente da de origem.'
      : null;
    setErro(invalido);
    if (invalido) return;
    trabalhando.current = true;
    setOcupado(true);
    const primeiro = inicio || hoje;
    const campos = {
      tipo,
      valor: centavos,
      descricao: descricao.trim(),
      contaId,
      contaDestinoId: tipo === 'transferencia' ? contaDestinoId : undefined,
      categoriaId: tipo === 'transferencia' ? undefined : categoriaId || undefined,
      frequencia,
      inicio: primeiro,
    };
    try {
      if (regra) await editarRecorrencia(db, regra, campos, dados.resolvidas, hoje);
      else {
        const novos = Object.fromEntries(Object.entries({ ...campos, geraDesde: primeiro > hoje ? primeiro : hoje }).filter(([, v]) => v !== undefined));
        await repositoriosFinancas(db).recorrencias.criar(novos as never);
      }
    } catch (err) {
      setErro(mensagemDe(err, ERRO_GENERICO));
      trabalhando.current = false;
      setOcupado(false);
      return;
    }
    onFechar();
  };

  return (
    <form className="lancamento recorrente-formulario" aria-label={regra ? `Editar ${regra.descricao || 'recorrente'}` : 'Nova recorrente'} noValidate onSubmit={(e) => void salvar(e)}>
      <div className="campo">
        <label htmlFor={ids.valor}>Valor</label>
        <div className="lancamento-valor">
          <span aria-hidden="true">R$</span>
          <input
            ref={valorRef} id={ids.valor} inputMode="decimal" autoComplete="off" placeholder="0,00" value={valor}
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
              <input type="radio" name={`${ids.valor}-tipo`} checked={tipo === t.tipo} onChange={() => trocarTipo(t.tipo)} />
              {t.nome}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="lancamento-linha">
        <div className="campo">
          <label htmlFor={ids.conta}>Conta</label>
          <select id={ids.conta} value={contaId} onChange={(e) => setContaId(e.target.value)}>
            <option value="">Escolha…</option>
            {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        {tipo === 'transferencia' ? (
          <div className="campo">
            <label htmlFor={ids.destino}>Para a conta</label>
            <select id={ids.destino} value={contaDestinoId} onChange={(e) => setContaDestinoId(e.target.value)}>
              <option value="">Escolha…</option>
              {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
        ) : (
          <div className="campo">
            <label htmlFor={ids.categoria}>Categoria</label>
            <select id={ids.categoria} value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="">Sem categoria</option>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.paiId ? `— ${c.nome}` : c.nome}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="campo">
        <label htmlFor={ids.descricao}>Descrição</label>
        <input id={ids.descricao} type="text" autoComplete="off" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      </div>

      <div className="lancamento-linha">
        <div className="campo">
          <label htmlFor={ids.frequencia}>Frequência</label>
          <select id={ids.frequencia} value={frequencia} onChange={(e) => setFrequencia(e.target.value as Frequencia)}>
            {FREQUENCIAS.map((f) => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={ids.inicio}>Primeiro dia</label>
          <input id={ids.inicio} type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </div>
      </div>

      {regra && <p className="nota">Vale para as próximas ocorrências.</p>}
      {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}
      <div className="acoes lancamento-acoes">
        <Botao type="submit" disabled={ocupado}>Salvar</Botao>
        <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
      </div>
    </form>
  );
}

function descricaoDe(regra: Recorrencia) {
  return regra.descricao || 'Sem descrição';
}

function CartaoRecorrente({ regra, dados, hoje, onEditar }: { regra: Recorrencia; dados: DadosFinancas; hoje: DiaISO; onEditar: () => void }) {
  const { db } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const nome = descricaoDe(regra);
  const conta = dados.contas.find((c) => c.id === regra.contaId)?.nome;
  const proxima = proximaOcorrencia(regra, dados.resolvidas, hoje);
  const encerrada = Boolean(regra.fim && regra.fim < hoje);
  const estado = encerrada ? 'Encerrada' : regra.pausadaDesde ? 'Pausada' : !proxima ? 'Encerrada' : `Próxima: ${formatarDiaCurto(proxima)}`;

  const executar = async (acao: () => Promise<void>, aoTerminar?: () => void) => {
    if (ocupado) return;
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      aoTerminar?.();
    } catch (e) {
      setErro(mensagemDe(e, 'Não deu para concluir. Tente de novo.'));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <li className="conta-cartao recorrente-cartao">
      <div className="conta-texto">
        <span className="linha-descricao">{nome}</span>
        <span className="etiqueta linha-marca">{estado}</span>
        <span className="linha-detalhe">{nomeDaFrequencia(regra.frequencia)}{conta ? ` · ${conta}` : ''}</span>
      </div>
      <span className="linha-valor">{formatarReais(regra.valor)}</span>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {confirmando ? (
        <div className="confirmacao linha-acoes">
          <p>Excluir esta recorrente? As movimentações já confirmadas continuam. Não dá para desfazer.</p>
          <div className="acoes">
            <Botao variante="perigo" autoFocus disabled={ocupado} onClick={() => void executar(() => excluirRecorrencia(db, regra), () => setConfirmando(false))}>Sim, excluir</Botao>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
          </div>
        </div>
      ) : (
        <div className="acoes linha-acoes">
          <Botao variante="secundario" aria-label={`Editar ${nome}`} disabled={ocupado} onClick={onEditar}>Editar</Botao>
          {regra.pausadaDesde ? (
            <Botao variante="secundario" aria-label={`Reativar ${nome}`} disabled={ocupado} onClick={() => void executar(() => reativarRecorrencia(db, regra, hoje))}>Reativar</Botao>
          ) : !encerrada && (
            <Botao variante="secundario" aria-label={`Pausar ${nome}`} disabled={ocupado} onClick={() => void executar(() => pausarRecorrencia(db, regra, hoje))}>Pausar</Botao>
          )}
          {!encerrada && (
            <Botao variante="secundario" aria-label={`Encerrar ${nome}`} disabled={ocupado} onClick={() => void executar(() => encerrarRecorrencia(db, regra, hoje))}>Encerrar</Botao>
          )}
          <Botao variante="perigo" aria-label={`Excluir ${nome}`} disabled={ocupado} onClick={() => setConfirmando(true)}>Excluir</Botao>
        </div>
      )}
    </li>
  );
}

/** A regra ainda tem algo a fazer: pausada, com próxima data ou com ocorrência atrasada por resolver. */
function emAndamento(regra: Recorrencia, dados: DadosFinancas, hoje: DiaISO): boolean {
  if (regra.pausadaDesde) return true;
  if (proximaOcorrencia(regra, dados.resolvidas, hoje)) return true;
  return datasDaRegra(regra, regra.geraDesde, hoje).some((d) => !dados.resolvidas.has(idDaOcorrencia(regra.id, d)));
}

/** Aba Recorrentes: regras vivas, formulário para criar e editar, encerradas recolhidas. */
export function Recorrentes() {
  const dados = useDadosFinancas();
  const [hoje] = useState(hojeISO);
  // `null` fecha o formulário; `'nova'` cria; um id edita.
  const [aberto, setAberto] = useState<string | null>(null);
  if (!dados) return null;

  const ordenadas = [...dados.recorrencias].sort((a, b) => a.descricao.localeCompare(b.descricao) || a.criadoEm.localeCompare(b.criadoEm));
  const vivas = ordenadas.filter((r) => !(r.fim && r.fim < hoje) && emAndamento(r, dados, hoje));
  const encerradas = ordenadas.filter((r) => !vivas.includes(r));
  const editando = aberto && aberto !== 'nova' ? dados.recorrencias.find((r) => r.id === aberto) : undefined;
  const fechar = () => setAberto(null);
  const formulario = aberto && (aberto === 'nova' || editando) && (
    <FormularioRecorrente key={aberto} regra={editando} dados={dados} hoje={hoje} onFechar={fechar} />
  );
  const cartao = (r: Recorrencia) => (
    aberto === r.id && formulario
      ? <li key={r.id} className="conta-cartao conta-cartao-aberto">{formulario}</li>
      : <CartaoRecorrente key={r.id} regra={r} dados={dados} hoje={hoje} onEditar={() => setAberto(r.id)} />
  );
  const semContas = !dados.contas.some((c) => !c.arquivada);

  return (
    <section className="contas recorrentes" aria-label="Recorrentes">
      <h2 className="titulo titulo-secao">Recorrentes</h2>
      {semContas && dados.recorrencias.length === 0 ? (
        <EstadoVazio titulo="Cadastre uma conta primeiro" texto="As recorrentes precisam de uma conta para lançar." />
      ) : dados.recorrencias.length === 0 && !formulario ? (
        <EstadoVazio
          titulo="Nenhuma recorrente ainda"
          texto="Aluguel, assinaturas, salário: cadastre o que se repete e confirme a cada vez."
          acao={<Botao onClick={() => setAberto('nova')}>Nova recorrente</Botao>}
        />
      ) : (
        <>
          {aberto === 'nova' ? formulario : (
            <div className="acoes"><Botao variante="secundario" onClick={() => setAberto('nova')}>Nova recorrente</Botao></div>
          )}
          <ul className="contas-lista">{vivas.map(cartao)}</ul>
          {encerradas.length > 0 && (
            <details className="contas-arquivadas">
              <summary>Encerradas</summary>
              <ul className="contas-lista">{encerradas.map(cartao)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
