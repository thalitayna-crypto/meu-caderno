import { type DiaISO, diasEntre, formatarMes, mesDe, somarDias, somarMeses, ultimoDiaDoMes } from '../../nucleo/datas';
import type { Humor } from '../../visual/componentes/Droide';
import { type Evento, type Medico, NOME_DA_CATEGORIA, type Plano, type Rotina } from './modelo';

/** Soma meses a um dia, parando no último dia do mês quando ele for menor (31/jan + 1 = 28/fev). */
export function somarMesesAoDia(dia: DiaISO, meses: number): DiaISO {
  const mes = somarMeses(mesDe(dia), meses);
  const ultimo = ultimoDiaDoMes(mes);
  const d = `${mes}-${dia.slice(8, 10)}`;
  return d > ultimo ? ultimo : d;
}

export function proximaData(r: Pick<Rotina, 'ultima' | 'frequenciaMeses'>): DiaISO | undefined {
  return r.ultima ? somarMesesAoDia(r.ultima, r.frequenciaMeses) : undefined;
}

export type StatusRotina = 'em-dia' | 'proximo' | 'atrasado' | 'sem-registro';
export interface SituacaoRotina { status: StatusRotina; texto: string; proxima?: DiaISO }

const meses = (n: number) => (n === 1 ? '1 mês' : `${n} meses`);
const dias = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** Em dia, vence em até 30 dias, atrasada ou nunca registrada. */
export function situacaoDaRotina(r: Pick<Rotina, 'ultima' | 'frequenciaMeses'>, hoje: DiaISO): SituacaoRotina {
  const proxima = proximaData(r);
  if (!proxima) return { status: 'sem-registro', texto: 'Ainda sem registro' };
  const falta = diasEntre(hoje, proxima);
  if (falta < 0) {
    const atraso = -falta;
    return { status: 'atrasado', texto: `Atrasado há ${atraso >= 30 ? meses(Math.floor(atraso / 30)) : dias(atraso)}`, proxima };
  }
  if (falta <= 30) return { status: 'proximo', texto: falta === 0 ? 'Vence hoje' : `Vence em ${dias(falta)}`, proxima };
  return { status: 'em-dia', texto: `Próxima em ${formatarMes(mesDe(proxima))}`, proxima };
}

const ordemHora = (a: Evento, b: Evento) => a.dia.localeCompare(b.dia) || (a.hora ?? '99').localeCompare(b.hora ?? '99');

export function eventosDoDia(eventos: Evento[], dia: DiaISO): Evento[] {
  return eventos.filter((e) => e.status === 'agendado' && e.dia === dia).sort(ordemHora);
}

/** O próximo agendado depois de hoje. */
export function proximoEvento(eventos: Evento[], hoje: DiaISO): Evento | undefined {
  return eventos.filter((e) => e.status === 'agendado' && e.dia > hoje).sort(ordemHora)[0];
}

export function textoQuando(dia: DiaISO, hoje: DiaISO): string {
  const n = diasEntre(hoje, dia);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n < 0) return n === -1 ? 'ontem' : `há ${dias(-n)}`;
  return `daqui a ${dias(n)}`;
}

export function avaliacaoDoMedico(eventos: Evento[], medicoId: string): { media?: number; avaliacoes: number; consultas: number } {
  const feitas = eventos.filter((e) => e.medicoId === medicoId && e.status === 'realizado');
  const notas = feitas.map((e) => e.avaliacao).filter((x): x is number => typeof x === 'number');
  return { media: notas.length ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10 : undefined, avaliacoes: notas.length, consultas: feitas.length };
}

/** Link wa.me a partir de um número brasileiro (com ou sem 55). */
export function contatoWhatsapp(numero: string): string | null {
  let d = numero.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return d.length >= 12 && d.length <= 13 ? `https://wa.me/${d}` : null;
}

/** "Consulta com Dra. Mariana (Dermatologia)" ou "Exame: Hemograma". */
export function nomeDoEvento(e: Evento, medicos: Medico[]): string {
  const m = medicos.find((x) => x.id === e.medicoId);
  if (e.categoria === 'exame') return e.titulo || 'Exame';
  const quem = m ? ` com ${m.nome}` : e.especialidade ? ` de ${e.especialidade}` : '';
  return `${NOME_DA_CATEGORIA[e.categoria]}${quem}${e.titulo && !m ? `: ${e.titulo}` : ''}`;
}

export interface EstadoSaude { hoje: DiaISO; eventos: Evento[]; medicos: Medico[]; rotinas: Rotina[]; plano?: Plano }
export interface Fala { texto: string; humor: Humor }

/** O que o robô diz na Saúde: calmo e objetivo, do mais urgente ao menos. */
export function falasSaude({ hoje, eventos, medicos, rotinas }: EstadoSaude): Fala[] {
  const lista: Fala[] = [];
  const doDia = eventosDoDia(eventos, hoje);
  const atrasadas = rotinas.map((r) => ({ r, s: situacaoDaRotina(r, hoje) })).filter((x) => x.s.status === 'atrasado');
  for (const e of doDia) {
    const m = medicos.find((x) => x.id === e.medicoId);
    const hora = e.hora ? ` às ${e.hora}` : '';
    const onde = e.local || m?.unidade;
    const texto = e.categoria === 'exame'
      ? `Hoje${hora} tem ${e.titulo || 'exame'}${onde ? ` em ${onde}` : ''}.${e.preparo ? ` Preparo: ${e.preparo}.` : ''}`
      : `Você tem ${NOME_DA_CATEGORIA[e.categoria].toLowerCase()} hoje${hora}${m ? ` com ${m.nome} (${m.especialidade})` : ''}${onde ? ` em ${onde}` : ''}.`;
    lista.push({ texto, humor: 'tranquilo' });
  }
  if (doDia.length) lista.push({ texto: 'Não esqueça de levar a carteirinha e um documento com foto.', humor: 'feliz' });
  for (const { r, s } of atrasadas) lista.push({ texto: `Lembrete: ${r.nome} está ${s.texto.toLowerCase()}.`, humor: 'preocupado' });
  const amanha = eventosDoDia(eventos, somarDias(hoje, 1));
  for (const e of amanha) {
    if (e.preparo) lista.push({ texto: `Amanhã tem ${e.categoria === 'exame' ? e.titulo || 'exame' : nomeDoEvento(e, medicos)}. Preparo: ${e.preparo}.`, humor: 'tranquilo' });
  }
  if (!doDia.length) {
    const prox = proximoEvento(eventos, hoje);
    if (prox) lista.push({ texto: `Nenhuma consulta hoje. A próxima é ${textoQuando(prox.dia, hoje)}: ${nomeDoEvento(prox, medicos)}.`, humor: 'tranquilo' });
    else if (medicos.length || rotinas.length) lista.push({ texto: 'Nenhuma consulta agendada. Quer registrar a próxima?', humor: 'tranquilo' });
  }
  // Consultas passadas que ficaram como agendadas: pedir para fechar.
  const pendentes = eventos.filter((e) => e.status === 'agendado' && e.dia < hoje);
  if (pendentes.length) lista.push({ texto: `${pendentes.length === 1 ? 'Uma consulta passada ainda está' : `${pendentes.length} consultas passadas ainda estão`} como agendada. Como foi?`, humor: 'surpreso' });
  const ultimaAvaliada = eventos.filter((e) => e.status === 'realizado' && e.avaliacao).sort((a, b) => b.dia.localeCompare(a.dia))[0];
  if (ultimaAvaliada) {
    const m = medicos.find((x) => x.id === ultimaAvaliada.medicoId);
    if (m) lista.push({ texto: `Sua última avaliação foi ${ultimaAvaliada.avaliacao} ${ultimaAvaliada.avaliacao === 1 ? 'estrela' : 'estrelas'} para ${m.nome}. Quer ver o histórico?`, humor: 'feliz' });
  }
  if (!medicos.length) lista.push({ texto: 'Vamos montar sua rede de confiança? Comece pelo primeiro médico.', humor: 'tranquilo' });
  if (!rotinas.length) lista.push({ texto: 'Que tal cadastrar suas rotinas? Eu aviso quando um exame estiver perto de vencer.', humor: 'tranquilo' });
  if (!lista.length) lista.push({ texto: 'Tudo em dia por aqui. Cuide-se! 💙', humor: 'feliz' });
  // Quando nada urgente acontece, a primeira fala é o convite (sem dados) ou o próximo passo.
  if (!eventos.length && !medicos.length && !rotinas.length) return [lista.find((f) => f.texto.startsWith('Vamos montar'))!, ...lista.filter((f) => !f.texto.startsWith('Vamos montar'))];
  return lista;
}
