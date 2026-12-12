import { criarBanco, obterAparelhoId, lerMeta } from '../../../src/nucleo/banco/banco';
import { criarRepositorio } from '../../../src/nucleo/banco/repositorio';
import { proximoCarimbo } from '../../../src/nucleo/banco/relogio';
import type { RegistroBase } from '../../../src/nucleo/banco/tipos';

interface Nota extends RegistroBase { texto: string }

let n = 0;
const novoBanco = () => criarBanco(`teste-repo-${++n}`);

test('criar preenche os campos base', async () => {
  const db = novoBanco();
  const repo = criarRepositorio<Nota>(db, 'preferencias');
  const nota = await repo.criar({ texto: 'oi' });
  expect(nota.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(nota.criadoEm).toBe(nota.atualizadoEm);
  expect(nota.aparelho).toBe(await obterAparelhoId(db));
  expect(await repo.obter(nota.id)).toEqual(nota);
});

test('atualizar muda atualizadoEm e o conteúdo', async () => {
  const db = novoBanco();
  const repo = criarRepositorio<Nota>(db, 'preferencias');
  const nota = await repo.criar({ texto: 'oi' });
  const nova = await repo.atualizar(nota.id, { texto: 'tchau' });
  expect(nova.texto).toBe('tchau');
  expect(nova.atualizadoEm > nota.atualizadoEm).toBe(true);
});

test('excluir vira lápide escondida', async () => {
  const db = novoBanco();
  const repo = criarRepositorio<Nota>(db, 'preferencias');
  const nota = await repo.criar({ texto: 'oi' });
  await repo.excluir(nota.id);
  expect(await repo.listar()).toEqual([]);
  expect(await repo.obter(nota.id)).toBeUndefined();
  const bruto = await db.table('preferencias').get(nota.id);
  expect(bruto.excluidoEm).toBeTruthy();
});

test('escrever marca pendente e avisa o app', async () => {
  const db = novoBanco();
  const repo = criarRepositorio<Nota>(db, 'preferencias');
  const ouvinte = vi.fn();
  window.addEventListener('meu-caderno:alterado', ouvinte);
  await repo.criar({ texto: 'oi' });
  window.removeEventListener('meu-caderno:alterado', ouvinte);
  expect(await lerMeta(db, 'pendente')).toBe(true);
  expect(ouvinte).toHaveBeenCalled();
});

test('edição depois de um aparelho adiantado ainda vence', async () => {
  const db = novoBanco();
  const repo = criarRepositorio<Nota>(db, 'preferencias');
  const nota = await repo.criar({ texto: 'oi' });
  await db.table('preferencias').put({ ...nota, atualizadoEm: '2030-01-01T00:00:00.000Z' });
  const nova = await repo.atualizar(nota.id, { texto: 'depois' });
  expect(nova.atualizadoEm).toBe('2030-01-01T00:00:00.001Z');
});

test('proximoCarimbo usa o relógio quando ele está à frente', () => {
  const agora = new Date('2026-12-12T10:00:00.000Z');
  expect(proximoCarimbo(undefined, agora)).toBe('2026-12-12T10:00:00.000Z');
  expect(proximoCarimbo('2026-12-12T09:00:00.000Z', agora)).toBe('2026-12-12T10:00:00.000Z');
  expect(proximoCarimbo('2026-12-12T10:00:00.000Z', agora)).toBe('2026-12-12T10:00:00.001Z');
});
