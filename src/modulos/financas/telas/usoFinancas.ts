import { useEffect } from 'react';
import { useApp, useConsulta } from '../../../estado';
import type { Banco } from '../../../nucleo/banco/banco';
import { garantirCategoriasIniciais } from '../nucleo/categoriasIniciais';
import { TROCA_DE_CORES, migrarCoresAntigas } from '../nucleo/coresAntigas';
import { carregarFinancas, type DadosFinancas } from '../nucleo/dados';

// Uma única chamada por banco, mesmo com várias telas montadas ao mesmo tempo.
const garantidas = new WeakMap<Banco, Promise<void>>();

function garantirUmaVez(db: Banco) {
  if (!garantidas.has(db)) garantidas.set(db, garantirCategoriasIniciais(db).then(() => migrarCoresAntigas(db)).then(() => undefined).catch((e) => console.error(e)));
}

// Repintura em andamento por banco: várias telas abertas não repintam ao mesmo tempo.
const repintando = new WeakMap<Banco, Promise<unknown>>();

function repintar(db: Banco) {
  if (repintando.has(db)) return;
  const feito = migrarCoresAntigas(db).catch((e) => console.error(e)).finally(() => repintando.delete(db));
  repintando.set(db, feito);
}

/**
 * Todos os dados de Finanças, atualizados sozinhos. Cria as categorias iniciais e repinta as cores antigas fora da consulta (grava).
 * Também repinta quando uma cor antiga volta, como a cópia de um aparelho que ainda não atualizou chegando pela sincronização.
 */
export function useDadosFinancas(): DadosFinancas | undefined {
  const { db } = useApp();
  useEffect(() => garantirUmaVez(db), [db]);
  const dados = useConsulta(() => carregarFinancas(db), [db]);
  const temCorAntiga = !!dados?.categorias.some((c) => TROCA_DE_CORES[c.cor.toUpperCase()]);
  useEffect(() => { if (temCorAntiga) repintar(db); }, [db, temCorAntiga, dados]);
  return dados;
}
