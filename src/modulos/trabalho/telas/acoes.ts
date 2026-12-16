import type { Banco } from '../../../nucleo/banco/banco';
import { hojeISO } from '../../../nucleo/datas';
import type { Demanda, LembretePais, Material } from '../modelo';
import { repositorioItens } from '../repositorios';

export const alternarDemanda = (db: Banco, d: Demanda) => repositorioItens(db).atualizar(d.id, { status: d.status === 'feito' ? 'a-fazer' : 'feito' });
export const alternarLembrete = (db: Banco, l: LembretePais) =>
  repositorioItens(db).atualizar(l.id, { comunicado: !l.comunicado, comunicadoEm: l.comunicado ? undefined : hojeISO() });
export const alternarMaterial = (db: Banco, m: Material) => repositorioItens(db).atualizar(m.id, { resolvido: !m.resolvido });
