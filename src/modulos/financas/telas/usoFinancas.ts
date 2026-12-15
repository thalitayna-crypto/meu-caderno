import { useEffect } from 'react';
import { useApp, useConsulta } from '../../../estado';
import type { Banco } from '../../../nucleo/banco/banco';
import { garantirCategoriasIniciais } from '../nucleo/categoriasIniciais';
import { migrarCoresAntigas } from '../nucleo/coresAntigas';
import { carregarFinancas, type DadosFinancas } from '../nucleo/dados';

// Uma única chamada por banco, mesmo com várias telas montadas ao mesmo tempo.
const garantidas = new WeakMap<Banco, Promise<void>>();

function garantirUmaVez(db: Banco) {
  if (!garantidas.has(db)) garantidas.set(db, garantirCategoriasIniciais(db).then(() => migrarCoresAntigas(db)).then(() => undefined).catch((e) => console.error(e)));
}

/** Todos os dados de Finanças, atualizados sozinhos. Cria as categorias iniciais e repinta as cores antigas fora da consulta (grava). */
export function useDadosFinancas(): DadosFinancas | undefined {
  const { db } = useApp();
  useEffect(() => garantirUmaVez(db), [db]);
  return useConsulta(() => carregarFinancas(db), [db]);
}
