import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useApp } from '../../../estado';
import { type DiaISO, hojeISO } from '../../../nucleo/datas';
import { formatarReais, paraCentavos } from '../../../nucleo/dinheiro';
import { Botao } from '../../../visual/componentes/Botao';
import { EstadoVazio } from '../../../visual/componentes/EstadoVazio';
import { ErroFinancas, contaEmUso, excluirConta } from '../nucleo/acoes';
import type { DadosFinancas } from '../nucleo/dados';
import { type Conta, type TipoConta, noDisponivelPadrao } from '../nucleo/modelo';
import { repositoriosFinancas } from '../nucleo/repositorios';
import { saldos } from '../nucleo/calculos';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

const TIPOS: { valor: TipoConta; nome: string }[] = [
  { valor: 'corrente', nome: 'Conta corrente' },
  { valor: 'poupanca', nome: 'Poupança' },
  { valor: 'carteira', nome: 'Carteira' },
  { valor: 'investimento', nome: 'Investimento' },
  { valor: 'outra', nome: 'Outra' },
];
const nomeDoTipo = (t: TipoConta) => TIPOS.find((x) => x.valor === t)?.nome ?? t;

/** Centavos como texto editável ("1.000,00", "-50,00"), no formato que `paraCentavos` aceita. */
function textoDoValor(centavos: number): string {
  const sinal = centavos < 0 ? '-' : '';
  return sinal + formatarReais(Math.abs(centavos)).replace(/[^\d.,]/g, '');
}

function FormularioConta({ conta, dados, hoje, onFechar }: { conta?: Conta; dados: DadosFinancas; hoje: DiaISO; onFechar: () => void }) {
  const { db } = useApp();
  const nomeRef = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(conta?.nome ?? '');
  const [tipo, setTipo] = useState<TipoConta>(conta?.tipo ?? 'corrente');
  const [saldo, setSaldo] = useState(conta ? textoDoValor(conta.saldoInicial) : '');
  const [data, setData] = useState<DiaISO>(conta?.dataSaldoInicial ?? hoje);
  const [noDisponivel, setNoDisponivel] = useState(conta?.noDisponivel ?? true);
  const [mexeu, setMexeu] = useState(Boolean(conta));
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const emUso = conta ? contaEmUso(dados, conta.id) : false;

  useEffect(() => nomeRef.current?.focus(), []);

  const mudarTipo = (t: TipoConta) => {
    setTipo(t);
    if (!mexeu) setNoDisponivel(noDisponivelPadrao(t));
  };

  const executar = async (acao: () => Promise<void>) => {
    setOcupado(true);
    try {
      await acao();
      onFechar();
    } catch (e) {
      setErro(e instanceof ErroFinancas ? e.message : 'Não foi possível salvar. Tente de novo.');
      if (!(e instanceof ErroFinancas)) console.error(e);
      setOcupado(false);
    }
  };

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro('Dê um nome à conta.'); return; }
    let saldoInicial = 0;
    if (saldo.trim()) {
      try { saldoInicial = paraCentavos(saldo); } catch { setErro('Informe um valor válido.'); return; }
    }
    setErro(null);
    const campos = { nome: nome.trim(), tipo, saldoInicial, dataSaldoInicial: data || hoje, noDisponivel };
    void executar(async () => {
      const repo = repositoriosFinancas(db).contas;
      if (conta) await repo.atualizar(conta.id, campos);
      else {
        const ordem = Math.max(-1, ...(await repo.listar()).map((c) => c.ordem)) + 1;
        await repo.criar({ ...campos, arquivada: false, ordem });
      }
    });
  };

  const arquivar = () => executar(async () => { await repositoriosFinancas(db).contas.atualizar(conta!.id, { arquivada: true }); });

  return (
    <form className="lancamento conta-formulario" aria-label={conta ? `Editar ${conta.nome}` : 'Nova conta'} onSubmit={salvar} noValidate>
      <div className="campo">
        <label htmlFor="conta-nome">Nome</label>
        <input id="conta-nome" ref={nomeRef} type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="lancamento-linha">
        <div className="campo">
          <label htmlFor="conta-tipo">Tipo</label>
          <select id="conta-tipo" value={tipo} onChange={(e) => mudarTipo(e.target.value as TipoConta)}>
            {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.nome}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="conta-saldo">Saldo inicial</label>
          <input id="conta-saldo" type="text" inputMode="decimal" placeholder="0,00" value={saldo} onChange={(e) => setSaldo(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="conta-data">Data do saldo inicial</label>
          <input id="conta-data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
      </div>
      <label className="pilula-opcao conta-disponivel">
        <input type="checkbox" checked={noDisponivel} onChange={(e) => { setNoDisponivel(e.target.checked); setMexeu(true); }} />
        Conta no disponível
      </label>
      {emUso && <p className="aviso">Conta com movimentações: arquive em vez de excluir.</p>}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      {confirmando ? (
        <div className="confirmacao">
          <p>Excluir esta conta? Não dá para desfazer.</p>
          <div className="acoes">
            <Botao variante="perigo" autoFocus disabled={ocupado} onClick={() => void executar(() => excluirConta(db, conta!.id, dados))}>Sim, excluir</Botao>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
          </div>
        </div>
      ) : (
        <div className="acoes lancamento-acoes">
          <Botao type="submit" disabled={ocupado}>Salvar</Botao>
          {conta && <Botao variante="secundario" disabled={ocupado} onClick={() => void arquivar()}>Arquivar</Botao>}
          {conta && !emUso && <Botao variante="perigo" disabled={ocupado} onClick={() => setConfirmando(true)}>Excluir</Botao>}
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      )}
    </form>
  );
}

function CartaoConta({ conta, saldo, onEditar }: { conta: Conta; saldo: number; onEditar: () => void }) {
  const { db } = useApp();
  const [ocupado, setOcupado] = useState(false);
  return (
    <li className="conta-cartao">
      <div className="conta-texto">
        <span className="linha-descricao">{conta.nome}</span>
        <span className="linha-detalhe">{nomeDoTipo(conta.tipo)}</span>
        {!conta.noDisponivel && <span className="etiqueta linha-marca">Fora do disponível</span>}
      </div>
      <span className="linha-valor">{formatarReais(saldo)}</span>
      <div className="acoes linha-acoes">
        {conta.arquivada ? (
          <Botao
            variante="secundario"
            disabled={ocupado}
            aria-label={`Desarquivar ${conta.nome}`}
            onClick={() => {
              setOcupado(true);
              repositoriosFinancas(db).contas.atualizar(conta.id, { arquivada: false }).catch((e) => { console.error(e); setOcupado(false); });
            }}
          >Desarquivar</Botao>
        ) : (
          <Botao variante="secundario" aria-label={`Editar ${conta.nome}`} onClick={onEditar}>Editar</Botao>
        )}
      </div>
    </li>
  );
}

/** Aba Contas: cartões com saldo, formulário para criar e editar, arquivadas recolhidas. */
export function Contas() {
  const dados = useDadosFinancas();
  const [hoje] = useState(hojeISO);
  // `null` fecha o formulário; `'nova'` cria; um id edita.
  const [aberto, setAberto] = useState<string | null>(null);
  if (!dados) return null;

  const porOrdem = [...dados.contas].sort((a, b) => a.ordem - b.ordem);
  const ativas = porOrdem.filter((c) => !c.arquivada);
  const arquivadas = porOrdem.filter((c) => c.arquivada);
  const { porConta } = saldos(dados, hoje);
  const editando = aberto && aberto !== 'nova' ? dados.contas.find((c) => c.id === aberto) : undefined;
  const fechar = () => setAberto(null);

  const formulario = aberto && (aberto === 'nova' || editando) && (
    <FormularioConta key={aberto} conta={editando} dados={dados} hoje={hoje} onFechar={fechar} />
  );

  return (
    <section className="contas" aria-label="Contas">
      <h2 className="titulo titulo-secao">Contas</h2>
      {dados.contas.length === 0 && !formulario ? (
        <EstadoVazio
          titulo="Nenhuma conta ainda"
          texto="Cadastre a primeira conta para começar a lançar e acompanhar o saldo."
          acao={<Botao onClick={() => setAberto('nova')}>Cadastrar conta</Botao>}
        />
      ) : (
        <>
          {aberto === 'nova' ? formulario : (
            <div className="acoes"><Botao variante="secundario" onClick={() => setAberto('nova')}>Nova conta</Botao></div>
          )}
          <ul className="contas-lista">
            {ativas.map((c) => (
              aberto === c.id && formulario
                ? <li key={c.id} className="conta-cartao conta-cartao-aberto">{formulario}</li>
                : <CartaoConta key={c.id} conta={c} saldo={porConta[c.id] ?? 0} onEditar={() => setAberto(c.id)} />
            ))}
          </ul>
          {arquivadas.length > 0 && (
            <details className="contas-arquivadas">
              <summary>Arquivadas</summary>
              <ul className="contas-lista">
                {arquivadas.map((c) => <CartaoConta key={c.id} conta={c} saldo={porConta[c.id] ?? 0} onEditar={() => setAberto(c.id)} />)}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
