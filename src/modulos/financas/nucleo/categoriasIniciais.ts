import type { Banco } from '../../../nucleo/banco/banco';
import { obterAparelhoId } from '../../../nucleo/banco/banco';
import { registrarAlteracao } from '../../../nucleo/banco/repositorio';
import type { Categoria } from './modelo';

type Inicial = { nome: string; filhas?: string[]; cor: string };

// Cores tiradas das áreas em src/visual/areas.ts.
const DESPESAS: Inicial[] = [
  { nome: 'Moradia', cor: '#8E1825' },
  { nome: 'Alimentação', cor: '#3F6E9E', filhas: ['Mercado', 'Restaurante'] },
  { nome: 'Transporte', cor: '#A87A12' },
  { nome: 'Saúde', cor: '#C06640' },
  { nome: 'Educação', cor: '#7D6BB0' },
  { nome: 'Lazer', cor: '#AD6B7D' },
  { nome: 'Compras', cor: '#4E8A76' },
  { nome: 'Contas e serviços', cor: '#8C7B74' },
  { nome: 'Assinaturas', cor: '#7D6BB0' },
  { nome: 'Outros', cor: '#8C7B74' },
];
const RECEITAS: Inicial[] = [
  { nome: 'Salário', cor: '#4E8A76' },
  { nome: 'Bolsa', cor: '#A87A12' },
  { nome: 'Freelance', cor: '#7D6BB0' },
  { nome: 'Outros', cor: '#8C7B74' },
];

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
}

/** Carimbo das categorias iniciais: mais velho que qualquer edição, para nunca vencer uma na sincronização. */
export const CARIMBO_INICIAL = '1970-01-01T00:00:00.000Z';

/**
 * Cria as categorias iniciais com ids fixos, para dois aparelhos novos não duplicarem.
 * Olha a tabela crua: uma categoria que já existiu (mesmo excluída) não volta.
 * O carimbo antigo faz um aparelho novo perder para renomeações e exclusões feitas noutro.
 */
export async function garantirCategoriasIniciais(db: Banco): Promise<void> {
  const aparelho = await obterAparelhoId(db);
  let ordem = 0;
  let criou = false;
  const criar = async (id: string, dados: Omit<Categoria, 'id' | 'criadoEm' | 'atualizadoEm' | 'aparelho' | 'excluidoEm'>) => {
    if (await db.categorias.get(id)) return;
    await db.categorias.put({ ...dados, id, criadoEm: CARIMBO_INICIAL, atualizadoEm: CARIMBO_INICIAL, aparelho });
    criou = true;
  };
  for (const [natureza, lista] of [['despesa', DESPESAS], ['receita', RECEITAS]] as const) {
    for (const c of lista) {
      const id = natureza === 'receita' && c.nome === 'Outros' ? 'cat:outros-receita' : `cat:${semAcento(c.nome)}`;
      await criar(id, { nome: c.nome, natureza, cor: c.cor, ordem: ordem++, arquivada: false });
      for (const f of c.filhas ?? []) {
        await criar(`cat:${semAcento(f)}`, { nome: f, natureza, paiId: id, cor: c.cor, ordem: ordem++, arquivada: false });
      }
    }
  }
  if (criou) await registrarAlteracao(db);
}
