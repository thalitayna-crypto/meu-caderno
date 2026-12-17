import type { Banco } from '../../nucleo/banco/banco';
import { type Repositorio, criarRepositorio } from '../../nucleo/banco/repositorio';
import type { DadosDisciplina } from '../faculdade/modelo';
import { repositoriosFaculdade } from '../faculdade/repositorios';
import { type ConfigEstagio, type DadosEstagio, DOCUMENTOS_PADRAO, ESTAGIOS, ID_CONFIG, type ItemEstagio, type QualEstagio, idRelatorio } from './modelo';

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

/** Os documentos padrão e o relatório do estágio, se ainda não existem. */
async function prepararEstagio(db: Banco, e: QualEstagio): Promise<void> {
  const repo = repositorioEstagio(db);
  const itens = await repo.listar();
  if (!itens.some((i) => i.tipo === 'documento' && i.estagio === e)) {
    let ordem = 0;
    for (const d of DOCUMENTOS_PADRAO) {
      await repo.criar({ tipo: 'documento', estagio: e, nome: d.nome, status: 'pendente', ordem: ordem++, checklist: d.checklist.map((texto) => ({ id: novoId(), texto, feito: false })) });
    }
  }
  if (!(await repo.obter(idRelatorio(e)))) await repo.criar({ tipo: 'relatorio', estagio: e, secoes: {}, formatacao: [] }, idRelatorio(e));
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
