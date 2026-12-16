import { useApp, useConsulta } from '../../../estado';
import { CHECKLIST_PADRAO, type Evento, ID_PLANO, type ItemSaude, type Medico, type Plano, PLANO_PADRAO, type Rotina } from '../modelo';
import { repositorioSaude } from '../repositorios';

export interface DadosSaude {
  medicos: Medico[];
  eventos: Evento[];
  rotinas: Rotina[];
  /** Sempre existe (com o padrão quando ainda não foi salvo). */
  plano: Pick<Plano, 'nome' | 'carteirinha' | 'unidades' | 'observacoes' | 'checklistPadrao'>;
}

const doTipo = <T extends ItemSaude['tipo']>(itens: ItemSaude[], tipo: T) => itens.filter((i): i is Extract<ItemSaude, { tipo: T }> => i.tipo === tipo);

export function useDadosSaude(): DadosSaude | undefined {
  const { db } = useApp();
  return useConsulta(async () => {
    const itens = await repositorioSaude(db).listar();
    const plano = doTipo(itens, 'plano').find((p) => p.id === ID_PLANO);
    return {
      medicos: doTipo(itens, 'medico').sort((a, b) => Number(b.confianca) - Number(a.confianca) || a.nome.localeCompare(b.nome, 'pt-BR')),
      eventos: doTipo(itens, 'evento').sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? '99').localeCompare(b.hora ?? '99')),
      rotinas: doTipo(itens, 'rotina').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      plano: plano ?? { nome: PLANO_PADRAO, checklistPadrao: CHECKLIST_PADRAO },
    };
  }, [db]);
}

export const medicoDe = (d: DadosSaude, id?: string) => d.medicos.find((m) => m.id === id);
