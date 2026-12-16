import { type FormEvent, useId, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarReais, paraCentavos } from '../../../nucleo/dinheiro';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import type { Conta } from '../../financas/nucleo/modelo';
import { lancarCusto } from '../financeiro';
import type { Custo, Producao, SituacaoPagamento } from '../modelo';
import { repositorioAcademico } from '../repositorios';

const SUGESTOES = ['Inscrição', 'Publicação', 'Passagem', 'Hospedagem', 'Alimentação', 'Impressão do pôster'];
const NOME_SITUACAO: Record<SituacaoPagamento, string> = { pendente: 'A pagar', pago: 'Pago', isento: 'Isento' };

function EscolhaConta({ contas, valor, onMudar, rotulo }: { contas: Conta[]; valor: string; onMudar: (v: string) => void; rotulo: string }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => onMudar(e.target.value)}>
        {contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
      </select>
    </div>
  );
}

/** Novo custo ou edição de um custo da produção. Ao criar, já pode lançar nas Finanças. */
export function FolhaCusto({ producao, custo, contas, onFechar }: { producao: Producao; custo?: Custo; contas: Conta[]; onFechar: () => void }) {
  const { db } = useApp();
  const base = useId();
  const [hoje] = useState(hojeISO);
  const [descricao, setDescricao] = useState(custo?.descricao ?? 'Inscrição');
  const [valor, setValor] = useState(custo ? formatarReais(custo.valor).replace('R$', '').trim() : '');
  const [vencimento, setVencimento] = useState(custo?.vencimento ?? '');
  const [situacao, setSituacao] = useState<SituacaoPagamento>(custo?.situacao ?? 'pendente');
  const [lancar, setLancar] = useState(!custo && contas.length > 0);
  const [contaId, setContaId] = useState(contas[0]?.id ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    let centavos = 0;
    try { centavos = paraCentavos(valor); if (centavos <= 0) throw new Error(); } catch { setErro('Valor inválido. Use, por exemplo, 120,00.'); return; }
    if (!descricao.trim()) { setErro('Diga do que é o custo.'); return; }
    const novo: Custo = { ...(custo ?? { id: crypto.randomUUID() }), descricao: descricao.trim(), valor: centavos, vencimento: vencimento || undefined, situacao };
    const custos = custo ? producao.custos.map((c) => (c.id === custo.id ? novo : c)) : [...producao.custos, novo];
    const atualizada = (await repositorioAcademico(db).atualizar(producao.id, { custos })) as Producao;
    if (!custo && lancar && contaId && situacao !== 'isento') await lancarCusto(db, atualizada, novo.id, contaId, hoje);
    onFechar();
  };
  const excluir = async () => {
    await repositorioAcademico(db).atualizar(producao.id, { custos: producao.custos.filter((c) => c.id !== custo!.id) });
    onFechar();
  };

  return (
    <Folha titulo={custo ? 'Editar valor' : 'Novo valor'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${base}-d`}>Do que é</label>
          <input id={`${base}-d`} type="text" list={`${base}-sug`} maxLength={80} autoComplete="off" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <datalist id={`${base}-sug`}>{SUGESTOES.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${base}-v`}>Valor</label>
            <input id={`${base}-v`} type="text" inputMode="decimal" placeholder="R$ 0,00" value={valor} onChange={(e) => setValor(e.target.value)} aria-invalid={erro?.startsWith('Valor') || undefined} />
          </div>
          <div className="campo">
            <label htmlFor={`${base}-p`}>Pagar até (opcional)</label>
            <input id={`${base}-p`} type="date" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
          </div>
        </div>
        <fieldset className="campo">
          <legend>Situação</legend>
          <div className="aca-opcoes">
            {(Object.keys(NOME_SITUACAO) as SituacaoPagamento[]).map((s) => (
              <label key={s} className="pilula-opcao"><input type="radio" name={`${base}-s`} checked={situacao === s} onChange={() => setSituacao(s)} />{NOME_SITUACAO[s]}</label>
            ))}
          </div>
        </fieldset>
        {custo?.movimentacaoId && <p className="nota">Este valor tem um lançamento nas Finanças. Mudanças de valor ou data precisam ser feitas lá também.</p>}
        {!custo && situacao !== 'isento' && (contas.length ? (
          <>
            <label className="pilula-opcao aca-caixa"><input type="checkbox" checked={lancar} onChange={(e) => setLancar(e.target.checked)} />Lançar também nas Finanças</label>
            {lancar && <EscolhaConta contas={contas} valor={contaId} onMudar={setContaId} rotulo="Conta que vai pagar" />}
          </>
        ) : <p className="nota">Para lançar nas Finanças, crie uma conta lá primeiro.</p>)}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir este valor?{custo?.movimentacaoId ? ' O lançamento nas Finanças continua lá.' : ''}</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void excluir()}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {custo && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}

/** Lançar nas Finanças um custo que ainda não foi lançado. */
export function FolhaLancar({ producao, custo, contas, onFechar }: { producao: Producao; custo: Custo; contas: Conta[]; onFechar: () => void }) {
  const { db } = useApp();
  const [contaId, setContaId] = useState(contas[0]?.id ?? '');
  const [hoje] = useState(hojeISO);
  const lancar = async () => { await lancarCusto(db, producao, custo.id, contaId, hoje); onFechar(); };
  return (
    <Folha titulo="Lançar nas Finanças" onFechar={onFechar}>
      <div className="folha-form">
        <p>
          <strong>{custo.descricao}</strong> de {formatarReais(custo.valor)} vira uma despesa na categoria Educação
          {custo.situacao === 'pago' ? ', já paga hoje.' : `, prevista para ${custo.vencimento ? 'o vencimento' : 'hoje'}. Quando pagar, é só marcar aqui ou confirmar lá.`}
        </p>
        {contas.length ? (
          <>
            <EscolhaConta contas={contas} valor={contaId} onMudar={setContaId} rotulo="Conta que vai pagar" />
            <div className="acoes folha-acoes">
              <Botao onClick={() => void lancar()}>Lançar</Botao>
              <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
            </div>
          </>
        ) : (
          <>
            <p className="aviso">Você ainda não tem contas nas Finanças.</p>
            <div className="acoes folha-acoes">
              <Link to="/financas/contas" className="botao botao-principal">Criar uma conta</Link>
              <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
            </div>
          </>
        )}
      </div>
    </Folha>
  );
}
