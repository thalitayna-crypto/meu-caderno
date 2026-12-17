import Dexie, { type Table } from 'dexie';
import type { Compromisso } from '../../modulos/calendario/modelo';
import type { Avaliacao, Disciplina, Ideia, Semestre } from '../../modulos/faculdade/modelo';
import type { ItemTrabalho } from '../../modulos/trabalho/modelo';
import type { ItemAcademico } from '../../modulos/academica/modelo';
import type { ItemEstudo } from '../../modulos/estudos/modelo';
import type { ItemSaude } from '../../modulos/saude/modelo';
import type { ItemEstagio } from '../../modulos/estagio/modelo';
import type { Categoria, Conta, Movimentacao, Recorrencia } from '../../modulos/financas/nucleo/modelo';
import type { RegistroBase } from './tipos';

/** Tabelas cujos registros vão para o Dropbox e para o backup. Cada etapa adiciona as suas aqui. */
export const TABELAS_SINCRONIZAVEIS: readonly string[] = ['preferencias', 'contas', 'categorias', 'movimentacoes', 'recorrencias', 'compromissos', 'disciplinas', 'avaliacoes', 'semestres', 'ideias', 'trabalhoFichas', 'trabalhoItens', 'academico', 'estudos', 'saude', 'estagio'];

export interface ItemMeta {
  chave: string;
  valor: unknown;
}

/**
 * Banco local (IndexedDB). Para adicionar tabelas numa etapa futura, crie um novo
 * `this.version(n).stores({...})` com TODAS as tabelas anteriores mais as novas.
 */
export class Banco extends Dexie {
  preferencias!: Table<RegistroBase, string>;
  contas!: Table<Conta, string>;
  categorias!: Table<Categoria, string>;
  movimentacoes!: Table<Movimentacao, string>;
  recorrencias!: Table<Recorrencia, string>;
  compromissos!: Table<Compromisso, string>;
  disciplinas!: Table<Disciplina, string>;
  avaliacoes!: Table<Avaliacao, string>;
  semestres!: Table<Semestre, string>;
  ideias!: Table<Ideia, string>;
  trabalhoFichas!: Table<RegistroBase, string>;
  trabalhoItens!: Table<ItemTrabalho, string>;
  academico!: Table<ItemAcademico, string>;
  estudos!: Table<ItemEstudo, string>;
  saude!: Table<ItemSaude, string>;
  estagio!: Table<ItemEstagio, string>;
  /** Dados só deste aparelho (não sincronizam): id do aparelho, credencial do Dropbox etc. */
  meta!: Table<ItemMeta, string>;

  constructor(nome = 'meu-caderno') {
    super(nome);
    this.version(1).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
    });
    this.version(2).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
    });
    this.version(3).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
    });
    this.version(4).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
    });
    this.version(5).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
    });
    this.version(6).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
      trabalhoFichas: 'id, atualizadoEm',
      trabalhoItens: 'id, atualizadoEm, tipo',
    });
    this.version(7).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
      trabalhoFichas: 'id, atualizadoEm',
      trabalhoItens: 'id, atualizadoEm, tipo',
      academico: 'id, atualizadoEm, tipo',
    });
    this.version(8).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
      trabalhoFichas: 'id, atualizadoEm',
      trabalhoItens: 'id, atualizadoEm, tipo',
      academico: 'id, atualizadoEm, tipo',
      estudos: 'id, atualizadoEm, tipo',
    });
    this.version(9).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
      trabalhoFichas: 'id, atualizadoEm',
      trabalhoItens: 'id, atualizadoEm, tipo',
      academico: 'id, atualizadoEm, tipo',
      estudos: 'id, atualizadoEm, tipo',
      saude: 'id, atualizadoEm, tipo',
    });
    this.version(10).stores({
      preferencias: 'id, atualizadoEm',
      meta: 'chave',
      contas: 'id, atualizadoEm',
      categorias: 'id, atualizadoEm',
      movimentacoes: 'id, atualizadoEm, data',
      recorrencias: 'id, atualizadoEm',
      compromissos: 'id, atualizadoEm, dia',
      disciplinas: 'id, atualizadoEm',
      avaliacoes: 'id, atualizadoEm, disciplinaId, data',
      semestres: 'id, atualizadoEm',
      ideias: 'id, atualizadoEm',
      trabalhoFichas: 'id, atualizadoEm',
      trabalhoItens: 'id, atualizadoEm, tipo',
      academico: 'id, atualizadoEm, tipo',
      estudos: 'id, atualizadoEm, tipo',
      saude: 'id, atualizadoEm, tipo',
      estagio: 'id, atualizadoEm, tipo',
    });
  }
}

export function criarBanco(nome?: string): Banco {
  return new Banco(nome);
}

/** Instância usada pelo app. */
export const banco = criarBanco();

export async function lerMeta<T = unknown>(db: Banco, chave: string): Promise<T | undefined> {
  return (await db.meta.get(chave))?.valor as T | undefined;
}

export async function gravarMeta(db: Banco, chave: string, valor: unknown): Promise<void> {
  await db.meta.put({ chave, valor });
}

export async function apagarMeta(db: Banco, chave: string): Promise<void> {
  await db.meta.delete(chave);
}

export async function obterAparelhoId(db: Banco): Promise<string> {
  const existente = await lerMeta<string>(db, 'aparelhoId');
  if (existente) return existente;
  const novo = crypto.randomUUID();
  await gravarMeta(db, 'aparelhoId', novo);
  return novo;
}

export const EVENTO_ALTERADO = 'meu-caderno:alterado';
