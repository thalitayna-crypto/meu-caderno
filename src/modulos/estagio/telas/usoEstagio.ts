import { useApp, useConsulta } from '../../../estado';
import type { RegistroBase } from '../../../nucleo/banco/tipos';
import type { DiaISO } from '../../../nucleo/datas';
import { aulasNoIntervalo } from '../../faculdade/regras';
import { lerSemestre, repositoriosFaculdade } from '../../faculdade/repositorios';
import { type Anotacao, type ConfigEstagio, type DiaDeEstagio, type Documento, ID_CONFIG, type ItemEstagio, type Portal, type Relatorio } from '../modelo';
import { repositorioEstagio } from '../repositorios';

type Com<T> = T & RegistroBase;
export interface DadosDoEstagio {
  cfg?: Com<ConfigEstagio>;
  docs: Com<Documento>[];
  dias: Com<DiaDeEstagio>[];
  notas: Com<Anotacao>[];
  relatorio?: Com<Relatorio>;
  portal?: Com<Portal>;
  /** Aulas da Faculdade por dia (nomes), para avisar quando caem num dia de estágio. */
  aulasDo: (dia: DiaISO) => string[];
}

const doTipo = <T extends ItemEstagio['tipo']>(itens: ItemEstagio[], tipo: T) => itens.filter((i): i is Extract<ItemEstagio, { tipo: T }> => i.tipo === tipo);

export function useDadosEstagio(): DadosDoEstagio | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const itens = await repositorioEstagio(db).listar();
    const cfg = itens.find((i) => i.id === ID_CONFIG) as Com<ConfigEstagio> | undefined;
    const e = cfg?.estagio;
    const disciplinas = (await repositoriosFaculdade(db).disciplinas.listar()).filter((d) => !d.arquivada);
    const semestre = await lerSemestre(db);
    return {
      cfg,
      docs: doTipo(itens, 'documento').filter((d) => d.estagio === e).sort((a, b) => a.ordem - b.ordem),
      dias: doTipo(itens, 'dia').filter((d) => d.estagio === e).sort((a, b) => a.dia.localeCompare(b.dia)),
      notas: doTipo(itens, 'nota').filter((d) => d.estagio === e).sort((a, b) => b.dia.localeCompare(a.dia) || b.criadoEm.localeCompare(a.criadoEm)),
      relatorio: doTipo(itens, 'relatorio').find((r) => r.estagio === e),
      portal: doTipo(itens, 'portal').find((r) => r.estagio === e),
      aulasDo: (dia: DiaISO) => disciplinas.filter((d) => aulasNoIntervalo(d, dia, dia, semestre).length).map((d) => d.nome),
    };
  }, [db]);
}
