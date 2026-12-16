import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { NOME_DO_PRAZO, type Producao } from './modelo';
import { repositorioAcademico } from './repositorios';

const nomeDe = (p: Producao) => p.evento || p.titulo;

/** Prazos em aberto e pagamentos pendentes dos trabalhos que não foram encerrados. */
export const fonteAcademica: FonteDeAgenda = {
  modulo: 'academica',
  async itens(inicio, fim, db) {
    const itens: ItemDeAgenda[] = [];
    for (const p of await repositorioAcademico(db).listar()) {
      if (p.tipo !== 'producao' || p.status === 'rejeitado' || p.status === 'desistiu') continue;
      const comum = { modulo: 'academica' as const, origem: { tabela: 'academico', id: p.id }, rota: `/academica/producao/${p.id}`, diaInteiro: true };
      for (const x of p.prazos) {
        if (x.feito || x.dia < inicio || x.dia > fim) continue;
        const titulo = x.tipo === 'evento' ? `Evento: ${nomeDe(p)}` : `${x.rotulo || NOME_DO_PRAZO[x.tipo]}: ${p.titulo}`;
        itens.push({ ...comum, chave: `academica:prazo:${p.id}:${x.id}`, titulo, inicio: x.dia });
      }
      for (const c of p.custos) {
        if (c.situacao !== 'pendente' || !c.vencimento || c.vencimento < inicio || c.vencimento > fim) continue;
        itens.push({ ...comum, chave: `academica:custo:${p.id}:${c.id}`, titulo: `Pagar ${c.descricao.toLowerCase()}: ${nomeDe(p)}`, inicio: c.vencimento });
      }
    }
    return itens;
  },
};
