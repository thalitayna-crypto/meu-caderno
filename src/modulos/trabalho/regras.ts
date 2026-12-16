import { type DiaISO, diasEntre, somarDias } from '../../nucleo/datas';
import type { Cargo, Demanda, ItemTrabalho, LembretePais, PerfilTrabalho, RegistroDoDia, Setor, Turno } from './modelo';

const diaDaSemana = (dia: DiaISO) => new Date(`${dia}T12:00:00Z`).getUTCDay();

export function ehDiaDeTrabalho(p: Pick<PerfilTrabalho, 'dias'>, dia: DiaISO): boolean {
  return p.dias.includes(diaDaSemana(dia));
}

export function horarioPadrao(turno: Turno): { entrada: string; saida: string } {
  if (turno === 'manha') return { entrada: '07:30', saida: '12:00' };
  if (turno === 'integral') return { entrada: '07:30', saida: '17:30' };
  return { entrada: '13:00', saida: '17:30' };
}

export interface Secao { rota: string; nome: string }

/** Abas da área: as comuns e as do cargo; alguns nomes mudam com o setor. */
export function secoesDoCargo(cargo: Cargo, setor: Setor): Secao[] {
  const inicio = [{ rota: '', nome: 'Início' }, { rota: 'calendario', nome: 'Calendário' }];
  const fim = [{ rota: 'diario', nome: 'Diário' }, { rota: 'anotacoes', nome: 'Anotações' }, { rota: 'contatos', nome: 'Contatos' }];
  if (cargo === 'apoio') {
    return [...inicio, { rota: 'demandas', nome: 'Demandas e prazos' }, { rota: 'pais', nome: 'Pais' }, { rota: 'crianca', nome: 'Criança' }, ...fim];
  }
  return [
    ...inicio,
    { rota: 'demandas', nome: 'Demandas da sala' },
    { rota: 'projetos', nome: 'Projetos' },
    { rota: 'ideias', nome: setor === 'infantil' ? 'Brincadeiras e atividades' : 'Atividades e dinâmicas' },
    { rota: 'materiais', nome: 'Materiais' },
    ...fim,
  ];
}

const porDia = (a?: DiaISO, b?: DiaISO) => (a === b ? 0 : !a ? 1 : !b ? -1 : a < b ? -1 : 1);

/** Demandas não feitas: com prazo (por data) primeiro, sem prazo no fim. */
export function demandasAbertas(itens: ItemTrabalho[]): Demanda[] {
  return itens.filter((i): i is Demanda => i.tipo === 'tarefa' && i.status !== 'feito').sort((a, b) => porDia(a.dia, b.dia));
}

/** Lembretes para os pais ainda não comunicados, por dia. */
export function lembretesPendentes(itens: ItemTrabalho[]): LembretePais[] {
  return itens.filter((i): i is LembretePais => i.tipo === 'lembrete' && !i.comunicado).sort((a, b) => porDia(a.dia, b.dia));
}

export interface Aviso { texto: string; tom: 'vermelho' | 'amarelo' | 'azul' | 'lilas'; rota: string }

const emDias = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`);

/** Alertas do início: lembretes de hoje (ou atrasados), demandas atrasadas, prazos até amanhã, eventos da escola até 3 dias. */
export function avisos(itens: ItemTrabalho[], hoje: DiaISO): Aviso[] {
  const lista: Aviso[] = [];
  const lembretes = lembretesPendentes(itens).filter((l) => l.dia <= hoje).length;
  if (lembretes) lista.push({ texto: `Você tem ${lembretes} ${lembretes === 1 ? 'lembrete' : 'lembretes'} para os pais hoje`, tom: 'lilas', rota: 'pais' });
  for (const d of demandasAbertas(itens)) {
    if (!d.dia) continue;
    const n = diasEntre(hoje, d.dia);
    if (n < 0) lista.push({ texto: `Demanda atrasada: ${d.titulo}`, tom: 'vermelho', rota: 'demandas' });
    else if (n <= 1) lista.push({ texto: `${d.relatorio ? 'Prazo de relatório' : 'Prazo'} ${emDias(n)}: ${d.titulo}`, tom: 'amarelo', rota: 'demandas' });
  }
  for (const e of itens) {
    if (e.tipo !== 'evento') continue;
    const n = diasEntre(hoje, e.dia);
    if (n >= 0 && n <= 3) lista.push({ texto: `Evento da escola ${emDias(n)}: ${e.titulo}`, tom: 'azul', rota: 'calendario' });
  }
  return lista;
}

export type ItemDoCalendario = Extract<ItemTrabalho, { tipo: 'evento' | 'tarefa' | 'lembrete' }>;

/** Itens com data no intervalo, por dia, na ordem evento → tarefa → lembrete. */
export function marcasDoMes(itens: ItemTrabalho[], de: DiaISO, ate: DiaISO): Map<DiaISO, ItemDoCalendario[]> {
  const ordem = { evento: 0, tarefa: 1, lembrete: 2 };
  const mapa = new Map<DiaISO, ItemDoCalendario[]>();
  const comData = itens.filter((i): i is ItemDoCalendario => (i.tipo === 'evento' || i.tipo === 'tarefa' || i.tipo === 'lembrete') && Boolean(i.dia));
  for (const i of comData.sort((a, b) => ordem[a.tipo] - ordem[b.tipo])) {
    const dia = i.dia!;
    if (dia < de || dia > ate) continue;
    mapa.set(dia, [...(mapa.get(dia) ?? []), i]);
  }
  return mapa;
}

/** Antes de sair: lembretes até hoje, demandas que vencem até hoje e o registro do dia (se já escrito). */
export function fimDoExpediente(itens: ItemTrabalho[], hoje: DiaISO) {
  return {
    lembretes: lembretesPendentes(itens).filter((l) => l.dia <= hoje),
    demandas: demandasAbertas(itens).filter((d) => d.dia && d.dia <= hoje),
    registroDeHoje: itens.find((i): i is RegistroDoDia => i.tipo === 'registro' && i.dia === hoje),
  };
}

/** Link do WhatsApp para um telefone brasileiro (com ou sem +55). Null se não parece telefone. */
export function linkWhatsApp(telefone?: string): string | null {
  const d = (telefone ?? '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `https://wa.me/55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return `https://wa.me/${d}`;
  return null;
}

/** "Faltam 3 dias", "Amanhã", "Hoje", "Atrasada há 2 dias". */
export function lembreteDePrazo(dia: DiaISO, hoje: DiaISO): string {
  const n = diasEntre(hoje, dia);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  if (n > 1) return `Faltam ${n} dias`;
  return `Atrasada há ${-n} ${n === -1 ? 'dia' : 'dias'}`;
}

export const proximosDias = (hoje: DiaISO, n: number) => somarDias(hoje, n);
