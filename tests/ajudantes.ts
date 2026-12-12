import { criarBanco, gravarMeta } from '../src/nucleo/banco/banco';

let n = 0;
/** Banco novo de quem já passou pela tela de boas-vindas. */
export async function bancoPronto(prefixo = 'teste') {
  const db = criarBanco(`${prefixo}-${++n}-${Math.random().toString(36).slice(2)}`);
  await gravarMeta(db, 'boasVindasVista', true);
  return db;
}
