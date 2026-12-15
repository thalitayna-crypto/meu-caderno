/**
 * As áreas do app, na ordem do menu, com a cor de cada uma (paleta Puff, spec 2026-12-15 seção 4.4).
 * Faculdade, Trabalho, Estudos e Saúde foram escurecidas em relação ao spec para dar 3:1 sobre o fundo gelo.
 */
export type AreaId = 'hoje' | 'financas' | 'calendario' | 'faculdade' | 'trabalho' | 'academica' | 'estudos' | 'saude' | 'relatorios';

export interface Area {
  id: AreaId;
  nome: string;
  rota: string;
  /** Cor forte: bolinhas, marcadores. */
  cor: string;
  /** Tom claro: fundos de etiquetas. */
  tom: string;
}

export const AREAS: readonly Area[] = [
  { id: 'hoje', nome: 'Hoje', rota: '/', cor: '#8E1825', tom: '#F3DADD' },
  { id: 'financas', nome: 'Finanças', rota: '/financas', cor: '#3F6E9E', tom: '#DCE7F3' },
  { id: 'calendario', nome: 'Calendário', rota: '/calendario', cor: '#8E1825', tom: '#F3DADD' },
  { id: 'faculdade', nome: 'Faculdade', rota: '/faculdade', cor: '#AD6B7D', tom: '#F4E3E7' },
  { id: 'trabalho', nome: 'Trabalho', rota: '/trabalho', cor: '#A87A12', tom: '#FFF3CC' },
  { id: 'academica', nome: 'Vida acadêmica', rota: '/academica', cor: '#7D6BB0', tom: '#E7E3F3' },
  { id: 'estudos', nome: 'Estudos', rota: '/estudos', cor: '#4E8A76', tom: '#DDEFE8' },
  { id: 'saude', nome: 'Saúde', rota: '/saude', cor: '#C06640', tom: '#F8E2D7' },
  { id: 'relatorios', nome: 'Relatórios', rota: '/relatorios', cor: '#8C7B74', tom: '#ECE6E3' },
];

export function areaPorId(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!;
}
