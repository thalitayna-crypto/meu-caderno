import type { Banco } from '../../../nucleo/banco/banco';
import { repositoriosFinancas } from './repositorios';
import type { Categoria } from './modelo';

type Inicial = { nome: string; filhas?: string[]; cor: string };

// Cores tiradas das áreas em src/visual/areas.ts.
const DESPESAS: Inicial[] = [
  { nome: 'Moradia', cor: '#7A1F3D' },
  { nome: 'Alimentação', cor: '#E46F8E', filhas: ['Mercado', 'Restaurante'] },
  { nome: 'Transporte', cor: '#E8B64C' },
  { nome: 'Saúde', cor: '#EE9873' },
  { nome: 'Educação', cor: '#A88BD0' },
  { nome: 'Lazer', cor: '#F2A3B8' },
  { nome: 'Compras', cor: '#8DB38A' },
  { nome: 'Contas e serviços', cor: '#BFA79B' },
  { nome: 'Assinaturas', cor: '#A88BD0' },
  { nome: 'Outros', cor: '#BFA79B' },
];
const RECEITAS: Inicial[] = [
  { nome: 'Salário', cor: '#8DB38A' },
  { nome: 'Bolsa', cor: '#E8B64C' },
  { nome: 'Freelance', cor: '#A88BD0' },
  { nome: 'Outros', cor: '#BFA79B' },
];

function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
}

/**
 * Cria as categorias iniciais com ids fixos, para dois aparelhos novos não duplicarem.
 * Olha a tabela crua: uma categoria que já existiu (mesmo excluída) não volta.
 */
export async function garantirCategoriasIniciais(db: Banco): Promise<void> {
  const { categorias } = repositoriosFinancas(db);
  let ordem = 0;
  const criar = async (id: string, dados: Omit<Categoria, 'id' | 'criadoEm' | 'atualizadoEm' | 'aparelho' | 'excluidoEm'>) => {
    if (!(await db.categorias.get(id))) await categorias.criar(dados, id);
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
}
