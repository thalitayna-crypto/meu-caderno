import { type Banco, EVENTO_ALTERADO, gravarMeta, obterAparelhoId } from './banco';
import { proximoCarimbo } from './relogio';
import type { RegistroBase } from './tipos';

type Dados<T> = Omit<T, keyof RegistroBase>;

export interface Repositorio<T extends RegistroBase> {
  criar(dados: Dados<T>, id?: string): Promise<T>;
  obter(id: string): Promise<T | undefined>;
  listar(): Promise<T[]>;
  atualizar(id: string, mudancas: Partial<Dados<T>>): Promise<T>;
  excluir(id: string): Promise<void>;
}

/** Marca que há mudanças para sincronizar e avisa a tela. */
export async function registrarAlteracao(db: Banco): Promise<void> {
  await gravarMeta(db, 'pendente', true);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_ALTERADO));
}

/** CRUD genérico com lápides. Os módulos usam isto, nunca o Dexie diretamente. */
export function criarRepositorio<T extends RegistroBase>(db: Banco, tabela: string): Repositorio<T> {
  const t = () => db.table<T, string>(tabela);
  const vivo = (r: T | undefined) => (r && !r.excluidoEm ? r : undefined);

  return {
    async criar(dados, id) {
      // Com id fixo, pode existir uma lápide: o carimbo novo precisa ficar depois dela.
      const anterior = id ? await t().get(id) : undefined;
      const agora = proximoCarimbo(anterior?.atualizadoEm);
      const registro = { ...dados, id: id ?? crypto.randomUUID(), criadoEm: agora, atualizadoEm: agora, aparelho: await obterAparelhoId(db) } as T;
      await t().put(registro);
      await registrarAlteracao(db);
      return registro;
    },
    async obter(id) {
      return vivo(await t().get(id));
    },
    async listar() {
      return (await t().toArray()).filter((r) => !r.excluidoEm);
    },
    async atualizar(id, mudancas) {
      const atual = await t().get(id);
      if (!atual || atual.excluidoEm) throw new Error(`Registro não encontrado: ${id}`);
      const registro = { ...atual, ...mudancas, atualizadoEm: proximoCarimbo(atual.atualizadoEm), aparelho: await obterAparelhoId(db) } as T;
      await t().put(registro);
      await registrarAlteracao(db);
      return registro;
    },
    async excluir(id) {
      const atual = await t().get(id);
      if (!atual || atual.excluidoEm) return;
      const carimbo = proximoCarimbo(atual.atualizadoEm);
      await t().put({ ...atual, excluidoEm: carimbo, atualizadoEm: carimbo, aparelho: await obterAparelhoId(db) } as T);
      await registrarAlteracao(db);
    },
  };
}
