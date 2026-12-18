/**
 * As áreas do app, na ordem do menu, com a cor de cada uma. Hoje e Calendário usam o vinho da marca;
 * as outras mantêm a cor de identidade da área.
 * Faculdade, Trabalho, Estudos e Saúde foram escurecidas em relação ao spec para dar 3:1 sobre o fundo gelo.
 */
export type AreaId = 'hoje' | 'financas' | 'calendario' | 'faculdade' | 'trabalho' | 'academica' | 'estudos' | 'saude' | 'estagio';

export interface Area {
  id: AreaId;
  nome: string;
  rota: string;
  /** Cor forte: bolinhas, marcadores. */
  cor: string;
  /** Tom claro: fundos de etiquetas. */
  tom: string;
  /** Já existe de verdade. As outras ficam recolhidas em "Em breve" no menu. */
  pronta: boolean;
}

export const AREAS: readonly Area[] = [
  { id: 'hoje', nome: 'Hoje', rota: '/', cor: '#5E1428', tom: '#FBEAF0', pronta: true },
  { id: 'financas', nome: 'Finanças', rota: '/financas', cor: '#3F6E9E', tom: '#DCE7F3', pronta: true },
  { id: 'calendario', nome: 'Calendário', rota: '/calendario', cor: '#5E1428', tom: '#FBEAF0', pronta: true },
  { id: 'faculdade', nome: 'Faculdade', rota: '/faculdade', cor: '#AD6B7D', tom: '#F4E3E7', pronta: true },
  { id: 'trabalho', nome: 'Trabalho', rota: '/trabalho', cor: '#A87A12', tom: '#FFF3CC', pronta: true },
  { id: 'academica', nome: 'Vida acadêmica', rota: '/academica', cor: '#7D6BB0', tom: '#E7E3F3', pronta: true },
  { id: 'estudos', nome: 'Estudos', rota: '/estudos', cor: '#7B4BB5', tom: '#EFE6FA', pronta: true },
  { id: 'saude', nome: 'Saúde', rota: '/saude', cor: '#B83E5C', tom: '#FCE6EA', pronta: true },
  { id: 'estagio', nome: 'Estágio', rota: '/estagio', cor: '#2F4F8F', tom: '#E2E9F6', pronta: true },
];

export function areaPorId(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!;
}
