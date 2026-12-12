import { criarBanco } from '../../../src/nucleo/banco/banco';
import { lerPreferencias, salvarPreferencias } from '../../../src/nucleo/banco/preferencias';

test('banco vazio devolve as preferências padrão', async () => {
  const p = await lerPreferencias(criarBanco('pref-1'));
  expect(p.id).toBe('preferencias');
  expect(p.primeiroDia).toBe('segunda');
  expect(p.areasOcultas).toEqual([]);
  expect(p.nome).toBeUndefined();
});

test('preferências persistem ao fechar e reabrir', async () => {
  const db = criarBanco('pref-2');
  await salvarPreferencias(db, { nome: 'Ana', primeiroDia: 'domingo' });
  db.close();
  const reaberto = criarBanco('pref-2');
  const p = await lerPreferencias(reaberto);
  expect(p.nome).toBe('Ana');
  expect(p.primeiroDia).toBe('domingo');
});
