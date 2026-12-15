import {
  confirmarOcorrencia,
  contaEmUso,
  editarMovimentacao,
  editarRecorrencia,
  efetivar,
  encerrarRecorrencia,
  excluirCategoria,
  excluirConta,
  excluirMovimentacao,
  lancar,
  pausarRecorrencia,
  pularOcorrencia,
  reativarRecorrencia,
} from '../../../src/modulos/financas/nucleo/acoes';
import { carregarFinancas } from '../../../src/modulos/financas/nucleo/dados';
import type { Recorrencia } from '../../../src/modulos/financas/nucleo/modelo';
import { ocorrenciasPendentes } from '../../../src/modulos/financas/nucleo/recorrencia';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { gerarInstantaneo } from '../../../src/nucleo/sincronizacao/instantaneo';
import { mesclar } from '../../../src/nucleo/sincronizacao/mesclar';
import { bancoPronto } from '../../ajudantes';

const HOJE = '2026-12-12';

const regraBase = {
  tipo: 'despesa' as const,
  valor: 150000,
  descricao: 'Aluguel',
  contaId: 'c1',
  categoriaId: 'cat:moradia',
  frequencia: 'mensal' as const,
  inicio: '2026-10-05',
  geraDesde: '2026-10-05',
};

async function criarRegra(db: Banco, campos: Partial<Recorrencia> = {}, id?: string): Promise<Recorrencia> {
  return repositoriosFinancas(db).recorrencias.criar({ ...regraBase, ...campos }, id);
}

async function pendentes(db: Banco, de: string, ate: string) {
  return ocorrenciasPendentes(await carregarFinancas(db), de, ate);
}

const contaBase = { tipo: 'corrente' as const, saldoInicial: 0, dataSaldoInicial: '2026-01-01', noDisponivel: true, arquivada: false, ordem: 0 };

test('confirmar a mesma ocorrência em dois aparelhos gera um único registro', async () => {
  const [a, b] = [await bancoPronto(), await bancoPronto()];
  for (const db of [a, b]) {
    await criarRegra(db, { inicio: '2026-12-05', geraDesde: '2026-12-05' }, 'r1');
    const [oc] = await pendentes(db, '2026-12-01', '2026-12-31');
    expect(oc.id).toBe('rec:r1:2026-12-05');
    await confirmarOcorrencia(db, oc);
  }
  const unido = mesclar(await gerarInstantaneo(a), await gerarInstantaneo(b));
  expect(unido.tabelas.movimentacoes.filter((m) => m.id === 'rec:r1:2026-12-05')).toHaveLength(1);
});

test('confirmar com ajustes grava o valor ajustado e mantém o id da ocorrência', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  const [oc] = await pendentes(db, '2026-10-01', '2026-10-31');
  await confirmarOcorrencia(db, oc, { valor: 160000, data: '2026-10-07' });
  const mov = await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-10-05`);
  expect(mov).toMatchObject({ valor: 160000, data: '2026-10-07', situacao: 'efetivada', recorrenciaId: r.id, descricao: 'Aluguel', categoriaId: 'cat:moradia' });
  expect(await pendentes(db, '2026-10-01', '2026-10-31')).toHaveLength(0);
});

test('pular uma ocorrência a marca como ignorada', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  const [oc] = await pendentes(db, '2026-10-01', '2026-10-31');
  await pularOcorrencia(db, oc);
  expect((await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-10-05`))?.situacao).toBe('ignorada');
  expect(await pendentes(db, '2026-10-01', '2026-10-31')).toHaveLength(0);
});

test('excluir uma movimentação recorrente a marca como ignorada e a ocorrência não volta', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  const [oc] = await pendentes(db, '2026-10-01', '2026-10-31');
  await confirmarOcorrencia(db, oc);
  const mov = await repositoriosFinancas(db).movimentacoes.obter(oc.id);
  await excluirMovimentacao(db, mov!);
  expect((await repositoriosFinancas(db).movimentacoes.obter(oc.id))?.situacao).toBe('ignorada');
  expect((await pendentes(db, '2026-10-01', '2026-10-31')).map((o) => o.id)).not.toContain(`rec:${r.id}:2026-10-05`);
});

test('excluir uma movimentação comum vira lápide', async () => {
  const db = await bancoPronto();
  await lancar(db, { tipo: 'despesa', valor: 500, data: '2026-12-10', descricao: 'Café', contaId: 'c1', categoriaId: 'cat:lazer', repetirTodoMes: false }, HOJE);
  const [mov] = (await carregarFinancas(db)).movimentacoes;
  await excluirMovimentacao(db, mov);
  expect((await carregarFinancas(db)).movimentacoes).toHaveLength(0);
});

test('editar regra depois de confirmar divide a regra e preserva o confirmado', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  for (const oc of await pendentes(db, '2026-10-01', '2026-11-30')) await confirmarOcorrencia(db, oc);
  const antesOut = await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-10-05`);
  const antesNov = await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-11-05`);

  const dados = await carregarFinancas(db);
  await editarRecorrencia(db, r, { valor: 170000 }, dados.resolvidas, HOJE);

  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras).toHaveLength(2);
  const antiga = regras.find((x) => x.id === r.id)!;
  const nova = regras.find((x) => x.id !== r.id)!;
  expect(antiga.fim).toBe('2026-12-04');
  expect(antiga.valor).toBe(150000);
  expect(nova).toMatchObject({ geraDesde: '2026-12-05', valor: 170000, inicio: '2026-10-05', descricao: 'Aluguel' });
  expect(nova.fim).toBeUndefined();
  expect(await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-10-05`)).toEqual(antesOut);
  expect(await repositoriosFinancas(db).movimentacoes.obter(`rec:${r.id}:2026-11-05`)).toEqual(antesNov);
  expect((await pendentes(db, '2026-10-01', '2026-12-31')).map((o) => o.id)).toEqual([`rec:${nova.id}:2026-12-05`]);
});

test('editar regra sem nada confirmado atualiza no lugar', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  const outra = await criarRegra(db, { descricao: 'Internet' });
  await confirmarOcorrencia(db, (await pendentes(db, '2026-10-01', '2026-10-31')).find((o) => o.regra.id === outra.id)!);
  await editarRecorrencia(db, r, { valor: 170000 }, (await carregarFinancas(db)).resolvidas, HOJE);
  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras).toHaveLength(2);
  expect(regras.find((x) => x.id === r.id)).toMatchObject({ valor: 170000, geraDesde: '2026-10-05' });
  expect(regras.find((x) => x.id === r.id)?.fim).toBeUndefined();
});

test('editar regra é tudo ou nada: se a regra nova falha, a antiga não termina', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  for (const oc of await pendentes(db, '2026-10-01', '2026-11-30')) await confirmarOcorrencia(db, oc);
  const dados = await carregarFinancas(db);
  db.recorrencias.hook('creating', () => {
    throw new Error('falha simulada');
  });
  await expect(editarRecorrencia(db, r, { valor: 170000 }, dados.resolvidas, HOJE)).rejects.toThrow();
  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras).toHaveLength(1);
  expect(regras[0].fim).toBeUndefined();
});

test('pausar esconde as ocorrências de hoje em diante', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { inicio: '2026-12-12', geraDesde: '2026-12-12' });
  await pausarRecorrencia(db, r, HOJE);
  expect((await repositoriosFinancas(db).recorrencias.obter(r.id))?.pausadaDesde).toBe(HOJE);
  expect(await pendentes(db, '2026-12-01', '2027-12-31')).toHaveLength(0);
});

test('reativar não traz de volta o período pausado', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  await pausarRecorrencia(db, r, '2026-10-01');
  await reativarRecorrencia(db, (await repositoriosFinancas(db).recorrencias.obter(r.id))!, HOJE);

  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras).toHaveLength(2);
  expect(regras.find((x) => x.id === r.id)?.fim).toBe('2026-09-30');
  const nova = regras.find((x) => x.id !== r.id)!;
  expect(nova).toMatchObject({ geraDesde: HOJE, inicio: '2026-10-05', valor: 150000 });
  expect(nova.pausadaDesde).toBeUndefined();
  expect(await pendentes(db, '2026-10-01', '2026-12-11')).toHaveLength(0);
  expect((await pendentes(db, '2026-10-01', '2027-01-31')).map((o) => o.id)).toEqual([`rec:${nova.id}:2027-01-05`]);
});

test('pausar e reativar no mesmo dia não traz de volta a ocorrência de hoje já confirmada', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { inicio: '2026-10-12', geraDesde: '2026-12-12' });
  const [oc] = await pendentes(db, '2026-12-12', '2026-12-12');
  await confirmarOcorrencia(db, oc);
  await pausarRecorrencia(db, r, HOJE);
  await reativarRecorrencia(db, (await repositoriosFinancas(db).recorrencias.obter(r.id))!, HOJE);
  expect((await pendentes(db, '2026-12-01', '2026-12-31')).map((o) => o.data)).toEqual([]);
  expect((await pendentes(db, '2026-12-01', '2027-01-31')).map((o) => o.data)).toEqual(['2027-01-12']);
});

test('reativar não traz de volta uma ocorrência confirmada adiantada antes da pausa', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { inicio: '2026-10-20', geraDesde: '2026-12-01' });
  const [oc] = await pendentes(db, '2026-12-01', '2026-12-31');
  expect(oc.data).toBe('2026-12-20');
  await confirmarOcorrencia(db, oc);
  await pausarRecorrencia(db, r, '2026-12-13');
  await reativarRecorrencia(db, (await repositoriosFinancas(db).recorrencias.obter(r.id))!, '2026-12-15');
  expect((await pendentes(db, '2026-12-01', '2027-01-31')).map((o) => o.data)).toEqual(['2027-01-20']);
});

test('encerrar define fim na véspera', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  await encerrarRecorrencia(db, r, HOJE);
  expect((await repositoriosFinancas(db).recorrencias.obter(r.id))?.fim).toBe('2026-12-11');
});

test('lançar com data futura salva como prevista; com repetir todo mês já confirma a primeira', async () => {
  const db = await bancoPronto();
  const base = { tipo: 'despesa' as const, valor: 4500, descricao: 'Academia', contaId: 'c1', categoriaId: 'cat:saude' };
  await lancar(db, { ...base, data: '2026-12-20', repetirTodoMes: false }, HOJE);
  await lancar(db, { ...base, data: '2026-12-12', repetirTodoMes: false }, HOJE);
  let dados = await carregarFinancas(db);
  expect(dados.movimentacoes.find((m) => m.data === '2026-12-20')?.situacao).toBe('prevista');
  expect(dados.movimentacoes.find((m) => m.data === '2026-12-12')?.situacao).toBe('efetivada');

  await lancar(db, { ...base, descricao: 'Streaming', data: '2026-12-10', repetirTodoMes: true }, HOJE);
  dados = await carregarFinancas(db);
  const regra = dados.recorrencias.find((r) => r.descricao === 'Streaming')!;
  expect(regra).toMatchObject({ frequencia: 'mensal', inicio: '2026-12-10', geraDesde: '2026-12-10', valor: 4500 });
  expect(dados.movimentacoes.find((m) => m.id === `rec:${regra.id}:2026-12-10`)).toMatchObject({ situacao: 'efetivada', recorrenciaId: regra.id });
  expect(ocorrenciasPendentes(dados, '2026-12-01', '2027-01-31').map((o) => o.id)).toEqual([`rec:${regra.id}:2027-01-10`]);

  await lancar(db, { ...base, descricao: 'Curso', data: '2026-12-28', repetirTodoMes: true }, HOJE);
  dados = await carregarFinancas(db);
  const futura = dados.recorrencias.find((r) => r.descricao === 'Curso')!;
  expect(dados.movimentacoes.some((m) => m.recorrenciaId === futura.id)).toBe(false);
  expect(ocorrenciasPendentes(dados, '2026-12-01', '2026-12-31').map((o) => o.id)).toContain(`rec:${futura.id}:2026-12-28`);
});

test('transferência não guarda categoria; receita não guarda conta de destino', async () => {
  const db = await bancoPronto();
  await lancar(db, { tipo: 'transferencia', valor: 100, data: '2026-12-01', descricao: '', contaId: 'c1', contaDestinoId: 'c2', categoriaId: 'cat:x', repetirTodoMes: false }, HOJE);
  await lancar(db, { tipo: 'receita', valor: 100, data: '2026-12-02', descricao: '', contaId: 'c1', contaDestinoId: 'c2', categoriaId: 'cat:salario', repetirTodoMes: false }, HOJE);
  const movs = (await carregarFinancas(db)).movimentacoes;
  const transf = movs.find((m) => m.tipo === 'transferencia')!;
  const receita = movs.find((m) => m.tipo === 'receita')!;
  expect(transf.contaDestinoId).toBe('c2');
  expect(transf.categoriaId).toBeUndefined();
  expect(receita.contaDestinoId).toBeUndefined();
  expect(receita.categoriaId).toBe('cat:salario');
});

test('editar movimentação recalcula a situação pela data; efetivar mantém a data', async () => {
  const db = await bancoPronto();
  await lancar(db, { tipo: 'despesa', valor: 500, data: '2026-12-10', descricao: 'Café', contaId: 'c1', categoriaId: 'cat:lazer', repetirTodoMes: false }, HOJE);
  const [mov] = (await carregarFinancas(db)).movimentacoes;
  await editarMovimentacao(db, mov.id, { tipo: 'despesa', valor: 700, data: '2026-12-30', descricao: 'Café', contaId: 'c1', categoriaId: 'cat:lazer' }, HOJE);
  const editada = (await repositoriosFinancas(db).movimentacoes.obter(mov.id))!;
  expect(editada).toMatchObject({ valor: 700, data: '2026-12-30', situacao: 'prevista' });
  await efetivar(db, editada);
  expect(await repositoriosFinancas(db).movimentacoes.obter(mov.id)).toMatchObject({ situacao: 'efetivada', data: '2026-12-30' });
});

test('editar movimentação de recorrência com data futura continua efetivada', async () => {
  const db = await bancoPronto();
  await criarRegra(db, { inicio: '2026-12-05', geraDesde: '2026-12-05' });
  const [oc] = await pendentes(db, '2026-12-01', '2026-12-31');
  await confirmarOcorrencia(db, oc);
  await editarMovimentacao(db, oc.id, { tipo: 'despesa', valor: 150000, data: '2026-12-20', descricao: 'Aluguel', contaId: 'c1', categoriaId: 'cat:moradia' }, HOJE);
  expect((await repositoriosFinancas(db).movimentacoes.obter(oc.id))?.situacao).toBe('efetivada');
});

test('conta usada só por recorrência ou como destino de transferência não pode ser excluída', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  await r.contas.criar({ ...contaBase, nome: 'Corrente' }, 'corrente');
  await r.contas.criar({ ...contaBase, nome: 'Poupança', tipo: 'poupanca' }, 'poupanca');
  await r.contas.criar({ ...contaBase, nome: 'Carteira', tipo: 'carteira' }, 'carteira');
  await r.contas.criar({ ...contaBase, nome: 'Livre' }, 'livre');
  await lancar(db, { tipo: 'transferencia', valor: 100, data: '2026-12-01', descricao: '', contaId: 'corrente', contaDestinoId: 'poupanca', repetirTodoMes: false }, HOJE);
  await criarRegra(db, { contaId: 'carteira' });
  const dados = await carregarFinancas(db);

  expect(contaEmUso(dados, 'poupanca')).toBe(true);
  expect(contaEmUso(dados, 'carteira')).toBe(true);
  expect(contaEmUso(dados, 'livre')).toBe(false);
  await expect(excluirConta(db, 'poupanca', dados)).rejects.toThrow('Conta com movimentações: arquive em vez de excluir.');
  await expect(excluirConta(db, 'carteira', dados)).rejects.toThrow('Conta com movimentações: arquive em vez de excluir.');
  await excluirConta(db, 'livre', dados);
  expect(await r.contas.obter('livre')).toBeUndefined();
  expect(await r.contas.obter('poupanca')).toBeDefined();
});

test('conta usada só por movimentação ignorada também fica em uso', async () => {
  const db = await bancoPronto();
  await criarRegra(db, { contaId: 'x' });
  const [oc] = await pendentes(db, '2026-10-01', '2026-10-31');
  await pularOcorrencia(db, oc);
  const dados = await carregarFinancas(db);
  expect(contaEmUso({ ...dados, recorrencias: [] }, 'x')).toBe(true);
});

test('excluir categoria-mãe move lançamentos dela e das subcategorias e exclui as subcategorias', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  const cat = { natureza: 'despesa' as const, cor: '#000', ordem: 0, arquivada: false };
  await r.categorias.criar({ ...cat, nome: 'Casa' }, 'casa');
  await r.categorias.criar({ ...cat, nome: 'Luz', paiId: 'casa' }, 'luz');
  await r.categorias.criar({ ...cat, nome: 'Outros' }, 'outros');
  const mov = { tipo: 'despesa' as const, valor: 100, data: '2026-12-01', descricao: '', contaId: 'c1', repetirTodoMes: false };
  await lancar(db, { ...mov, categoriaId: 'casa' }, HOJE);
  await lancar(db, { ...mov, categoriaId: 'luz' }, HOJE);
  await criarRegra(db, { categoriaId: 'luz' });

  await excluirCategoria(db, 'casa', 'outros', await carregarFinancas(db));

  const dados = await carregarFinancas(db);
  expect(dados.categorias.map((c) => c.id)).toEqual(['outros']);
  expect(dados.movimentacoes.map((m) => m.categoriaId)).toEqual(['outros', 'outros']);
  expect(dados.recorrencias.map((x) => x.categoriaId)).toEqual(['outros']);
});

test('excluir categoria é tudo ou nada: se a exclusão falha, os lançamentos não mudam de categoria', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  const cat = { natureza: 'despesa' as const, cor: '#000', ordem: 0, arquivada: false };
  await r.categorias.criar({ ...cat, nome: 'Casa' }, 'casa');
  await r.categorias.criar({ ...cat, nome: 'Outros' }, 'outros');
  await lancar(db, { tipo: 'despesa', valor: 100, data: '2026-12-01', descricao: '', contaId: 'c1', categoriaId: 'casa', repetirTodoMes: false }, HOJE);
  await criarRegra(db, { categoriaId: 'casa' });
  db.categorias.hook('updating', () => {
    throw new Error('falha simulada');
  });
  await expect(excluirCategoria(db, 'casa', 'outros', await carregarFinancas(db))).rejects.toThrow();
  const dados = await carregarFinancas(db);
  expect(dados.movimentacoes.map((m) => m.categoriaId)).toEqual(['casa']);
  expect(dados.recorrencias.map((x) => x.categoriaId)).toEqual(['casa']);
});

test('excluir categoria em uso sem destino é recusado', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  const cat = { natureza: 'despesa' as const, cor: '#000', ordem: 0, arquivada: false };
  await r.categorias.criar({ ...cat, nome: 'Casa' }, 'casa');
  await r.categorias.criar({ ...cat, nome: 'Luz', paiId: 'casa' }, 'luz');
  await r.categorias.criar({ ...cat, nome: 'Vazia' }, 'vazia');
  await criarRegra(db, { categoriaId: 'luz' });
  const dados = await carregarFinancas(db);

  await expect(excluirCategoria(db, 'casa', undefined, dados)).rejects.toThrow('Escolha para qual categoria mover os lançamentos.');
  expect(await r.categorias.obter('casa')).toBeDefined();
  await excluirCategoria(db, 'vazia', undefined, dados);
  expect(await r.categorias.obter('vazia')).toBeUndefined();
});

test('editar regra com confirmação fora de ordem não duplica a ocorrência confirmada', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  const nov = (await pendentes(db, '2026-11-01', '2026-11-30'))[0];
  await confirmarOcorrencia(db, nov);
  await editarRecorrencia(db, r, { valor: 170000 }, (await carregarFinancas(db)).resolvidas, HOJE);

  const regras = await repositoriosFinancas(db).recorrencias.listar();
  const nova = regras.find((x) => x.id !== r.id)!;
  expect(regras.find((x) => x.id === r.id)?.fim).toBe('2026-12-04');
  const lista = await pendentes(db, '2026-10-01', '2026-12-31');
  expect(lista.map((o) => o.id)).toEqual([`rec:${r.id}:2026-10-05`, `rec:${nova.id}:2026-12-05`]);
  expect(lista.map((o) => o.regra.valor)).toEqual([150000, 170000]);
});

test('editar regra encerrada não a revive', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { fim: '2026-11-30' });
  await confirmarOcorrencia(db, (await pendentes(db, '2026-10-01', '2026-10-31'))[0]);
  await editarRecorrencia(db, r, { valor: 170000, inicio: '2026-12-20' }, (await carregarFinancas(db)).resolvidas, HOJE);

  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras).toHaveLength(1);
  expect(regras[0]).toMatchObject({ valor: 170000, fim: '2026-11-30', inicio: '2026-10-05' });
  expect(await pendentes(db, '2026-12-01', '2027-12-31')).toHaveLength(0);
});

test('a regra nova da divisão herda o fim da antiga', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { fim: '2027-02-28' });
  await confirmarOcorrencia(db, (await pendentes(db, '2026-10-01', '2026-10-31'))[0]);
  await editarRecorrencia(db, r, { valor: 170000 }, (await carregarFinancas(db)).resolvidas, HOJE);
  const nova = (await repositoriosFinancas(db).recorrencias.listar()).find((x) => x.id !== r.id)!;
  expect(nova).toMatchObject({ geraDesde: '2026-12-05', fim: '2027-02-28' });
});

test('editar regra para transferência descarta a categoria', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  await editarRecorrencia(db, r, { tipo: 'transferencia', contaDestinoId: 'c2' }, new Set(), HOJE);
  const atual = (await repositoriosFinancas(db).recorrencias.obter(r.id))!;
  expect(atual).toMatchObject({ tipo: 'transferencia', contaDestinoId: 'c2' });
  expect(atual.categoriaId).toBeUndefined();
});

test('reativar regra que tinha fim mantém o fim', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { fim: '2027-03-31' });
  await pausarRecorrencia(db, r, '2026-10-01');
  await reativarRecorrencia(db, (await repositoriosFinancas(db).recorrencias.obter(r.id))!, HOJE);
  const regras = await repositoriosFinancas(db).recorrencias.listar();
  expect(regras.find((x) => x.id === r.id)?.fim).toBe('2026-09-30');
  expect(regras.find((x) => x.id !== r.id)?.fim).toBe('2027-03-31');
  expect((await pendentes(db, '2026-12-01', '2027-12-31')).map((o) => o.data)).toEqual(['2027-01-05', '2027-02-05', '2027-03-05']);
});

test('excluir categoria movendo para ela mesma ou para uma subcategoria é recusado', async () => {
  const db = await bancoPronto();
  const r = repositoriosFinancas(db);
  const cat = { natureza: 'despesa' as const, cor: '#000', ordem: 0, arquivada: false };
  await r.categorias.criar({ ...cat, nome: 'Casa' }, 'casa');
  await r.categorias.criar({ ...cat, nome: 'Luz', paiId: 'casa' }, 'luz');
  await criarRegra(db, { categoriaId: 'casa' });
  const dados = await carregarFinancas(db);
  for (const destino of ['casa', 'luz']) {
    await expect(excluirCategoria(db, 'casa', destino, dados)).rejects.toThrow('Escolha uma categoria de destino fora da que será excluída.');
  }
  expect(await r.categorias.obter('luz')).toBeDefined();
});

test('reativar não estende o fim que vinha antes da pausa', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db, { inicio: '2026-08-20', geraDesde: '2026-08-20', fim: '2026-09-15' });
  await pausarRecorrencia(db, r, '2026-10-01');
  await reativarRecorrencia(db, (await repositoriosFinancas(db).recorrencias.obter(r.id))!, HOJE);
  expect((await repositoriosFinancas(db).recorrencias.obter(r.id))?.fim).toBe('2026-09-15');
  expect((await pendentes(db, '2026-08-01', '2027-12-31')).map((o) => o.data)).toEqual(['2026-08-20']);
});

test('ocorrência atrasada de mês anterior continua na regra antiga ao editar', async () => {
  const db = await bancoPronto();
  const r = await criarRegra(db);
  await confirmarOcorrencia(db, (await pendentes(db, '2026-10-01', '2026-10-31'))[0]);
  await editarRecorrencia(db, r, { valor: 170000 }, (await carregarFinancas(db)).resolvidas, HOJE);
  const lista = await pendentes(db, '2026-10-01', '2026-12-31');
  expect(lista.map((o) => [o.data, o.regra.valor])).toEqual([
    ['2026-11-05', 150000],
    ['2026-12-05', 170000],
  ]);
});
