import { type DiaISO, diasEntre, somarDias } from '../../nucleo/datas';
import {
  type CriterioMeta, type Custo, type DadosProducao, ETAPAS, GRUPO_DO_PRAZO, type GrupoPrazo, type Meta, NOME_DO_PRAZO, type Prazo, type Producao, type Status,
} from './modelo';

const ENCERRADOS: Status[] = ['rejeitado', 'desistiu'];
const SUBMETIDOS: Status[] = ['submetido', 'avaliacao', 'aceito', 'publicado', 'rejeitado'];
const ACEITOS: Status[] = ['aceito', 'publicado'];

export type GrupoStatus = 'andamento' | 'aguardando' | 'aceitos' | 'encerrados';
export function grupoDoStatus(s: Status): GrupoStatus {
  if (s === 'submetido' || s === 'avaliacao') return 'aguardando';
  if (ACEITOS.includes(s)) return 'aceitos';
  if (ENCERRADOS.includes(s)) return 'encerrados';
  return 'andamento';
}

/** Posição na trilha Ideia → Publicado (rejeitado/desisti ficam onde pararam: depois da submissão). */
export function indiceDaEtapa(s: Status): number {
  const i = ETAPAS.indexOf(s);
  return i >= 0 ? i : s === 'rejeitado' ? ETAPAS.indexOf('avaliacao') : 0;
}

export function textoFaltam(dia: DiaISO, hoje: DiaISO): string {
  const d = diasEntre(hoje, dia);
  if (d === 0) return 'Hoje';
  if (d === 1) return 'Amanhã';
  if (d > 1) return `Faltam ${d} dias`;
  if (d === -1) return 'Venceu ontem';
  return `Venceu há ${-d} dias`;
}

const ativo = (p: Producao) => !ENCERRADOS.includes(p.status);
const abertos = (p: Producao) => p.prazos.filter((x) => !x.feito).sort((a, b) => a.dia.localeCompare(b.dia));

/** O prazo em aberto mais próximo (os atrasados primeiro). */
export function proximoPrazo(p: Producao, _hoje: DiaISO): Prazo | undefined {
  return ativo(p) ? abertos(p)[0] : undefined;
}

/** Prazo atrasado ou que vence em até 3 dias. */
export function urgente(p: Producao, hoje: DiaISO): boolean {
  const x = proximoPrazo(p, hoje);
  return Boolean(x && diasEntre(hoje, x.dia) <= 3);
}

export interface PrazoDaProducao { producao: Producao; prazo: Prazo }
/** Atrasados e os que vencem nos próximos `dias` dias, de trabalhos não encerrados. */
export function proximosPrazos(producoes: Producao[], hoje: DiaISO, dias = 14): PrazoDaProducao[] {
  const limite = somarDias(hoje, dias);
  return producoes.filter(ativo)
    .flatMap((producao) => abertos(producao).filter((x) => x.dia <= limite).map((prazo) => ({ producao, prazo })))
    .sort((a, b) => a.prazo.dia.localeCompare(b.prazo.dia));
}

export function resumoDoAno(producoes: Producao[], ano: number): Record<CriterioMeta, number> {
  const doAno = producoes.filter((p) => p.ano === ano);
  return {
    submetidos: doAno.filter((p) => SUBMETIDOS.includes(p.status)).length,
    aceitos: doAno.filter((p) => ACEITOS.includes(p.status)).length,
    publicados: doAno.filter((p) => p.status === 'publicado').length,
    periodico: doAno.filter((p) => p.status === 'publicado' && p.veiculo === 'periodico').length,
  };
}

export function progressoMeta(meta: Pick<Meta, 'criterio' | 'alvo' | 'ano'>, producoes: Producao[]): { feito: number; alvo: number; pct: number } {
  const feito = resumoDoAno(producoes, meta.ano)[meta.criterio];
  return { feito, alvo: meta.alvo, pct: meta.alvo ? Math.min(100, Math.round((feito / meta.alvo) * 100)) : 0 };
}

/** A pagar (de qualquer ano, trabalhos não encerrados) e já pago no ano. */
export function valores(producoes: Producao[], ano: number): { aPagar: number; pagoNoAno: number; pendentes: number } {
  let aPagar = 0;
  let pagoNoAno = 0;
  let pendentes = 0;
  for (const p of producoes) {
    for (const c of p.custos) {
      if (c.situacao === 'pendente' && ativo(p)) { aPagar += c.valor; pendentes++; }
      if (c.situacao === 'pago' && p.ano === ano) pagoNoAno += c.valor;
    }
  }
  return { aPagar, pagoNoAno, pendentes };
}

export interface MarcaAcademica { producao: Producao; grupo: GrupoPrazo; titulo: string; feito: boolean; prazo?: Prazo; custo?: Custo }
/** Dia → prazos e pagamentos dos trabalhos, para o calendário da área. */
export function marcasDoMes(producoes: Producao[], de: DiaISO, ate: DiaISO): Map<DiaISO, MarcaAcademica[]> {
  const mapa = new Map<DiaISO, MarcaAcademica[]>();
  const pôr = (dia: DiaISO, m: MarcaAcademica) => {
    if (dia < de || dia > ate) return;
    mapa.set(dia, [...(mapa.get(dia) ?? []), m]);
  };
  for (const producao of producoes) {
    for (const prazo of producao.prazos) {
      pôr(prazo.dia, { producao, prazo, grupo: GRUPO_DO_PRAZO[prazo.tipo], titulo: prazo.rotulo || NOME_DO_PRAZO[prazo.tipo], feito: prazo.feito });
    }
    for (const custo of producao.custos) {
      if (custo.vencimento && custo.situacao === 'pendente') pôr(custo.vencimento, { producao, custo, grupo: 'pagamento', titulo: `Pagar: ${custo.descricao}`, feito: false });
    }
  }
  return new Map([...mapa.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

const novoId = () => crypto.randomUUID();

/** Cópia para outro formato no mesmo evento (resumo + artigo, por exemplo): andamento e pagamentos zerados. */
export function duplicar(p: Producao): DadosProducao {
  const { id: _i, criadoEm: _c, atualizadoEm: _a, excluidoEm: _e, aparelho: _ap, ...resto } = p;
  return {
    ...resto,
    titulo: `${p.titulo} (cópia)`,
    status: 'ideia',
    parecer: undefined,
    linkPublicacao: undefined,
    autores: p.autores.map((a) => ({ ...a, id: novoId() })),
    prazos: p.prazos.map((x) => ({ ...x, id: novoId(), feito: false })),
    custos: p.custos.map((c) => ({ ...c, id: novoId(), situacao: 'pendente', movimentacaoId: undefined })),
  };
}

/** "Autores. Título. Evento, ano." — simples, para colar no currículo e ajustar. */
export function referencia(p: Producao): string {
  const autores = p.autores.map((a) => a.nome.trim()).filter(Boolean).join('; ');
  return [autores, p.titulo, `${p.evento ? `${p.evento}, ` : ''}${p.ano}`].filter(Boolean).map((t) => t.replace(/\.$/, '')).join('. ') + '.';
}

const google = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
/** Pesquisas prontas: abrem o Google já filtrado, então estão sempre atualizadas. */
export function buscasProntas(ano: number): { nome: string; descricao: string; url: string }[] {
  return [
    { nome: 'Congressos de Educação', descricao: `Chamadas abertas em ${ano}`, url: google(`congresso educação pedagogia ${ano} submissão de trabalhos`) },
    { nome: 'Eventos no Even3', descricao: 'Pedagogia e Educação', url: google(`site:even3.com.br pedagogia educação ${ano}`) },
    { nome: 'Eventos no Doity', descricao: 'Pedagogia e Educação', url: google(`site:doity.com.br educação pedagogia ${ano}`) },
    { nome: 'Chamadas de periódicos', descricao: 'Dossiês e números temáticos', url: google(`chamada de artigos dossiê educação revista ${ano}`) },
    { nome: 'Chamadas de e-books', descricao: 'Capítulos de livro em Educação', url: google(`chamada capítulos e-book educação ${ano}`) },
    { nome: 'Educação Infantil', descricao: 'Eventos e chamadas da área', url: google(`evento educação infantil ${ano} submissão resumo`) },
  ];
}

/** Lugares confiáveis para acompanhar a área. */
export const FONTES_RECOMENDADAS: { nome: string; descricao: string; url: string }[] = [
  { nome: 'ANPEd', descricao: 'Associação Nacional de Pós-Graduação e Pesquisa em Educação', url: 'https://www.anped.org.br/' },
  { nome: 'Even3', descricao: 'Plataforma de eventos acadêmicos', url: 'https://www.even3.com.br/' },
  { nome: 'Doity', descricao: 'Plataforma de eventos e inscrições', url: 'https://doity.com.br/' },
  { nome: 'Portal de Periódicos CAPES', descricao: 'Buscar revistas e artigos', url: 'https://www.periodicos.capes.gov.br/' },
  { nome: 'Plataforma Sucupira', descricao: 'Consultar o Qualis de um periódico', url: 'https://sucupira.capes.gov.br/' },
  { nome: 'SciELO', descricao: 'Revistas científicas brasileiras', url: 'https://www.scielo.br/' },
  { nome: 'Google Acadêmico', descricao: 'Pesquisar artigos', url: 'https://scholar.google.com.br/' },
  { nome: 'Currículo Lattes', descricao: 'Atualizar o currículo', url: 'https://lattes.cnpq.br/' },
];
