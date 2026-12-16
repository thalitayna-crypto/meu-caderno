import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { momento } from '../calendario/regras';
import { repositorioItens } from './repositorios';

/** Eventos da escola, demandas com prazo e lembretes para os pais ainda não comunicados. */
export const fonteTrabalho: FonteDeAgenda = {
  modulo: 'trabalho',
  async itens(inicio, fim, db) {
    const itens: ItemDeAgenda[] = [];
    for (const i of await repositorioItens(db).listar()) {
      const comum = { modulo: 'trabalho' as const, origem: { tabela: 'trabalhoItens', id: i.id } };
      if (i.tipo === 'evento' && i.dia >= inicio && i.dia <= fim) {
        itens.push({
          ...comum, chave: `trabalho:evento:${i.id}`, titulo: `Escola: ${i.titulo}`,
          inicio: i.hora ? momento(i.dia, i.hora) : i.dia, fim: i.hora && i.horaFim ? momento(i.dia, i.horaFim) : undefined,
          diaInteiro: !i.hora, rota: '/trabalho/calendario',
        });
      } else if (i.tipo === 'tarefa' && i.dia && i.status !== 'feito' && i.dia >= inicio && i.dia <= fim) {
        itens.push({ ...comum, chave: `trabalho:tarefa:${i.id}`, titulo: `${i.relatorio ? 'Prazo de relatório' : 'Demanda'}: ${i.titulo}`, inicio: i.dia, diaInteiro: true, rota: '/trabalho/demandas' });
      } else if (i.tipo === 'lembrete' && !i.comunicado && i.dia >= inicio && i.dia <= fim) {
        itens.push({ ...comum, chave: `trabalho:lembrete:${i.id}`, titulo: `Avisar os pais: ${i.texto}`, inicio: i.dia, diaInteiro: true, rota: '/trabalho/pais' });
      }
    }
    return itens;
  },
};
