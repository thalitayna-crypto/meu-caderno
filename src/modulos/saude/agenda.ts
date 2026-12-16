import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { momento } from '../calendario/regras';
import type { Medico } from './modelo';
import { nomeDoEvento } from './regras';
import { repositorioSaude } from './repositorios';

/** Consultas, exames e retornos agendados aparecem no Calendário e na tela Hoje. */
export const fonteSaude: FonteDeAgenda = {
  modulo: 'saude',
  async itens(inicio, fim, db) {
    const todos = await repositorioSaude(db).listar();
    const medicos = todos.filter((i): i is Medico => i.tipo === 'medico');
    const itens: ItemDeAgenda[] = [];
    for (const e of todos) {
      if (e.tipo !== 'evento' || e.status !== 'agendado' || e.dia < inicio || e.dia > fim) continue;
      itens.push({
        chave: `saude:evento:${e.id}`, modulo: 'saude', titulo: nomeDoEvento(e, medicos),
        inicio: e.hora ? momento(e.dia, e.hora) : e.dia, diaInteiro: !e.hora,
        origem: { tabela: 'saude', id: e.id }, rota: `/saude/consulta/${e.id}`,
      });
    }
    return itens.sort((a, b) => a.inicio.localeCompare(b.inicio));
  },
};
