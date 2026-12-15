import type { Banco } from '../../../nucleo/banco/banco';
import type { RegistroBase } from '../../../nucleo/banco/tipos';
import { type DiaISO, mesDe, primeiroDiaDoMes, somarDias } from '../../../nucleo/datas';
import type { DadosFinancas } from './dados';
import { type Movimentacao, type Ocorrencia, type Recorrencia, type TipoMov, idDaOcorrencia } from './modelo';
import { proximaOcorrencia } from './recorrencia';
import { repositoriosFinancas } from './repositorios';

export class ErroFinancas extends Error {}

/** Campos da folha de lançamento. */
export interface EntradaLancamento {
  tipo: TipoMov;
  valor: number;
  data: DiaISO;
  descricao: string;
  contaId: string;
  contaDestinoId?: string;
  categoriaId?: string;
  repetirTodoMes: boolean;
}

type Dados<T> = Omit<T, keyof RegistroBase>;

/** Conta de destino só em transferência; categoria nunca em transferência. */
function camposDoTipo(tipo: TipoMov, contaDestinoId?: string, categoriaId?: string) {
  return tipo === 'transferencia' ? { contaDestinoId, categoriaId: undefined } : { contaDestinoId: undefined, categoriaId };
}

/** Tira as chaves `undefined`, para o registro gravado não carregá-las. */
function semVazios<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

function semBase<T extends RegistroBase>(reg: T): Dados<T> {
  const { id: _id, criadoEm: _c, atualizadoEm: _a, excluidoEm: _e, aparelho: _ap, ...resto } = reg;
  return resto;
}

const situacaoPelaData = (data: DiaISO, hoje: DiaISO) => (data > hoje ? 'prevista' : 'efetivada');

export async function lancar(db: Banco, e: EntradaLancamento, hoje: DiaISO): Promise<void> {
  const repos = repositoriosFinancas(db);
  const campos = { tipo: e.tipo, valor: e.valor, descricao: e.descricao, contaId: e.contaId, ...camposDoTipo(e.tipo, e.contaDestinoId, e.categoriaId) };

  if (!e.repetirTodoMes) {
    await repos.movimentacoes.criar(semVazios({ ...campos, data: e.data, situacao: situacaoPelaData(e.data, hoje) }));
    return;
  }
  const regra = await repos.recorrencias.criar(semVazios({ ...campos, frequencia: 'mensal' as const, inicio: e.data, geraDesde: e.data }));
  if (e.data <= hoje) {
    await repos.movimentacoes.criar(
      semVazios({ ...campos, data: e.data, situacao: 'efetivada' as const, recorrenciaId: regra.id }),
      idDaOcorrencia(regra.id, e.data),
    );
  }
}

export async function editarMovimentacao(db: Banco, id: string, e: Omit<EntradaLancamento, 'repetirTodoMes'>, hoje: DiaISO): Promise<void> {
  const repos = repositoriosFinancas(db);
  const atual = await repos.movimentacoes.obter(id);
  if (!atual) throw new ErroFinancas('Movimentação não encontrada.');
  // Movimentações nascidas de recorrência ficam sempre efetivadas; as excluídas (ignoradas) continuam ignoradas.
  const situacao = atual.recorrenciaId ? atual.situacao : situacaoPelaData(e.data, hoje);
  await repos.movimentacoes.atualizar(id, {
    tipo: e.tipo,
    valor: e.valor,
    data: e.data,
    descricao: e.descricao,
    contaId: e.contaId,
    ...camposDoTipo(e.tipo, e.contaDestinoId, e.categoriaId),
    situacao,
  });
}

/** Movimentação de recorrência vira `ignorada`, para a ocorrência não voltar; as outras viram lápide. */
export async function excluirMovimentacao(db: Banco, mov: Movimentacao): Promise<void> {
  const repos = repositoriosFinancas(db);
  if (mov.recorrenciaId) await repos.movimentacoes.atualizar(mov.id, { situacao: 'ignorada' });
  else await repos.movimentacoes.excluir(mov.id);
}

export async function efetivar(db: Banco, mov: Movimentacao): Promise<void> {
  await repositoriosFinancas(db).movimentacoes.atualizar(mov.id, { situacao: 'efetivada' });
}

function movimentacaoDaOcorrencia(oc: Ocorrencia): Dados<Movimentacao> {
  const r = oc.regra;
  return semVazios({
    tipo: r.tipo,
    valor: r.valor,
    data: oc.data,
    descricao: r.descricao,
    contaId: r.contaId,
    ...camposDoTipo(r.tipo, r.contaDestinoId, r.categoriaId),
    situacao: 'efetivada' as const,
    recorrenciaId: r.id,
  });
}

export async function confirmarOcorrencia(
  db: Banco,
  oc: Ocorrencia,
  ajustes?: Partial<Pick<Movimentacao, 'valor' | 'data' | 'descricao' | 'contaId' | 'categoriaId'>>,
): Promise<void> {
  await repositoriosFinancas(db).movimentacoes.criar({ ...movimentacaoDaOcorrencia(oc), ...semVazios(ajustes ?? {}) }, oc.id);
}

export async function pularOcorrencia(db: Banco, oc: Ocorrencia): Promise<void> {
  await repositoriosFinancas(db).movimentacoes.criar({ ...movimentacaoDaOcorrencia(oc), situacao: 'ignorada' }, oc.id);
}


type MudancasRecorrencia = Partial<Pick<Recorrencia, 'tipo' | 'valor' | 'descricao' | 'contaId' | 'contaDestinoId' | 'categoriaId' | 'frequencia' | 'inicio'>>;
/** Aplica a regra de tipo às mudanças: transferência perde a categoria; os outros tipos, a conta de destino. */
function mudancasNormalizadas(regra: Recorrencia, mudancas: MudancasRecorrencia): MudancasRecorrencia {
  const tipo = mudancas.tipo ?? regra.tipo;
  const destino = 'contaDestinoId' in mudancas ? mudancas.contaDestinoId : regra.contaDestinoId;
  const categoria = 'categoriaId' in mudancas ? mudancas.categoriaId : regra.categoriaId;
  return { ...mudancas, ...camposDoTipo(tipo, destino, categoria) };
}

const menorDia = (a: DiaISO, b: DiaISO | undefined) => (b !== undefined && b < a ? b : a);

/**
 * Sem ocorrência resolvida, a regra muda no lugar. Com alguma, a regra se divide na primeira
 * ocorrência depois da última resolvida e a partir do mês de hoje: o passado (confirmado, pulado ou
 * ainda atrasado) continua preso à regra antiga, com os valores antigos.
 */
export async function editarRecorrencia(db: Banco, regra: Recorrencia, mudancas: MudancasRecorrencia, resolvidas: Set<string>, hoje: DiaISO): Promise<void> {
  const repos = repositoriosFinancas(db);
  const normalizadas = mudancasNormalizadas(regra, mudancas);
  const prefixo = idDaOcorrencia(regra.id, '');
  const datasResolvidas = [...resolvidas].filter((id) => id.startsWith(prefixo)).map((id) => id.slice(prefixo.length));
  if (datasResolvidas.length === 0) {
    await repos.recorrencias.atualizar(regra.id, normalizadas);
    return;
  }
  const ultimaResolvida = datasResolvidas.reduce((a, b) => (a > b ? a : b));
  const corte = [primeiroDiaDoMes(mesDe(hoje)), somarDias(ultimaResolvida, 1)].reduce((a, b) => (a > b ? a : b));
  const d0 = proximaOcorrencia(regra, resolvidas, corte);
  if (!d0) {
    // Nada mais a gerar: só os campos que não mexem nas datas mudam, para a regra não renascer.
    const { inicio: _i, frequencia: _f, ...semDatas } = normalizadas;
    await repos.recorrencias.atualizar(regra.id, semDatas);
    return;
  }
  // Numa transação: a regra antiga nunca termina sem a sucessora.
  await db.transaction('rw', db.recorrencias, db.meta, async () => {
    await repos.recorrencias.atualizar(regra.id, { fim: menorDia(somarDias(d0, -1), regra.fim) });
    await repos.recorrencias.criar(semVazios({ ...semBase(regra), ...normalizadas, geraDesde: d0 }));
  });
}

export async function pausarRecorrencia(db: Banco, regra: Recorrencia, hoje: DiaISO): Promise<void> {
  await repositoriosFinancas(db).recorrencias.atualizar(regra.id, { pausadaDesde: hoje });
}

/**
 * Encerra a regra pausada na véspera da pausa (ou antes, se já tinha fim) e começa outra a
 * partir de hoje, com o mesmo fim: o período pausado não volta. A nova regra começa depois da
 * última ocorrência resolvida da antiga, para uma ocorrência já confirmada ou pulada não reaparecer
 * com outro id.
 */
export async function reativarRecorrencia(db: Banco, regra: Recorrencia, hoje: DiaISO): Promise<void> {
  if (!regra.pausadaDesde) return;
  const repos = repositoriosFinancas(db);
  const prefixo = idDaOcorrencia(regra.id, '');
  const resolvidas = (await db.movimentacoes.toArray()).filter((m) => m.id.startsWith(prefixo)).map((m) => m.id.slice(prefixo.length));
  const geraDesde = [hoje, ...resolvidas.map((d) => somarDias(d, 1))].reduce((a, b) => (a > b ? a : b));
  const { pausadaDesde: _p, ...antiga } = semBase(regra);
  await db.transaction('rw', db.recorrencias, db.meta, async () => {
    await repos.recorrencias.atualizar(regra.id, { fim: menorDia(somarDias(regra.pausadaDesde!, -1), regra.fim) });
    await repos.recorrencias.criar(semVazios({ ...antiga, geraDesde }));
  });
}

export async function encerrarRecorrencia(db: Banco, regra: Recorrencia, hoje: DiaISO): Promise<void> {
  await repositoriosFinancas(db).recorrencias.atualizar(regra.id, { fim: somarDias(hoje, -1) });
}

export async function excluirRecorrencia(db: Banco, regra: Recorrencia): Promise<void> {
  await repositoriosFinancas(db).recorrencias.excluir(regra.id);
}

/** A conta aparece, como origem ou destino, em alguma movimentação ou recorrência viva. */
export function contaEmUso(dados: DadosFinancas, contaId: string): boolean {
  const usa = (r: { contaId: string; contaDestinoId?: string }) => r.contaId === contaId || r.contaDestinoId === contaId;
  return dados.movimentacoes.some(usa) || dados.recorrencias.some(usa);
}

export async function excluirConta(db: Banco, contaId: string, dados: DadosFinancas): Promise<void> {
  if (contaEmUso(dados, contaId)) throw new ErroFinancas('Conta com movimentações: arquive em vez de excluir.');
  await repositoriosFinancas(db).contas.excluir(contaId);
}

/** Exclui a categoria e as subcategorias dela, movendo antes os lançamentos para `destinoId`. */
export async function excluirCategoria(db: Banco, id: string, destinoId: string | undefined, dados: DadosFinancas): Promise<void> {
  const repos = repositoriosFinancas(db);
  const ids = new Set([id, ...dados.categorias.filter((c) => c.paiId === id).map((c) => c.id)]);
  if (destinoId && ids.has(destinoId)) throw new ErroFinancas('Escolha uma categoria de destino fora da que será excluída.');
  const movs = dados.movimentacoes.filter((m) => m.categoriaId && ids.has(m.categoriaId));
  const regras = dados.recorrencias.filter((r) => r.categoriaId && ids.has(r.categoriaId));
  if (movs.length + regras.length > 0 && !destinoId) throw new ErroFinancas('Escolha para qual categoria mover os lançamentos.');
  // Numa transação: os lançamentos só mudam de categoria se a exclusão também acontecer.
  await db.transaction('rw', [db.movimentacoes, db.recorrencias, db.categorias, db.meta], async () => {
    for (const m of movs) await repos.movimentacoes.atualizar(m.id, { categoriaId: destinoId });
    for (const r of regras) await repos.recorrencias.atualizar(r.id, { categoriaId: destinoId });
    for (const c of ids) await repos.categorias.excluir(c);
  });
}
