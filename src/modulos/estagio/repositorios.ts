import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { DadosDisciplina } from '../faculdade/modelo';
import { repositoriosFaculdade } from '../faculdade/repositorios';
import { type ConfigEstagio, type DadosEstagio, type Documento, DOCUMENTOS_PADRAO, ESTAGIOS, ID_CONFIG, type ItemEstagio, type Portal, type QualEstagio, idPortal, idRelatorio } from './modelo';

export interface RepositorioEstagio extends Omit<Repositorio<ItemEstagio>, 'criar' | 'atualizar'> {
  criar(dados: DadosEstagio, id?: string): Promise<ItemEstagio>;
  atualizar(id: string, mudancas: Partial<DadosEstagio>): Promise<ItemEstagio>;
}

export function repositorioEstagio(db: Banco): RepositorioEstagio {
  return criarRepositorio<ItemEstagio>(db, 'estagio') as unknown as RepositorioEstagio;
}

export type DadosConfig = Omit<ConfigEstagio, 'tipo' | 'disciplinaId'>;

let contador = 0;
const novoId = () => `c${Date.now().toString(36)}${(contador++).toString(36)}`;

/**
 * Os documentos padrão e o relatório do estágio, se ainda não existem.
 * Um documento padrão que sumiu (apagado sem querer) volta, no lugar dele na lista.
 */
export function prepararEstagio(db: Banco, e: QualEstagio): Promise<string[]> {
  // Duas chamadas ao mesmo tempo (abrir a tela duas vezes) esperam a mesma: nada duplica.
  const chave = `${db.name}:${e}`;
  const andamento = emPreparo.get(chave);
  if (andamento) return andamento;
  const p = preparar(db, e).finally(() => emPreparo.delete(chave));
  emPreparo.set(chave, p);
  return p;
}
const emPreparo = new Map<string, Promise<string[]>>();

async function preparar(db: Banco, e: QualEstagio): Promise<string[]> {
  const repo = repositorioEstagio(db);
  const docs = (await repo.listar()).filter((i): i is Documento & ItemEstagio => i.tipo === 'documento' && i.estagio === e);
  const devolvidos: string[] = [];
  for (const [ordem, d] of DOCUMENTOS_PADRAO.entries()) {
    const base = d.nome.split(' (')[0];
    if (docs.some((x) => x.nome === d.nome || x.nome.startsWith(base))) continue;
    await repo.criar({ tipo: 'documento', estagio: e, nome: d.nome, status: 'pendente', ordem, checklist: d.checklist.map((texto) => ({ id: novoId(), texto, feito: false })) });
    devolvidos.push(d.nome);
  }
  if (!(await repo.obter(idRelatorio(e)))) await repo.criar({ tipo: 'relatorio', estagio: e, secoes: {}, formatacao: [] }, idRelatorio(e));
  return docs.length ? devolvidos : [];
}

/**
 * Salva a configuração e mantém a disciplina do estágio na Faculdade:
 * cria na primeira vez, atualiza nome, horário e orientadora depois; trocar de estágio
 * conclui a disciplina antiga e cria a nova (o III é do 7º semestre, o IV do 8º).
 */
export async function salvarConfig(db: Banco, dados: DadosConfig): Promise<void> {
  const repo = repositorioEstagio(db);
  const { disciplinas } = repositoriosFaculdade(db);
  const atual = (await repo.obter(ID_CONFIG)) as (ConfigEstagio & { id: string }) | undefined;
  const info = ESTAGIOS[dados.estagio];
  const daFaculdade: Partial<DadosDisciplina> = {
    nome: info.titulo,
    professor: dados.orientadora || undefined,
    horarios: dados.aula ? [{ diaSemana: dados.aula.diaSemana, inicio: dados.aula.inicio, fim: dados.aula.fim, sala: dados.aula.local || undefined }] : [],
    cargaHoraria: dados.cargaTotal,
  };
  let disciplinaId = atual?.disciplinaId;
  const existente = disciplinaId ? await disciplinas.obter(disciplinaId) : undefined;
  if (existente && atual && atual.estagio !== dados.estagio) {
    await disciplinas.atualizar(existente.id, { arquivada: true });
    disciplinaId = undefined;
  } else if (existente) {
    await disciplinas.atualizar(existente.id, daFaculdade);
  } else {
    disciplinaId = undefined;
  }
  if (!disciplinaId) {
    const nova = await disciplinas.criar({
      nome: info.titulo, horarios: daFaculdade.horarios!, professor: daFaculdade.professor, cargaHoraria: dados.cargaTotal,
      mediaMinima: 7, faltas: 0, arquivada: false, modalidade: 'presencial', cor: 'petroleo', area: 'humanas',
    });
    disciplinaId = nova.id;
  }
  // Documentos e relatório antes da configuração: a tela só troca quando tudo já existe.
  await prepararEstagio(db, dados.estagio);
  const cfg: ConfigEstagio = { ...dados, tipo: 'config', disciplinaId };
  if (atual) await repo.atualizar(ID_CONFIG, cfg); else await repo.criar(cfg, ID_CONFIG);
}

export const novoItemDeChecklist = (texto: string) => ({ id: novoId(), texto, feito: false });

/** Passos do chamado que também marcam o checklist do TCE na Documentação. */
const NO_TCE: Record<string, string> = {
  g3: 'Gerado no portal', a2: 'Assinado pela Unidade Concedente', a3: 'Assinado por mim', a4: 'Assinado pela IES',
  e1: 'Escaneado em PDF (menos de 5 MB)', e2: 'Enviado no portal',
};
const CARIMBOS = ['a5', 'a6', 'a7'];

/** Salva o chamado do portal (cria na primeira vez). */
export async function salvarPortal(db: Banco, e: QualEstagio, m: Partial<Omit<Portal, 'tipo' | 'estagio'>>): Promise<Portal> {
  const repo = repositorioEstagio(db);
  const atual = (await repo.obter(idPortal(e))) as Portal | undefined;
  if (atual) return (await repo.atualizar(idPortal(e), m)) as Portal;
  return (await repo.criar({ tipo: 'portal', estagio: e, feitos: [], ...m }, idPortal(e))) as Portal;
}

/** Marca ou desmarca um passo do chamado e acompanha o checklist do TCE. */
export async function marcarPasso(db: Banco, e: QualEstagio, passo: string, feito: boolean): Promise<string[]> {
  const repo = repositorioEstagio(db);
  const antes = ((await repo.obter(idPortal(e))) as Portal | undefined)?.feitos ?? [];
  const feitos = feito ? [...new Set([...antes, passo])] : antes.filter((p) => p !== passo);
  await salvarPortal(db, e, { feitos });
  const item = NO_TCE[passo] ?? (CARIMBOS.includes(passo) ? 'Três carimbos' : undefined);
  if (item) {
    const tce = (await repo.listar()).find((i): i is Documento & RegistroBaseDoc => i.tipo === 'documento' && i.estagio === e && /TCE/.test(i.nome));
    if (tce) {
      const marcado = item === 'Três carimbos' ? CARIMBOS.every((c) => feitos.includes(c)) : feito;
      const checklist = tce.checklist.map((c) => (c.texto === item ? { ...c, feito: marcado } : c));
      await repo.atualizar(tce.id, { checklist, status: tce.status === 'pendente' && checklist.some((c) => c.feito) ? 'andamento' : tce.status });
    }
  }
  return feitos;
}
type RegistroBaseDoc = import('../../nucleo/banco/tipos').RegistroBase;
