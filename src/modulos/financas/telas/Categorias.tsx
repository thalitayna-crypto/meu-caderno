import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { ErroFinancas, excluirCategoria } from '../nucleo/acoes';
import type { DadosFinancas } from '../nucleo/dados';
import type { Categoria } from '../nucleo/modelo';
import { repositoriosFinancas } from '../nucleo/repositorios';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

const COR_FINANCAS = '#3F6E9E';
type Natureza = Categoria['natureza'];

const porOrdem = (a: Categoria, b: Categoria) => a.ordem - b.ordem;
const irmasDe = (dados: DadosFinancas, c: Pick<Categoria, 'natureza' | 'paiId'>) =>
  dados.categorias.filter((x) => x.natureza === c.natureza && x.paiId === c.paiId).sort(porOrdem);

/** Há movimentações ou recorrências na categoria ou nas subcategorias dela? Mesma regra de `excluirCategoria`. */
function categoriaEmUso(dados: DadosFinancas, id: string): boolean {
  const ids = new Set([id, ...dados.categorias.filter((c) => c.paiId === id).map((c) => c.id)]);
  return dados.movimentacoes.some((m) => m.categoriaId && ids.has(m.categoriaId))
    || dados.recorrencias.some((r) => r.categoriaId && ids.has(r.categoriaId));
}

/** Roda a ação e devolve a mensagem de erro, se houver. */
async function tentar(acao: () => Promise<void>): Promise<string | null> {
  try {
    await acao();
    return null;
  } catch (e) {
    if (e instanceof ErroFinancas) return e.message;
    console.error(e);
    return 'Não foi possível salvar. Tente de novo.';
  }
}

function FormularioCategoria({ categoria, dados, onFechar }: { categoria?: Categoria; dados: DadosFinancas; onFechar: () => void }) {
  const { db } = useApp();
  const nomeRef = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(categoria?.nome ?? '');
  const [natureza, setNatureza] = useState<Natureza>(categoria?.natureza ?? 'despesa');
  const [paiId, setPaiId] = useState(categoria?.paiId ?? '');
  const [cor, setCor] = useState(categoria?.cor ?? COR_FINANCAS);
  const [mexeuNaCor, setMexeuNaCor] = useState(Boolean(categoria));
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => nomeRef.current?.focus(), []);

  // Mãe: só de primeiro nível e da mesma natureza.
  const maes = dados.categorias.filter((c) => c.natureza === natureza && !c.paiId).sort(porOrdem);

  const escolherMae = (id: string) => {
    setPaiId(id);
    if (!mexeuNaCor) setCor(dados.categorias.find((c) => c.id === id)?.cor ?? COR_FINANCAS);
  };
  const mudarNatureza = (n: Natureza) => {
    setNatureza(n);
    escolherMae('');
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro('Dê um nome à categoria.'); return; }
    setErro(null);
    setOcupado(true);
    const repo = repositoriosFinancas(db).categorias;
    const mensagem = await tentar(async () => {
      if (categoria) {
        await repo.atualizar(categoria.id, { nome: nome.trim(), cor });
      } else {
        const pai = paiId || undefined;
        const ordem = Math.max(-1, ...irmasDe(dados, { natureza, paiId: pai }).map((c) => c.ordem)) + 1;
        await repo.criar({ nome: nome.trim(), natureza, paiId: pai, cor, ordem, arquivada: false });
      }
    });
    if (mensagem) { setErro(mensagem); setOcupado(false); } else onFechar();
  };

  return (
    <form className="lancamento categoria-formulario" aria-label={categoria ? `Editar ${categoria.nome}` : 'Nova categoria'} onSubmit={(e) => void salvar(e)} noValidate>
      <div className="campo">
        <label htmlFor="categoria-nome">Nome</label>
        <input id="categoria-nome" ref={nomeRef} type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
      </div>
      <div className="lancamento-linha">
        {!categoria && (
          <>
            <div className="campo">
              <label htmlFor="categoria-natureza">Natureza</label>
              <select id="categoria-natureza" value={natureza} onChange={(e) => mudarNatureza(e.target.value as Natureza)}>
                <option value="despesa">Despesa</option>
                <option value="receita">Receita</option>
              </select>
            </div>
            <div className="campo">
              <label htmlFor="categoria-mae">Categoria mãe</label>
              <select id="categoria-mae" value={paiId} onChange={(e) => escolherMae(e.target.value)}>
                <option value="">Nenhuma</option>
                {maes.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
              </select>
            </div>
          </>
        )}
        <div className="campo">
          <label htmlFor="categoria-cor">Cor</label>
          <input id="categoria-cor" type="color" value={cor} onChange={(e) => { setCor(e.target.value); setMexeuNaCor(true); }} />
        </div>
      </div>
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="acoes lancamento-acoes">
        <Botao type="submit" disabled={ocupado}>Salvar</Botao>
        <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
      </div>
    </form>
  );
}

function ExclusaoCategoria({ categoria, dados, onFechar }: { categoria: Categoria; dados: DadosFinancas; onFechar: () => void }) {
  const { db } = useApp();
  const emUso = categoriaEmUso(dados, categoria.id);
  const [destino, setDestino] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const fora = new Set([categoria.id, ...dados.categorias.filter((c) => c.paiId === categoria.id).map((c) => c.id)]);
  const destinos = dados.categorias.filter((c) => c.natureza === categoria.natureza && !c.arquivada && !fora.has(c.id)).sort(porOrdem);

  const excluir = async () => {
    setOcupado(true);
    const mensagem = await tentar(() => excluirCategoria(db, categoria.id, destino || undefined, dados));
    if (mensagem) { setErro(mensagem); setOcupado(false); } else onFechar();
  };

  return (
    <div className="confirmacao">
      {emUso ? (
        <div className="campo">
          <label htmlFor={`destino-${categoria.id}`}>Mover lançamentos para</label>
          <select id={`destino-${categoria.id}`} value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Escolha uma categoria</option>
            {destinos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
      ) : (
        <p>Excluir esta categoria? Não dá para desfazer.</p>
      )}
      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="acoes">
        <Botao variante="perigo" autoFocus={!emUso} disabled={ocupado} onClick={() => void excluir()}>Sim, excluir</Botao>
        <Botao variante="secundario" onClick={onFechar}>Cancelar</Botao>
      </div>
    </div>
  );
}

type Modo = 'editar' | 'excluir' | null;

function LinhaCategoria({ categoria, dados, primeira, ultima, filha }: { categoria: Categoria; dados: DadosFinancas; primeira: boolean; ultima: boolean; filha: boolean }) {
  const { db } = useApp();
  const [modo, setModo] = useState<Modo>(null);
  const [ocupado, setOcupado] = useState(false);
  const fechar = () => setModo(null);
  const maisRef = useRef<HTMLDetailsElement>(null);

  // O painel "Mais" fecha ao tocar fora dele ou com Esc.
  useEffect(() => {
    const aoTocar = (e: PointerEvent) => {
      const d = maisRef.current;
      if (d?.open && !d.contains(e.target as Node)) d.open = false;
    };
    const aoApertar = (e: KeyboardEvent) => {
      const d = maisRef.current;
      if (e.key === 'Escape' && d?.open) { d.open = false; d.querySelector('summary')?.focus(); }
    };
    document.addEventListener('pointerdown', aoTocar);
    document.addEventListener('keydown', aoApertar);
    return () => { document.removeEventListener('pointerdown', aoTocar); document.removeEventListener('keydown', aoApertar); };
  }, []);

  const rodar = (acao: () => Promise<void>) => {
    setOcupado(true);
    acao().catch((e) => console.error(e)).finally(() => setOcupado(false));
  };
  const mover = (delta: -1 | 1) => rodar(async () => {
    const irmas = irmasDe(dados, categoria);
    const vizinha = irmas[irmas.findIndex((c) => c.id === categoria.id) + delta];
    if (!vizinha) return;
    const repo = repositoriosFinancas(db).categorias;
    await repo.atualizar(categoria.id, { ordem: vizinha.ordem });
    await repo.atualizar(vizinha.id, { ordem: categoria.ordem });
  });
  const arquivar = () => rodar(async () => { await repositoriosFinancas(db).categorias.atualizar(categoria.id, { arquivada: !categoria.arquivada }); });

  return (
    <li className={`categoria-linha${filha ? ' categoria-filha' : ''}`}>
      <div className="categoria-topo">
        <span className="menu-ponto" style={{ background: categoria.cor }} aria-hidden="true" />
        <span className="linha-descricao">{categoria.nome}</span>
        {categoria.arquivada && <span className="etiqueta linha-marca">Arquivada</span>}
      </div>
      <div className="acoes linha-acoes">
        <Botao variante="secundario" aria-label={`Editar ${categoria.nome}`} onClick={() => setModo('editar')}>Editar</Botao>
        <details className="categoria-mais" ref={maisRef}>
          <summary className="botao botao-secundario" aria-label={`Mais ações de ${categoria.nome}`}>Mais</summary>
          <div className="acoes categoria-mais-corpo">
            <Botao variante="secundario" aria-label={`Subir ${categoria.nome}`} disabled={ocupado || primeira} onClick={() => mover(-1)}>Subir</Botao>
            <Botao variante="secundario" aria-label={`Descer ${categoria.nome}`} disabled={ocupado || ultima} onClick={() => mover(1)}>Descer</Botao>
            <Botao variante="secundario" aria-label={`${categoria.arquivada ? 'Desarquivar' : 'Arquivar'} ${categoria.nome}`} disabled={ocupado} onClick={arquivar}>
              {categoria.arquivada ? 'Desarquivar' : 'Arquivar'}
            </Botao>
            <Botao variante="perigo" aria-label={`Excluir ${categoria.nome}`} onClick={() => setModo('excluir')}>Excluir</Botao>
          </div>
        </details>
      </div>
      {modo === 'editar' && <FormularioCategoria categoria={categoria} dados={dados} onFechar={fechar} />}
      {modo === 'excluir' && <ExclusaoCategoria categoria={categoria} dados={dados} onFechar={fechar} />}
    </li>
  );
}

function Secao({ titulo, natureza, dados }: { titulo: string; natureza: Natureza; dados: DadosFinancas }) {
  const maes = irmasDe(dados, { natureza, paiId: undefined });
  // Subcategoria cuja mãe não existe mais (excluída noutro aparelho): aparece no primeiro nível.
  const ids = new Set(dados.categorias.map((c) => c.id));
  const orfas = dados.categorias.filter((c) => c.natureza === natureza && c.paiId && !ids.has(c.paiId)).sort(porOrdem);
  return (
    <section className="categorias-secao" aria-label={titulo}>
      <h3 className="titulo titulo-secao">{titulo}</h3>
      <ul className="contas-lista">
        {maes.map((m, i) => {
          const filhas = irmasDe(dados, { natureza, paiId: m.id });
          return (
            <li key={m.id} className="categoria-grupo">
              <ul className="contas-lista">
                <LinhaCategoria categoria={m} dados={dados} primeira={i === 0} ultima={i === maes.length - 1} filha={false} />
                {filhas.map((f, j) => (
                  <LinhaCategoria key={f.id} categoria={f} dados={dados} primeira={j === 0} ultima={j === filhas.length - 1} filha />
                ))}
              </ul>
            </li>
          );
        })}
        {orfas.map((o) => {
          const irmas = irmasDe(dados, o);
          return (
            <li key={o.id} className="categoria-grupo">
              <ul className="contas-lista">
                <LinhaCategoria categoria={o} dados={dados} primeira={irmas[0]?.id === o.id} ultima={irmas[irmas.length - 1]?.id === o.id} filha={false} />
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Aba Categorias: árvore de despesas e receitas, com criar, renomear, cor, ordem, arquivar e excluir. */
export function Categorias() {
  const dados = useDadosFinancas();
  const [criando, setCriando] = useState(false);
  if (!dados) return null;
  return (
    <section className="contas categorias" aria-label="Categorias">
      <h2 className="visualmente-oculto">Categorias</h2>
      {criando ? (
        <FormularioCategoria dados={dados} onFechar={() => setCriando(false)} />
      ) : (
        <div className="acoes"><Botao variante="secundario" onClick={() => setCriando(true)}>Nova categoria</Botao></div>
      )}
      <Secao titulo="Despesas" natureza="despesa" dados={dados} />
      <Secao titulo="Receitas" natureza="receita" dados={dados} />
    </section>
  );
}
