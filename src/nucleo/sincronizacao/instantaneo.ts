import { type Banco, EVENTO_ALTERADO, TABELAS_SINCRONIZAVEIS, gravarMeta, obterAparelhoId } from '../banco/banco';
import { proximoCarimbo } from '../banco/relogio';
import { type Instantaneo, type RegistroBase, VERSAO_ESQUEMA } from '../banco/tipos';
import { FUSO_PADRAO } from '../datas';
import { mesclar, restaurar } from './mesclar';

export class ErroDeArquivo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroDeArquivo';
  }
}

const NAO_E_BACKUP = "Este arquivo não é um backup do Thali's Life.";
const VERSAO_NOVA = 'Este backup foi feito numa versão mais nova do app. Atualize o app e tente de novo.';

/** Retrato de todas as tabelas sincronizáveis, lápides incluídas. */
export async function gerarInstantaneo(db: Banco): Promise<Instantaneo> {
  const tabelas: Record<string, RegistroBase[]> = {};
  for (const nome of TABELAS_SINCRONIZAVEIS) tabelas[nome] = await db.table<RegistroBase>(nome).toArray();
  return { formato: 'meu-caderno', versaoEsquema: VERSAO_ESQUEMA, geradoEm: new Date().toISOString(), tabelas };
}

/** Substitui o conteúdo das tabelas sincronizáveis pelo do instantâneo, numa única transação. */
export async function gravarInstantaneo(db: Banco, inst: Instantaneo): Promise<void> {
  const nomes = TABELAS_SINCRONIZAVEIS.filter((n) => n in inst.tabelas);
  await db.transaction('rw', nomes.map((n) => db.table(n)), async () => {
    for (const nome of nomes) {
      await db.table(nome).clear();
      await db.table(nome).bulkPut(inst.tabelas[nome]);
    }
  });
}

function ehRegistro(x: unknown): x is RegistroBase {
  if (!x || typeof x !== 'object') return false;
  const r = x as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.atualizadoEm === 'string' && typeof r.aparelho === 'string';
}

/** Lê e valida o texto de um backup ou do arquivo do Dropbox. */
export function lerArquivo(texto: string): Instantaneo {
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroDeArquivo(NAO_E_BACKUP);
  }
  const d = dados as Partial<Instantaneo> | null;
  if (!d || d.formato !== 'meu-caderno' || typeof d.versaoEsquema !== 'number') throw new ErroDeArquivo(NAO_E_BACKUP);
  if (d.versaoEsquema > VERSAO_ESQUEMA) throw new ErroDeArquivo(VERSAO_NOVA);
  if (!d.tabelas || typeof d.tabelas !== 'object') throw new ErroDeArquivo(NAO_E_BACKUP);
  for (const regs of Object.values(d.tabelas)) {
    if (!Array.isArray(regs) || !regs.every(ehRegistro)) throw new ErroDeArquivo(NAO_E_BACKUP);
  }
  return d as Instantaneo;
}

/** Quantos registros visíveis serão adicionados, atualizados e excluídos ao trocar `atual` por `resultado`. */
export function resumir(atual: Instantaneo, resultado: Instantaneo): { adicionar: number; atualizar: number; excluir: number } {
  const conta = { adicionar: 0, atualizar: 0, excluir: 0 };
  for (const [nome, regs] of Object.entries(resultado.tabelas)) {
    const antes = new Map((atual.tabelas[nome] ?? []).map((r) => [r.id, r]));
    for (const novo of regs) {
      const velho = antes.get(novo.id);
      const vivoAntes = !!velho && !velho.excluidoEm;
      const vivoDepois = !novo.excluidoEm;
      if (!vivoAntes && vivoDepois) conta.adicionar++;
      else if (vivoAntes && !vivoDepois) conta.excluir++;
      else if (vivoAntes && vivoDepois && JSON.stringify(velho) !== JSON.stringify(novo)) conta.atualizar++;
    }
  }
  return conta;
}

/** "meu-caderno-2026-12-12-1430.json", no horário de São Paulo. */
export function nomeDoArquivoDeBackup(agora: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: FUSO_PADRAO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(agora).map((x) => [x.type, x.value]),
  );
  return `meu-caderno-${p.year}-${p.month}-${p.day}-${p.hour}${p.minute}.json`;
}

/** Faz o navegador baixar um arquivo de texto. */
export function baixarArquivo(nome: string, conteudo: string): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ModoImportacao = 'juntar' | 'restaurar';

/** Calcula o resultado de importar `copia` em cada modo, sem gravar nada. */
export async function prepararImportacao(db: Banco, copia: Instantaneo, modo: ModoImportacao) {
  const atual = await gerarInstantaneo(db);
  const resultado = modo === 'juntar'
    ? mesclar(atual, copia)
    : restaurar(atual, copia, proximoCarimbo(maiorCarimbo(atual, copia)), await obterAparelhoId(db));
  return { atual, resultado, resumo: resumir(atual, resultado) };
}

/** Grava o resultado de uma importação e marca para sincronizar. */
export async function aplicarImportacao(db: Banco, resultado: Instantaneo): Promise<void> {
  await gravarInstantaneo(db, resultado);
  await gravarMeta(db, 'pendente', true);
  window.dispatchEvent(new Event(EVENTO_ALTERADO));
}

/** O carimbo mais recente dos dois instantâneos: a restauração precisa ficar depois dele. */
function maiorCarimbo(...insts: Instantaneo[]): string | undefined {
  let maior: string | undefined;
  for (const inst of insts) for (const regs of Object.values(inst.tabelas)) for (const r of regs) if (!maior || r.atualizadoEm > maior) maior = r.atualizadoEm;
  return maior;
}
