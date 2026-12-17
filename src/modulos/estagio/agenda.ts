import type { FonteDeAgenda, ItemDeAgenda } from '../../nucleo/agenda';
import { hojeISO } from '../../nucleo/datas';
import { momento } from '../calendario/regras';
import type { RegistroBase } from '../../nucleo/banco/tipos';
import { type ConfigEstagio, type DiaDeEstagio, type Documento, ESTAGIOS, ID_CONFIG, type Portal, type Relatorio } from './modelo';
import { diasDeEstagio, fimPrevisto, prazoDoRelatorio } from './regras';
import { repositorioEstagio } from './repositorios';

const somarHoras = (hora: string, h: number) => {
  const [a, b] = hora.split(':').map(Number);
  const t = Math.min(23 * 60 + 59, a * 60 + b + Math.round(h * 60));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Dias de estágio, prazos de documentos e a entrega do relatório vão para o Calendário (a aula obrigatória vem pela Faculdade). */
export const fonteEstagio: FonteDeAgenda = {
  modulo: 'estagio',
  async itens(inicio, fim, db) {
    const todos = await repositorioEstagio(db).listar();
    const cfg = todos.find((i) => i.id === ID_CONFIG) as ConfigEstagio | undefined;
    if (!cfg) return [];
    const dias = todos.filter((i): i is DiaDeEstagio & RegistroBase => i.tipo === 'dia' && i.estagio === cfg.estagio);
    const termino = fimPrevisto(cfg, dias, hojeISO());
    const titulo = `${ESTAGIOS[cfg.estagio].nome} · ${ESTAGIOS[cfg.estagio].foco}`;
    const itens: ItemDeAgenda[] = [];
    const datas = new Set(diasDeEstagio(cfg, inicio, fim, termino));
    for (const d of dias) if (d.dia >= inicio && d.dia <= fim) datas.add(d.dia);
    for (const dia of datas) {
      const reg = dias.find((d) => d.dia === dia);
      const entrada = reg?.entrada ?? cfg.horaEntrada;
      const saida = reg?.saida ?? (entrada ? somarHoras(entrada, cfg.horasPorDia) : undefined);
      itens.push({
        chave: `estagio:dia:${dia}`, modulo: 'estagio', titulo,
        inicio: entrada ? momento(dia, entrada) : dia, fim: entrada && saida ? momento(dia, saida) : undefined, diaInteiro: !entrada,
        origem: { tabela: 'estagio', id: reg?.id ?? ID_CONFIG }, rota: '/estagio/agenda',
      });
    }
    for (const i of todos) {
      if (i.tipo !== 'documento' || i.estagio !== cfg.estagio || !i.prazo || i.prazo < inicio || i.prazo > fim) continue;
      const d = i as Documento & { id: string };
      if (d.status === 'concluido' || d.status === 'nao-se-aplica') continue;
      itens.push({ chave: `estagio:doc:${d.id}`, modulo: 'estagio', titulo: `Prazo: ${d.nome}`, inicio: d.prazo!, diaInteiro: true, origem: { tabela: 'estagio', id: d.id }, rota: '/estagio/documentos' });
    }
    const rel = todos.find((i) => i.tipo === 'relatorio' && i.estagio === cfg.estagio) as Relatorio | undefined;
    const prazo = prazoDoRelatorio(cfg, termino);
    if (prazo && !rel?.entregue && prazo >= inicio && prazo <= fim) {
      itens.push({ chave: `estagio:relatorio:${cfg.estagio}`, modulo: 'estagio', titulo: `Entrega do relatório do ${ESTAGIOS[cfg.estagio].nome}`, inicio: prazo, diaInteiro: true, origem: { tabela: 'estagio', id: `relatorio-${cfg.estagio}` }, rota: '/estagio/relatorio' });
    }
    const portal = todos.find((i) => i.tipo === 'portal' && i.estagio === cfg.estagio) as Portal | undefined;
    if (portal?.prazoEnvioTce && !portal.feitos.includes('e2') && portal.prazoEnvioTce >= inicio && portal.prazoEnvioTce <= fim) {
      itens.push({ chave: `estagio:tce:${cfg.estagio}`, modulo: 'estagio', titulo: 'Enviar o TCE assinado no portal', inicio: portal.prazoEnvioTce, diaInteiro: true, origem: { tabela: 'estagio', id: `portal-${cfg.estagio}` }, rota: '/estagio/portal' });
    }
    return itens.sort((a, b) => a.inicio.localeCompare(b.inicio));
  },
};
