import { garantirCategoriasIniciais } from '../../../src/modulos/financas/nucleo/categoriasIniciais';
import { migrarCoresAntigas } from '../../../src/modulos/financas/nucleo/coresAntigas';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import { apagarMeta, lerMeta } from '../../../src/nucleo/banco/banco';
import { bancoPronto } from '../../ajudantes';

async function comCategoria(cor: string) {
  const db = await bancoPronto();
  const { categorias } = repositoriosFinancas(db);
  const c = await categorias.criar({ nome: 'Teste', natureza: 'despesa', cor, ordem: 0, arquivada: false });
  return { db, categorias, id: c.id };
}

test('troca as cores padrão antigas pelas novas', async () => {
  const { db, categorias, id } = await comCategoria('#E46F8E');
  const outra = await categorias.criar({ nome: 'Outra', natureza: 'despesa', cor: '#7A1F3D', ordem: 1, arquivada: false });
  expect(await migrarCoresAntigas(db)).toBe(2);
  expect((await categorias.obter(id))!.cor).toBe('#3F6E9E');
  expect((await categorias.obter(outra.id))!.cor).toBe('#8E1825');
});

test('aceita o hex em minúsculas do seletor de cor', async () => {
  const { db, categorias, id } = await comCategoria('#e46f8e');
  await migrarCoresAntigas(db);
  expect((await categorias.obter(id))!.cor).toBe('#3F6E9E');
});

test('não toca em cor escolhida à mão', async () => {
  const { db, categorias, id } = await comCategoria('#123456');
  expect(await migrarCoresAntigas(db)).toBe(0);
  expect((await categorias.obter(id))!.cor).toBe('#123456');
});

test('rodar de novo não muda nada nem marca sincronização', async () => {
  const { db, categorias, id } = await comCategoria('#E46F8E');
  await migrarCoresAntigas(db);
  const depois = await categorias.obter(id);
  await apagarMeta(db, 'pendente');
  expect(await migrarCoresAntigas(db)).toBe(0);
  expect((await categorias.obter(id))!.atualizadoEm).toBe(depois!.atualizadoEm);
  expect(await lerMeta(db, 'pendente')).toBeFalsy();
});

test('categoria inicial nunca editada é repintada sem ganhar carimbo novo', async () => {
  const db = await bancoPronto();
  const { categorias } = repositoriosFinancas(db);
  await db.table('categorias').put({
    id: 'cat:lazer', nome: 'Lazer', natureza: 'despesa', cor: '#F2A3B8', ordem: 0, arquivada: false,
    criadoEm: '1970-01-01T00:00:00.000Z', atualizadoEm: '1970-01-01T00:00:00.000Z', aparelho: 'a',
  });
  expect(await migrarCoresAntigas(db)).toBe(1);
  const lazer = await categorias.obter('cat:lazer');
  expect(lazer!.cor).toBe('#AD6B7D');
  expect(lazer!.atualizadoEm).toBe('1970-01-01T00:00:00.000Z');
});

test('categorias iniciais novas já nascem com as cores novas', async () => {
  const db = await bancoPronto();
  await garantirCategoriasIniciais(db);
  const { categorias } = repositoriosFinancas(db);
  expect((await categorias.obter('cat:moradia'))!.cor).toBe('#8E1825');
  expect((await categorias.obter('cat:alimentacao'))!.cor).toBe('#3F6E9E');
});

test('categoria já editada é repintada sem ganhar carimbo novo nem marcar sincronização', async () => {
  const { db, categorias, id } = await comCategoria('#E46F8E');
  const antes = await categorias.obter(id);
  await apagarMeta(db, 'pendente');
  await migrarCoresAntigas(db);
  const depois = await categorias.obter(id);
  expect(depois!.cor).toBe('#3F6E9E');
  expect(depois!.atualizadoEm).toBe(antes!.atualizadoEm);
  expect(await lerMeta(db, 'pendente')).toBeFalsy();
});
