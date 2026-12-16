import { type DiaISO, mesDe, somarDias, ultimoDiaDoMes } from '../../nucleo/datas';
import type { Humor } from '../../visual/componentes/Droide';
import type { Curso, FormatoRecurso, Foco, Projeto, Sessao, Topico } from './modelo';

export function formatarMinutos(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

export function areaDaSessao(s: Sessao, cursos: Pick<Curso, 'id' | 'areaId'>[], projetos: Pick<Projeto, 'id' | 'areaId'>[]): string | undefined {
  return s.areaId ?? cursos.find((c) => c.id === s.cursoId)?.areaId ?? projetos.find((p) => p.id === s.projetoId)?.areaId;
}

export function somaMinutos(sessoes: Sessao[], de: DiaISO, ate: DiaISO): number {
  return sessoes.reduce((t, s) => t + (s.dia >= de && s.dia <= ate ? s.minutos : 0), 0);
}

export function minutosPorArea(sessoes: Sessao[], cursos: Curso[], projetos: Projeto[], de: DiaISO, ate: DiaISO): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const s of sessoes) {
    if (s.dia < de || s.dia > ate || !s.minutos) continue;
    const a = areaDaSessao(s, cursos, projetos);
    if (a) mapa.set(a, (mapa.get(a) ?? 0) + s.minutos);
  }
  return mapa;
}

/** Dias seguidos com estudo (com tempo), terminando hoje ou ontem. */
export function sequencia(sessoes: Sessao[], hoje: DiaISO): number {
  const dias = new Set(sessoes.filter((s) => s.minutos > 0).map((s) => s.dia));
  let dia = dias.has(hoje) ? hoje : somarDias(hoje, -1);
  let n = 0;
  while (dias.has(dia)) { n++; dia = somarDias(dia, -1); }
  return n;
}

const doPeriodo = (focos: Foco[], periodo: Foco['periodo'], inicio: DiaISO) =>
  focos.filter((f) => f.periodo === periodo && f.inicio === inicio).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));

export function focoAtual(focos: Foco[], periodo: Foco['periodo'], inicio: DiaISO): Foco | undefined {
  return doPeriodo(focos, periodo, inicio).at(-1);
}

/** Quantas vezes o hiperfoco foi trocado no período. */
export function trocas(focos: Foco[], periodo: Foco['periodo'], inicio: DiaISO): number {
  return Math.max(0, doPeriodo(focos, periodo, inicio).length - 1);
}

export const fimDoPeriodo = (periodo: Foco['periodo'], inicio: DiaISO): DiaISO => (periodo === 'semana' ? somarDias(inicio, 6) : ultimoDiaDoMes(mesDe(inicio)));

export interface EntradaHistorico { inicio: DiaISO; fim: DiaISO; areaIds: string[]; minutos: number; total: number }
/** Um item por semana (ou mês) com hiperfoco: as áreas escolhidas, o tempo nelas e o tempo total. */
export function historicoDeFocos(focos: Foco[], sessoes: Sessao[], cursos: Curso[], projetos: Projeto[], periodo: Foco['periodo']): EntradaHistorico[] {
  const inicios = [...new Set(focos.filter((f) => f.periodo === periodo).map((f) => f.inicio))].sort().reverse();
  return inicios.map((inicio) => {
    const fim = fimDoPeriodo(periodo, inicio);
    const areaIds = [...new Set(doPeriodo(focos, periodo, inicio).map((f) => f.areaId))];
    const porArea = minutosPorArea(sessoes, cursos, projetos, inicio, fim);
    return { inicio, fim, areaIds, minutos: areaIds.reduce((t, a) => t + (porArea.get(a) ?? 0), 0), total: somaMinutos(sessoes, inicio, fim) };
  });
}

export function progressoDoProjeto(p: Pick<Projeto, 'topicos'>): number {
  return p.topicos.length ? Math.round((p.topicos.filter((t) => t.feito).length / p.topicos.length) * 100) : 0;
}

export function proximoTopico(p: Pick<Projeto, 'topicos'>): Topico | undefined {
  return p.topicos.find((t) => !t.feito);
}

/** No modo sequencial, só dá para marcar até o primeiro tópico pendente. */
export function bloqueado(p: Pick<Projeto, 'modo' | 'topicos'>, indice: number): boolean {
  if (p.modo === 'livre' || p.topicos[indice]?.feito) return false;
  const primeiro = p.topicos.findIndex((t) => !t.feito);
  return primeiro >= 0 && indice > primeiro;
}

export interface EstadoDoRobo {
  focoSemana?: string;
  focoMes?: string;
  minSemana: number;
  minHoje: number;
  minOntem: number;
  meta: number;
  cursosAtivos: number;
  projetosAtivos: number;
  sequencia: number;
  trocasMes: number;
  temAlgo: boolean;
  proximoTopico?: { projeto: string; topico: string };
}
export interface Fala { texto: string; humor: Humor }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O que o robô tem a dizer, do mais importante ao menos. Tocar nele passa para a próxima. */
export function falas(e: EstadoDoRobo): Fala[] {
  if (!e.temAlgo) return [{ texto: 'Me conta o que você quer aprender… Eu organizo com você.', humor: 'surpreso' }];
  const lista: Fala[] = [];
  if (e.meta > 0 && e.minSemana >= e.meta) lista.push({ texto: `Meta da semana batida: ${formatarMinutos(e.minSemana)} de ${formatarMinutos(e.meta)}! Que orgulho.`, humor: 'orgulhoso' });
  if (e.focoSemana) {
    lista.push(e.minSemana > 0
      ? { texto: `Seu cérebro está em modo ${e.focoSemana} essa semana. Já foram ${formatarMinutos(e.minSemana)}. Continua?`, humor: 'focado' }
      : { texto: `Seu hiperfoco desta semana é ${e.focoSemana}. Quer registrar o que estudou hoje?`, humor: 'focado' });
  } else lista.push({ texto: 'Qual vai ser o foco dessa semana?', humor: 'surpreso' });
  if (e.minHoje >= 180) lista.push({ texto: `Hoje já foram ${formatarMinutos(e.minHoje)}. Que tal uma pausa para água e alongar?`, humor: 'cansado' });
  if (e.cursosAtivos || e.projetosAtivos) {
    const partes = [e.cursosAtivos && plural(e.cursosAtivos, 'curso ativo', 'cursos ativos'), e.projetosAtivos && plural(e.projetosAtivos, 'mini-projeto', 'mini-projetos')].filter(Boolean);
    lista.push({ texto: `Você tem ${partes.join(' e ')}. Quer focar em qual agora?`, humor: 'tranquilo' });
  }
  if (e.proximoTopico) lista.push({ texto: `Próximo tópico em ${e.proximoTopico.projeto}: ${e.proximoTopico.topico}.`, humor: 'focado' });
  if (e.minHoje === 0 && e.minOntem > 0) lista.push({ texto: `Ontem você estudou ${formatarMinutos(e.minOntem)}. Quer manter a sequência?`, humor: 'feliz' });
  else if (e.sequencia >= 2) lista.push({ texto: `${e.sequencia} dias seguidos estudando. Bora manter?`, humor: 'feliz' });
  if (e.trocasMes >= 3) lista.push({ texto: `Hiperfoco do mês mudou ${e.trocasMes} vezes. Eu estou de olho… 👀`, humor: 'surpreso' });
  if (e.focoMes) lista.push({ texto: `Hiperfoco do mês: ${e.focoMes}. Quer ver o histórico?`, humor: 'tranquilo' });
  return lista;
}

/** Tenta descobrir o tipo de recurso pelo endereço (o nome do arquivo do Drive não vem no link). */
export function reconhecerLink(url: string): { formato: FormatoRecurso; rotulo: string } | null {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\./, '');
  const caminho = u.pathname;
  if (host === 'drive.google.com') return { formato: 'drive', rotulo: caminho.includes('/folders/') ? 'Pasta do Drive' : 'Arquivo do Drive' };
  if (host === 'docs.google.com') {
    if (caminho.startsWith('/document')) return { formato: 'drive', rotulo: 'Documento Google' };
    if (caminho.startsWith('/spreadsheets')) return { formato: 'drive', rotulo: 'Planilha Google' };
    if (caminho.startsWith('/presentation')) return { formato: 'drive', rotulo: 'Apresentação Google' };
    return { formato: 'drive', rotulo: 'Arquivo Google' };
  }
  if (host.endsWith('youtube.com') && (caminho === '/playlist' || u.searchParams.has('list'))) return { formato: 'playlist', rotulo: 'Playlist do YouTube' };
  if (host.endsWith('youtube.com') || host === 'youtu.be') return { formato: 'video', rotulo: 'Vídeo do YouTube' };
  if (host.endsWith('spotify.com') && caminho.startsWith('/playlist')) return { formato: 'playlist', rotulo: 'Playlist do Spotify' };
  if (host.endsWith('spotify.com') && (caminho.startsWith('/show') || caminho.startsWith('/episode'))) return { formato: 'podcast', rotulo: 'Podcast do Spotify' };
  if (caminho.toLowerCase().endsWith('.pdf')) return { formato: 'leitura', rotulo: 'PDF' };
  return null;
}
