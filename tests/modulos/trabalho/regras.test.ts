import type { Demanda, EventoEscola, ItemTrabalho, LembretePais, PerfilTrabalho } from '../../../src/modulos/trabalho/modelo';
import {
  avisos, demandasAbertas, ehDiaDeTrabalho, fimDoExpediente, horarioPadrao, linkWhatsApp, marcasDoMes, secoesDoCargo,
} from '../../../src/modulos/trabalho/regras';

const base = { criadoEm: '2026-12-01T00:00:00Z', atualizadoEm: '', aparelho: 'a' };
let n = 0;
const id = () => `i${n++}`;
const evento = (e: Partial<EventoEscola>): EventoEscola => ({ ...base, id: id(), tipo: 'evento', titulo: 'Reunião de pais', dia: '2026-12-18', ...e });
const demanda = (d: Partial<Demanda>): Demanda => ({ ...base, id: id(), tipo: 'tarefa', titulo: 'Relatório', prioridade: 'media', status: 'a-fazer', ...d });
const lembrete = (l: Partial<LembretePais>): LembretePais => ({ ...base, id: id(), tipo: 'lembrete', texto: 'Mandar fralda', dia: '2026-12-16', comunicado: false, ...l });
const perfil: PerfilTrabalho = { ...base, id: 'perfil', setor: 'infantil', cargo: 'apoio', turno: 'tarde', entrada: '13:00', saida: '17:30', dias: [1, 2, 3, 4, 5] };
const hoje = '2026-12-16'; // quarta

test('dia de trabalho pelos dias do perfil', () => {
  expect(ehDiaDeTrabalho(perfil, hoje)).toBe(true);
  expect(ehDiaDeTrabalho(perfil, '2026-12-19')).toBe(false); // sábado
});

test('horário padrão de cada turno', () => {
  expect(horarioPadrao('tarde')).toEqual({ entrada: '13:00', saida: '17:30' });
  expect(horarioPadrao('manha')).toEqual({ entrada: '07:30', saida: '12:00' });
});

test('seções mudam com o cargo e os nomes com o setor', () => {
  const apoio = secoesDoCargo('apoio', 'infantil').map((s) => s.nome);
  expect(apoio).toEqual(['Início', 'Calendário', 'Demandas e prazos', 'Pais', 'Criança', 'Diário', 'Anotações', 'Contatos']);
  const sala = secoesDoCargo('sala', 'fundamental');
  expect(sala.map((s) => s.nome)).toEqual(['Início', 'Calendário', 'Demandas da sala', 'Projetos', 'Atividades e dinâmicas', 'Materiais', 'Diário', 'Anotações', 'Contatos']);
  expect(secoesDoCargo('sala', 'infantil').find((s) => s.rota === 'ideias')!.nome).toBe('Brincadeiras e atividades');
});

test('demandas abertas: atrasadas e com prazo primeiro, sem prazo no fim; feitas ficam de fora', () => {
  const lista: ItemTrabalho[] = [
    demanda({ titulo: 'sem prazo' }),
    demanda({ titulo: 'sexta', dia: '2026-12-18' }),
    demanda({ titulo: 'ontem', dia: '2026-12-15' }),
    demanda({ titulo: 'feita', dia: '2026-12-10', status: 'feito' }),
    evento({}),
  ];
  expect(demandasAbertas(lista).map((d) => d.titulo)).toEqual(['ontem', 'sexta', 'sem prazo']);
});

test('avisos: lembrete para os pais hoje, prazo de relatório amanhã, evento da escola em 3 dias', () => {
  const lista: ItemTrabalho[] = [
    lembrete({}),
    lembrete({ texto: 'já foi', comunicado: true }),
    demanda({ titulo: 'Relatório do semestre', dia: '2026-12-17', relatorio: true }),
    demanda({ titulo: 'Atrasada', dia: '2026-12-14' }),
    evento({ titulo: 'Festa de Natal', dia: '2026-12-19' }),
    evento({ titulo: 'Longe', dia: '2027-01-30' }),
  ];
  expect(avisos(lista, hoje).map((a) => a.texto)).toEqual([
    'Você tem 1 lembrete para os pais hoje',
    'Demanda atrasada: Atrasada',
    'Prazo de relatório amanhã: Relatório do semestre',
    'Evento da escola em 3 dias: Festa de Natal',
  ]);
});

test('marcas do mês: quais tipos caem em cada dia', () => {
  const lista: ItemTrabalho[] = [evento({}), demanda({ dia: '2026-12-18' }), lembrete({ dia: '2026-12-18' }), lembrete({ dia: '2026-12-20', comunicado: true }), demanda({})];
  const m = marcasDoMes(lista, '2026-12-01', '2026-12-31');
  expect(m.get('2026-12-18')!.map((i) => i.tipo)).toEqual(['evento', 'tarefa', 'lembrete']);
  expect(m.get('2026-12-20')!.map((i) => i.tipo)).toEqual(['lembrete']);
  expect(m.size).toBe(2);
});

test('final do expediente: o que comunicar, o que vence e se o diário de hoje foi escrito', () => {
  const lista: ItemTrabalho[] = [
    lembrete({}), lembrete({ dia: '2026-12-17' }),
    demanda({ titulo: 'hoje', dia: hoje }), demanda({ titulo: 'amanhã', dia: '2026-12-17' }), demanda({ titulo: 'atrasada', dia: '2026-12-01' }),
  ];
  const r = fimDoExpediente(lista, hoje);
  expect(r.lembretes).toHaveLength(1);
  expect(r.demandas.map((d) => d.titulo)).toEqual(['atrasada', 'hoje']);
  expect(r.registroDeHoje).toBeUndefined();
  expect(fimDoExpediente([...lista, { ...base, id: 'r', tipo: 'registro', dia: hoje, texto: 'ok', marcas: [] }], hoje).registroDeHoje?.texto).toBe('ok');
});

test('link do WhatsApp com DDI do Brasil', () => {
  expect(linkWhatsApp('(11) 98765-4321')).toBe('https://wa.me/5511987654321');
  expect(linkWhatsApp('+55 11 98765-4321')).toBe('https://wa.me/5511987654321');
  expect(linkWhatsApp('1234')).toBeNull();
  expect(linkWhatsApp(undefined)).toBeNull();
});
