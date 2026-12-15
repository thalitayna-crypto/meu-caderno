import { useMemo, useState } from 'react';
import { useApp } from '../../../estado';
import { type DiaISO, formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { formatarReais } from '../../../nucleo/dinheiro';
import { EstadoVazio } from '../../../visual/componentes/EstadoVazio';
import { efetivar } from '../nucleo/acoes';
import type { DadosFinancas } from '../nucleo/dados';
import { type FiltroHistorico, type Linha, historico, periodoPreDefinido } from '../nucleo/historico';
import type { TipoMov } from '../nucleo/modelo';
import { BotoesOcorrencia } from './ListaAConfirmar';
import { useLancador } from './Lancador';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

type Periodo = 'este-mes' | 'mes-passado' | 'ultimos-3-meses' | 'personalizado';
const PERIODOS: { valor: Periodo; nome: string }[] = [
  { valor: 'este-mes', nome: 'Este mês' },
  { valor: 'mes-passado', nome: 'Mês passado' },
  { valor: 'ultimos-3-meses', nome: 'Últimos 3 meses' },
  { valor: 'personalizado', nome: 'Personalizado' },
];
const TIPOS: { valor: TipoMov | ''; nome: string }[] = [
  { valor: '', nome: 'Todos' },
  { valor: 'receita', nome: 'Receita' },
  { valor: 'despesa', nome: 'Despesa' },
  { valor: 'transferencia', nome: 'Transferência' },
];
const SITUACOES: { valor: 'efetivada' | 'prevista' | ''; nome: string }[] = [
  { valor: '', nome: 'Todas' },
  { valor: 'efetivada', nome: 'Efetivada' },
  { valor: 'prevista', nome: 'Prevista' },
];
const NATUREZAS: { valor: 'fixa' | 'variavel' | ''; nome: string }[] = [
  { valor: '', nome: 'Todas' },
  { valor: 'fixa', nome: 'Fixa' },
  { valor: 'variavel', nome: 'Variável' },
];

function Pilulas<T extends string>({ legenda, nome, opcoes, valor, onMudar }: {
  legenda: string;
  nome: string;
  opcoes: { valor: T; nome: string }[];
  valor: T;
  onMudar: (v: T) => void;
}) {
  return (
    <fieldset className="campo">
      <legend>{legenda}</legend>
      <div className="pilulas">
        {opcoes.map((o) => (
          <label key={o.valor} className="pilula-opcao">
            <input type="radio" name={nome} checked={valor === o.valor} onChange={() => onMudar(o.valor)} />
            {o.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** "+R$ 10,00" para receita, "−R$ 10,00" para despesa e "R$ 10,00" para transferência. */
function valorComSinal(tipo: TipoMov, valor: number): string {
  const texto = formatarReais(valor);
  return tipo === 'receita' ? `+${texto}` : tipo === 'despesa' ? `−${texto}` : texto;
}

function totalComSinal(total: number): string {
  return total > 0 ? `+${formatarReais(total)}` : total < 0 ? `−${formatarReais(-total)}` : formatarReais(0);
}

function LinhaDoHistorico({ linha, dados }: { linha: Linha; dados: DadosFinancas }) {
  const { db } = useApp();
  const { abrir } = useLancador();
  const [ocupado, setOcupado] = useState(false);
  const item = linha.tipo === 'mov' ? linha.mov : linha.oc.regra;
  const conta = (id?: string) => dados.contas.find((c) => c.id === id)?.nome ?? 'Conta removida';
  const categoria = dados.categorias.find((c) => c.id === item.categoriaId)?.nome ?? 'Sem categoria';
  const contas = item.tipo === 'transferencia' ? `${conta(item.contaId)} → ${conta(item.contaDestinoId)}` : conta(item.contaId);
  const detalhe = item.tipo === 'transferencia' ? contas : `${categoria} · ${contas}`;
  const valor = <span className={`linha-valor linha-valor-${item.tipo}`}>{valorComSinal(item.tipo, item.valor)}</span>;
  const nome = <span className="linha-descricao">{item.descricao || categoria}</span>;
  const marca = linha.tipo === 'ocorrencia'
    ? <span className="etiqueta linha-marca">A confirmar</span>
    : linha.mov.situacao === 'prevista' ? <span className="etiqueta linha-marca">Prevista</span> : null;

  if (linha.tipo === 'ocorrencia') {
    return (
      <li className="linha">
        <div className="linha-corpo">
          <div className="linha-texto">{nome}<span className="linha-detalhe">{detalhe}</span>{marca}</div>
          {valor}
        </div>
        <BotoesOcorrencia oc={linha.oc} />
      </li>
    );
  }
  const mov = linha.mov;
  return (
    <li className="linha">
      <button type="button" className="linha-corpo linha-toque" onClick={() => abrir({ mov })}>
        <span className="linha-texto">{nome}<span className="linha-detalhe">{detalhe}</span>{marca}</span>
        {valor}
      </button>
      {mov.situacao === 'prevista' && (
        <div className="acoes linha-acoes">
          <button
            type="button"
            className="botao botao-secundario"
            disabled={ocupado}
            onClick={() => {
              setOcupado(true);
              efetivar(db, mov).catch((e) => { console.error(e); setOcupado(false); });
            }}
          >Efetivar</button>
        </div>
      )}
    </li>
  );
}

/** Histórico de movimentações: filtros em pílulas, busca e lista agrupada por dia. */
export function Movimentacoes() {
  const dados = useDadosFinancas();
  const [hoje] = useState(hojeISO);
  const [periodo, setPeriodo] = useState<Periodo>('este-mes');
  const [de, setDe] = useState<DiaISO>(() => periodoPreDefinido('este-mes', hoje).de);
  const [ate, setAte] = useState<DiaISO>(() => periodoPreDefinido('este-mes', hoje).ate);
  const [tipo, setTipo] = useState<TipoMov | ''>('');
  const [situacao, setSituacao] = useState<'efetivada' | 'prevista' | ''>('');
  const [natureza, setNatureza] = useState<'fixa' | 'variavel' | ''>('');
  const [categoriaId, setCategoriaId] = useState('');
  const [contaId, setContaId] = useState('');
  const [texto, setTexto] = useState('');

  const intervalo = periodo === 'personalizado' ? { de, ate } : periodoPreDefinido(periodo, hoje);
  const dias = useMemo(() => {
    if (!dados) return [];
    const filtro: FiltroHistorico = {
      ...intervalo,
      tipo: tipo || undefined,
      situacao: situacao || undefined,
      fixa: natureza === '' ? undefined : natureza === 'fixa',
      categoriaId: categoriaId || undefined,
      contaId: contaId || undefined,
      texto: texto.trim() || undefined,
    };
    return historico(dados, filtro);
    // `intervalo` é recalculado a cada render a partir de `periodo`, `de` e `ate`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, periodo, de, ate, hoje, tipo, situacao, natureza, categoriaId, contaId, texto]);

  if (!dados) return null;
  const ativos = [tipo, situacao, natureza, categoriaId, contaId].filter(Boolean).length;
  const categorias = dados.categorias.filter((c) => !c.paiId).sort((a, b) => a.ordem - b.ordem);
  return (
    <section className="movimentacoes" aria-label="Movimentações">
      <h2 className="visualmente-oculto">Movimentações</h2>
      <div className="filtros">
        <Pilulas legenda="Período" nome="periodo" opcoes={PERIODOS} valor={periodo} onMudar={setPeriodo} />
        {periodo === 'personalizado' && (
          <div className="filtros-datas">
            <div className="campo"><label htmlFor="mov-de">De</label><input id="mov-de" type="date" value={de} max={ate} onChange={(e) => e.target.value && setDe(e.target.value)} /></div>
            <div className="campo"><label htmlFor="mov-ate">Até</label><input id="mov-ate" type="date" value={ate} min={de} onChange={(e) => e.target.value && setAte(e.target.value)} /></div>
          </div>
        )}
        <div className="campo filtros-busca">
          <label htmlFor="mov-busca">Buscar</label>
          <input id="mov-busca" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Descrição ou observação" />
        </div>
        <details className="filtros-mais">
          <summary>{ativos ? `Mais filtros · ${ativos} ${ativos === 1 ? 'ativo' : 'ativos'}` : 'Mais filtros'}</summary>
          <div className="filtros-mais-corpo">
            <Pilulas legenda="Tipo" nome="tipo" opcoes={TIPOS} valor={tipo} onMudar={setTipo} />
            <Pilulas legenda="Situação" nome="situacao" opcoes={SITUACOES} valor={situacao} onMudar={setSituacao} />
            <Pilulas legenda="Natureza" nome="natureza" opcoes={NATUREZAS} valor={natureza} onMudar={setNatureza} />
            <div className="filtros-linha">
              <div className="campo">
                <label htmlFor="mov-categoria">Categoria</label>
                <select id="mov-categoria" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                  <option value="">Todas as categorias</option>
                  {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="mov-conta">Conta</label>
                <select id="mov-conta" value={contaId} onChange={(e) => setContaId(e.target.value)}>
                  <option value="">Todas as contas</option>
                  {dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
            </div>
          </div>
        </details>
      </div>

      {dias.length === 0 ? (
        <EstadoVazio titulo="Nada por aqui" texto="Nenhuma movimentação com esses filtros. Mude o período ou limpe a busca." />
      ) : (
        dias.map((d) => (
          <section key={d.dia} className="grupo-dia" aria-labelledby={`dia-${d.dia}`}>
            <header className="dia-cabecalho">
              <h3 id={`dia-${d.dia}`} className="dia-titulo">{formatarDiaLongo(d.dia)}</h3>
              <span className="dia-total">Total do dia: {totalComSinal(d.total)}</span>
            </header>
            <ul className="linhas">
              {d.linhas.map((l) => (
                <LinhaDoHistorico key={l.tipo === 'mov' ? l.mov.id : l.oc.id} linha={l} dados={dados} />
              ))}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}
