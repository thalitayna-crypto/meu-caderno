import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { repositorioCompromissos } from './repositorio';
import { momento, ocorrencias } from './regras';

/** Cada ocorrência de cada compromisso no intervalo, calculada a cada consulta (nada é copiado). */
export const fonteCalendario: FonteDeAgenda = {
  modulo: 'calendario',
  async itens(inicio, fim, db) {
    const itens: ItemDeAgenda[] = [];
    for (const c of await repositorioCompromissos(db).listar()) {
      for (const dia of ocorrencias(c, inicio, fim)) {
        itens.push({
          chave: `calendario:${c.id}:${dia}`,
          modulo: 'calendario',
          titulo: c.titulo,
          inicio: c.hora ? momento(dia, c.hora) : dia,
          ...(c.hora && c.horaFim ? { fim: momento(dia, c.horaFim) } : {}),
          diaInteiro: !c.hora,
          origem: { tabela: 'compromissos', id: c.id },
        });
      }
    }
    return itens;
  },
};
