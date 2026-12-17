import type { Humor } from '../../visual/componentes/Droide';
import { type DiaISO, diasEntre, formatarDiaCurto, formatarDiaLongo, somarDias } from '../../nucleo/datas';
import { type Anotacao, type ConfigEstagio, type DiaDeEstagio, type Documento, ESTAGIOS, ETAPAS_PORTAL, type Portal, type Relatorio, STATUS, type StatusDocumento, etapaAtual, secoesDoRelatorio } from './modelo';

export interface Fala { texto: string; humor: Humor }

/** "quinta, 7 de janeiro": a data por extenso no meio de uma frase. */
export function diaNaFrase(dia: DiaISO): string {
  const t = formatarDiaLongo(dia);
  return t.charAt(0).toLocaleLowerCase('pt-BR') + t.slice(1);
}

export const diaDaSemana = (dia: DiaISO) => new Date(`${dia}T12:00:00Z`).getUTCDay();

const minutos = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

/** Horas de um dia registrado: pela entrada e saída; sem elas, a carga prevista por dia. */
export function horasDoDia(d: Pick<DiaDeEstagio, 'entrada' | 'saida'>, horasPorDia: number): number {
  if (d.entrada && d.saida && minutos(d.saida) > minutos(d.entrada)) return Math.round(((minutos(d.saida) - minutos(d.entrada)) / 60) * 100) / 100;
  return horasPorDia;
}

export function horasCumpridas(dias: DiaDeEstagio[], cfg: Pick<ConfigEstagio, 'horasPorDia'>): number {
  return Math.round(dias.reduce((s, d) => s + horasDoDia(d, cfg.horasPorDia), 0) * 100) / 100;
}

/** "32h", "4h30". */
export function formatarHoras(h: number): string {
  const inteiras = Math.floor(h);
  const resto = Math.round((h - inteiras) * 60);
  return resto ? `${inteiras}h${String(resto).padStart(2, '0')}` : `${inteiras}h`;
}

export function ehDiaDeEstagio(cfg: Pick<ConfigEstagio, 'diasSemana' | 'inicio'>, dia: DiaISO): boolean {
  return cfg.diasSemana.includes(diaDaSemana(dia)) && (!cfg.inicio || dia >= cfg.inicio);
}

/**
 * Último dia do estágio: o dia em que as horas registradas fecham a carga total; se ainda faltam,
 * a previsão contando os próximos dias de estágio (a partir de hoje ou do início) com a carga por dia.
 */
export function fimPrevisto(cfg: ConfigEstagio, dias: DiaDeEstagio[], hoje: DiaISO): DiaISO | undefined {
  const ordenados = [...dias].sort((a, b) => a.dia.localeCompare(b.dia));
  let soma = 0;
  for (const d of ordenados) {
    soma += horasDoDia(d, cfg.horasPorDia);
    if (soma >= cfg.cargaTotal - 0.001) return d.dia;
  }
  if (!cfg.inicio || !cfg.diasSemana.length || cfg.horasPorDia <= 0) return undefined;
  const feitos = new Set(dias.map((d) => d.dia));
  let dia = cfg.inicio > hoje ? cfg.inicio : hoje;
  for (let i = 0; i < 800; i++, dia = somarDias(dia, 1)) {
    if (!ehDiaDeEstagio(cfg, dia) || feitos.has(dia)) continue;
    soma += cfg.horasPorDia;
    if (soma >= cfg.cargaTotal - 0.001) return dia;
  }
  return undefined;
}

export function prazoDoRelatorio(cfg: ConfigEstagio, fim?: DiaISO): DiaISO | undefined {
  return fim ? somarDias(fim, cfg.prazoRelatorioDias) : undefined;
}

/** Dias de estágio entre `de` e `ate`, dentro do período (início até o fim previsto). */
export function diasDeEstagio(cfg: ConfigEstagio, de: DiaISO, ate: DiaISO, fim?: DiaISO): DiaISO[] {
  const inicio = cfg.inicio && cfg.inicio > de ? cfg.inicio : de;
  const termino = fim && fim < ate ? fim : ate;
  const lista: DiaISO[] = [];
  for (let i = 0, n = diasEntre(inicio, termino); i <= n; i++) {
    const dia = somarDias(inicio, i);
    if (cfg.diasSemana.includes(diaDaSemana(dia))) lista.push(dia);
  }
  return lista;
}

/** Soma dias úteis (segunda a sexta; feriados não entram na conta, confira no calendário). */
export function somarDiasUteis(dia: DiaISO, n: number): DiaISO {
  let d = dia;
  for (let i = 0; i < n;) {
    d = somarDias(d, 1);
    const s = diaDaSemana(d);
    if (s !== 0 && s !== 6) i++;
  }
  return d;
}

/** Datas do chamado pelo guia: início mínimo (15 dias úteis depois de gerar) e quando o TCE deve chegar (7 a 10 dias úteis). */
export function datasDoChamado(geradoEm: DiaISO): { inicioMinimo: DiaISO; chegadaDe: DiaISO; chegadaAte: DiaISO } {
  return { inicioMinimo: somarDiasUteis(geradoEm, 15), chegadaDe: somarDiasUteis(geradoEm, 7), chegadaAte: somarDiasUteis(geradoEm, 10) };
}

/** O que o robô fala sobre o chamado do portal. */
export function falasDoPortal(portal: Portal | undefined, cfg: ConfigEstagio, hoje: DiaISO, completou: boolean): Fala[] {
  const feitos = portal?.feitos ?? [];
  const etapa = etapaAtual(feitos);
  const falas: Fala[] = [];
  if (!etapa) return [{ texto: 'Chamado do portal concluído: relatório, avaliação e frequência enviados. 🎓', humor: 'orgulhoso' }];
  const faltam = etapa.passos.filter((p) => !feitos.includes(p.id));
  if (etapa.id === 'gerar' && !feitos.length) falas.push({ texto: 'Primeiro passo: abrir o chamado no Portal do Aluno e gerar o TCE. De preferência pelo computador.', humor: 'focado' });
  if (portal?.geradoEm) {
    const d = datasDoChamado(portal.geradoEm);
    if (cfg.inicio && cfg.inicio < d.inicioMinimo) falas.push({ texto: `Atenção: o início do estágio (${formatarDiaCurto(cfg.inicio)}) está a menos de 15 dias úteis da geração do TCE. Pelo guia, o mínimo seria ${formatarDiaCurto(d.inicioMinimo)}.`, humor: 'preocupado' });
    if (etapa.id === 'receber') falas.push(hoje > d.chegadaAte
      ? { texto: `O TCE já devia ter chegado (até ${formatarDiaCurto(d.chegadaAte)}). Vale olhar o spam e o chamado no portal.`, humor: 'preocupado' }
      : { texto: `O TCE deve chegar por e-mail entre ${formatarDiaCurto(d.chegadaDe)} e ${formatarDiaCurto(d.chegadaAte)}.`, humor: 'tranquilo' });
  }
  if (etapa.id === 'assinar') falas.push({ texto: `TCE em assinaturas: falta${faltam.length === 1 ? '' : 'm'} ${faltam.length} ${faltam.length === 1 ? 'passo' : 'passos'} (${faltam[0].texto.toLocaleLowerCase('pt-BR')}…).`, humor: 'focado' });
  if (portal?.prazoEnvioTce && ['receber', 'assinar', 'enviar-tce'].includes(etapa.id)) {
    const n = diasEntre(hoje, portal.prazoEnvioTce);
    falas.push(n < 0
      ? { texto: `O prazo para enviar o TCE no portal passou (${formatarDiaCurto(portal.prazoEnvioTce)}). Fale com a professora.`, humor: 'preocupado' }
      : { texto: `Envie o TCE assinado no portal até ${formatarDiaCurto(portal.prazoEnvioTce)} (${quando(portal.prazoEnvioTce, hoje)}).`, humor: n <= 3 ? 'preocupado' : 'focado' });
  }
  if (etapa.id === 'liberar') falas.push({ texto: 'TCE enviado! Agora é aguardar o portal liberar o link do relatório.', humor: 'tranquilo' });
  if (etapa.id === 'enviar-final' && feitos.includes('l2')) falas.push({ texto: `Portal liberado: falta enviar ${faltam.map((p) => p.texto.toLocaleLowerCase('pt-BR')).filter((t) => t !== 'enviado no portal').join(', ') || 'a confirmação'}.`, humor: completou ? 'focado' : 'tranquilo' });
  return falas;
}

export const NOMES_DAS_ETAPAS = ETAPAS_PORTAL.map((e) => e.titulo);

export function checklistCompleto(d: Pick<Documento, 'checklist'>): boolean {
  return d.checklist.every((c) => c.feito);
}

/** Concluídos de quantos contam (os que "não se aplicam" saem da conta). */
export function progressoDocumentos(docs: Documento[]): { concluidos: number; total: number } {
  const contam = docs.filter((d) => d.status !== 'nao-se-aplica');
  return { concluidos: contam.filter((d) => d.status === 'concluido').length, total: contam.length };
}

/** Páginas aproximadas (Arial 12, espaço 1,5: cerca de 2.500 caracteres por página). */
export function paginas(texto = ''): number {
  const n = texto.trim().length;
  return n ? Math.max(0.5, Math.round((n / 2500) * 2) / 2) : 0;
}

/** Seções prontas do relatório, de quantas. */
export function progressoRelatorio(r: Relatorio | undefined, e: ConfigEstagio['estagio']): { prontas: number; total: number } {
  const secoes = secoesDoRelatorio(e);
  return { prontas: secoes.filter((s) => r?.secoes[s.id]?.concluida).length, total: secoes.length };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function quando(dia: DiaISO, hoje: DiaISO): string {
  const n = diasEntre(hoje, dia);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n < 0 ? `há ${-n} dias` : `em ${n} dias`;
}

/** O que o robô fala no painel do estágio, do mais urgente para o menos. */
export function falasEstagio(p: {
  hoje: DiaISO; cfg: ConfigEstagio; docs: Documento[]; dias: DiaDeEstagio[]; notas: Anotacao[]; relatorio?: Relatorio; portal?: Portal;
  /** Aulas da Faculdade hoje (nomes). */
  aulasHoje?: string[];
}): Fala[] {
  const { hoje, cfg, docs, dias, notas, relatorio } = p;
  const falas: Fala[] = [];
  const total = cfg.cargaTotal;
  const feitas = horasCumpridas(dias, cfg);
  const fim = fimPrevisto(cfg, dias, hoje);
  const completou = feitas >= total - 0.001;
  const prazo = prazoDoRelatorio(cfg, fim);
  const ativos = docs.filter((d) => d.status !== 'concluido' && d.status !== 'nao-se-aplica');

  if (!docs.length && !dias.length && !notas.length) falas.push({ texto: `Tudo pronto para o ${ESTAGIOS[cfg.estagio].titulo}. Vamos começar pelo TCE? Ele é a base de tudo.`, humor: 'feliz' });

  if (ehDiaDeEstagio(cfg, hoje) && (!fim || hoje <= fim || !completou)) {
    const registrado = dias.some((d) => d.dia === hoje);
    falas.push(registrado
      ? { texto: 'Dia de hoje registrado. Quer anotar algo no diário de campo enquanto está fresco?', humor: 'orgulhoso' }
      : { texto: 'Hoje é dia de estágio. Já registrou as atividades?', humor: 'focado' });
    if (p.aulasHoje?.length) falas.push({ texto: `Atenção: você tem aula (${p.aulasHoje.join(', ')}) e estágio no mesmo dia.`, humor: 'surpreso' });
  }

  falas.push(...falasDoPortal(p.portal, cfg, hoje, completou));

  const atrasados = ativos.filter((d) => d.prazo && d.prazo < hoje);
  if (atrasados.length) falas.push({ texto: `${atrasados[0].nome} passou do prazo (${formatarDiaCurto(atrasados[0].prazo!)}).`, humor: 'preocupado' });

  const porStatus = (s: StatusDocumento) => ativos.filter((d) => d.status === s);
  const quem: [StatusDocumento, string][] = [['assinatura-unidade', 'da Unidade Concedente'], ['assinatura-ies', 'da IES'], ['assinatura-aluno', 'sua']];
  for (const [s, de] of quem) {
    const lista = porStatus(s);
    if (lista.length === 1) falas.push({ texto: `${lista[0].nome} ainda está aguardando assinatura ${de}.`, humor: 'preocupado' });
    else if (lista.length > 1) falas.push({ texto: `Você tem ${lista.length} documentos com assinatura pendente ${de}.`, humor: 'preocupado' });
  }
  const carimbo = porStatus('carimbo');
  if (carimbo.length) falas.push({ texto: carimbo.length === 1 ? `${carimbo[0].nome} ainda está aguardando carimbo.` : `${carimbo.length} documentos ainda aguardam carimbo.`, humor: 'preocupado' });

  const proximos = ativos.filter((d) => d.prazo && d.prazo >= hoje && diasEntre(hoje, d.prazo) <= 7).sort((a, b) => a.prazo!.localeCompare(b.prazo!));
  if (proximos.length) falas.push({ texto: `Prazo chegando: ${proximos[0].nome}, ${quando(proximos[0].prazo!, hoje)}.`, humor: 'focado' });

  const amanha = somarDias(hoje, 1);
  if (ehDiaDeEstagio(cfg, amanha) && !completou) falas.push({ texto: 'Amanhã tem estágio. Leve a Ficha de Frequência para assinar.', humor: 'tranquilo' });

  if (completou) {
    falas.push({ texto: `${formatarHoras(total)} completas! Agora o relatório${prazo ? `: entrega até ${formatarDiaCurto(prazo)} (${cfg.prazoRelatorioDias} dias corridos depois do fim)` : ''}.`, humor: 'orgulhoso' });
  } else if (dias.length) {
    falas.push({ texto: `Faltam ${formatarHoras(Math.round((total - feitas) * 100) / 100)} para completar as ${formatarHoras(total)}.`, humor: 'tranquilo' });
  }
  if (prazo && !relatorio?.entregue) falas.push({ texto: `Lembrete: o relatório deve ser entregue em até ${cfg.prazoRelatorioDias} dias corridos após o fim do estágio${completou ? '' : ` (pela previsão, até ${formatarDiaCurto(prazo)})`}.`, humor: 'tranquilo' });

  const tce = docs.find((d) => /TCE/.test(d.nome));
  if (tce && tce.status === 'pendente' && docs.length) falas.push({ texto: 'Vamos começar pelo TCE? Ele é a base de tudo.', humor: 'focado' });

  const separadas = notas.filter((n) => n.usarNoRelatorio).length;
  if (!notas.length) falas.push({ texto: 'Registre o que aconteceu hoje. Depois fica muito mais fácil escrever o relatório.', humor: 'tranquilo' });
  else if (separadas) falas.push({ texto: `Você já separou ${plural(separadas, 'anotação', 'anotações')} para o relatório.`, humor: 'feliz' });

  const rel = progressoRelatorio(relatorio, cfg.estagio);
  if (!rel.prontas && (dias.length || completou)) falas.push({ texto: 'Comece pela Seção 1 do relatório. Eu te guio no que precisa ser contemplado.', humor: 'tranquilo' });

  if (!falas.length) falas.push({ texto: 'Tudo em ordem por aqui. Bom estágio! 📋', humor: 'feliz' });
  return falas;
}

/** O que o robô comenta quando o status de um documento muda. */
export function reacaoAoStatus(nome: string, s: StatusDocumento): Fala {
  switch (s) {
    case 'concluido': return { texto: `${nome}: concluído! ✓ Um a menos.`, humor: 'orgulhoso' };
    case 'assinatura-unidade': return { texto: `Anotado: falta a assinatura da Unidade Concedente em ${nome}. Eu fico de olho.`, humor: 'focado' };
    case 'assinatura-ies': return { texto: `Anotado: falta a assinatura da IES em ${nome}. Eu fico de olho.`, humor: 'focado' };
    case 'assinatura-aluno': return { texto: `Falta só a sua assinatura em ${nome}. Essa é rápida!`, humor: 'feliz' };
    case 'carimbo': return { texto: `${nome} só precisa do carimbo agora.`, humor: 'focado' };
    case 'andamento': return { texto: `${nome} em andamento. Bom trabalho!`, humor: 'feliz' };
    case 'nao-se-aplica': return { texto: `Certo, ${nome} não entra na conta.`, humor: 'tranquilo' };
    default: return { texto: `${nome} voltou para ${STATUS[s].nome.toLocaleLowerCase('pt-BR')}.`, humor: 'tranquilo' };
  }
}
