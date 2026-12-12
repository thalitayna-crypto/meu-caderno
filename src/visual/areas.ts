/** As áreas do app, na ordem do menu, com a cor de cada uma (spec, seção 6). */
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
  { id: 'hoje', nome: 'Hoje', rota: '/', cor: '#7A1F3D', tom: '#F6DDE5' },
  { id: 'financas', nome: 'Finanças', rota: '/financas', cor: '#E46F8E', tom: '#FCE1E9' },
  { id: 'calendario', nome: 'Calendário', rota: '/calendario', cor: '#7A1F3D', tom: '#F6DDE5' },
  { id: 'faculdade', nome: 'Faculdade', rota: '/faculdade', cor: '#F2A3B8', tom: '#FCE1E9' },
  { id: 'trabalho', nome: 'Trabalho', rota: '/trabalho', cor: '#E8B64C', tom: '#FCEFCB' },
  { id: 'academica', nome: 'Vida acadêmica', rota: '/academica', cor: '#A88BD0', tom: '#EDE5F6' },
  { id: 'estudos', nome: 'Estudos', rota: '/estudos', cor: '#8DB38A', tom: '#E5F0E1' },
  { id: 'saude', nome: 'Saúde', rota: '/saude', cor: '#EE9873', tom: '#FDE3D8' },
  { id: 'relatorios', nome: 'Relatórios', rota: '/relatorios', cor: '#BFA79B', tom: '#F1EAE6' },
];

export function areaPorId(id: AreaId): Area {
  return AREAS.find((a) => a.id === id)!;
}
