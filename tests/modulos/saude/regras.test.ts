import type { Evento, Medico, Rotina } from '../../../src/modulos/saude/modelo';
import {
  avaliacaoDoMedico, contatoWhatsapp, eventosDoDia, falasSaude, proximaData, proximoEvento, situacaoDaRotina, textoQuando,
} from '../../../src/modulos/saude/regras';

const base = { criadoEm: '2026-01-01T00:00:00Z', atualizadoEm: '2026-01-01T00:00:00Z', aparelho: 'a' };
let n = 0;
const ev = (dia: string, m: Partial<Evento> = {}): Evento => ({ ...base, id: `e${++n}`, tipo: 'evento', categoria: 'consulta', dia, status: 'agendado', checklist: [], ...m });
const rot = (m: Partial<Rotina>): Rotina => ({ ...base, id: `r${++n}`, tipo: 'rotina', nome: 'Sangue', frequenciaMeses: 12, ...m });
const med = { ...base, id: 'm1', tipo: 'medico', nome: 'Dra. Mariana', especialidade: 'Dermatologia', unidade: 'Boa Viagem', atendimento: 'plano', confianca: true } as Medico;

test('próxima data e situação da rotina', () => {
  expect(proximaData(rot({ ultima: '2026-01-31', frequenciaMeses: 1 }))).toBe('2026-02-28');
  expect(proximaData(rot({}))).toBeUndefined();
  expect(situacaoDaRotina(rot({ ultima: '2025-10-16' }), '2026-12-16')).toEqual({ status: 'atrasado', texto: 'Atrasado há 2 meses', proxima: '2026-10-16' });
  expect(situacaoDaRotina(rot({ ultima: '2026-01-01' }), '2026-12-16')).toMatchObject({ status: 'proximo', texto: 'Vence em 16 dias' });
  expect(situacaoDaRotina(rot({ ultima: '2026-06-01' }), '2026-12-16')).toMatchObject({ status: 'em-dia', texto: 'Próxima em junho de 2027' });
  expect(situacaoDaRotina(rot({}), '2026-12-16')).toEqual({ status: 'sem-registro', texto: 'Ainda sem registro' });
  expect(situacaoDaRotina(rot({ ultima: '2025-12-10' }), '2026-12-16').texto).toBe('Atrasado há 6 dias');
});

test('eventos do dia (agendados, por hora) e próximo evento', () => {
  const e = [ev('2026-12-16', { hora: '15:00' }), ev('2026-12-16', { hora: '08:30' }), ev('2026-12-16', { status: 'cancelado' }), ev('2026-12-22'), ev('2026-12-10')];
  expect(eventosDoDia(e, '2026-12-16').map((x) => x.hora)).toEqual(['08:30', '15:00']);
  expect(proximoEvento(e, '2026-12-16')?.dia).toBe('2026-12-22');
  expect(textoQuando('2026-12-22', '2026-12-16')).toBe('daqui a 6 dias');
  expect(textoQuando('2026-12-17', '2026-12-16')).toBe('amanhã');
});

test('avaliação média do médico e quantas consultas', () => {
  const e = [ev('2026-01-01', { medicoId: 'm1', status: 'realizado', avaliacao: 5 }), ev('2026-03-01', { medicoId: 'm1', status: 'realizado', avaliacao: 4 }),
    ev('2026-05-01', { medicoId: 'm1', status: 'realizado' }), ev('2026-12-30', { medicoId: 'm1' })];
  expect(avaliacaoDoMedico(e, 'm1')).toEqual({ media: 4.5, avaliacoes: 2, consultas: 3 });
  expect(avaliacaoDoMedico(e, 'outro')).toEqual({ media: undefined, avaliacoes: 0, consultas: 0 });
});

test('link de WhatsApp só com números, com DDI 55', () => {
  expect(contatoWhatsapp('(81) 99999-1234')).toBe('https://wa.me/5581999991234');
  expect(contatoWhatsapp('+55 81 99999-1234')).toBe('https://wa.me/5581999991234');
  expect(contatoWhatsapp('123')).toBeNull();
});

test('o robô fala com calma, do mais urgente ao menos', () => {
  const hoje = '2026-12-16';
  const nada = falasSaude({ hoje, eventos: [], medicos: [], rotinas: [], plano: undefined });
  expect(nada[0].texto).toBe('Vamos montar sua rede de confiança? Comece pelo primeiro médico.');

  const consulta = ev(hoje, { hora: '15:00', medicoId: 'm1', local: 'Boa Viagem' });
  const comConsulta = falasSaude({ hoje, eventos: [consulta], medicos: [med], rotinas: [], plano: undefined });
  expect(comConsulta[0]).toMatchObject({ texto: 'Você tem consulta hoje às 15:00 com Dra. Mariana (Dermatologia) em Boa Viagem.', humor: 'tranquilo' });
  expect(comConsulta.map((f) => f.texto)).toContain('Não esqueça de levar a carteirinha e um documento com foto.');

  const sem = falasSaude({ hoje, eventos: [ev('2026-12-22', { categoria: 'exame', titulo: 'Hemograma', preparo: 'Jejum de 8h' })], medicos: [med], rotinas: [rot({ nome: 'Exame de sangue', ultima: '2025-10-16' })], plano: undefined });
  expect(sem.map((f) => f.texto)).toEqual(expect.arrayContaining([
    'Lembrete: Exame de sangue está atrasado há 2 meses.',
    'Nenhuma consulta hoje. A próxima é daqui a 6 dias: Hemograma.',
  ]));
  expect(sem[0].humor).toBe('preocupado');

  const amanha = falasSaude({ hoje, eventos: [ev('2026-12-17', { categoria: 'exame', titulo: 'Hemograma', preparo: 'Jejum de 8h' })], medicos: [], rotinas: [], plano: undefined });
  expect(amanha.map((f) => f.texto)).toContain('Amanhã tem Hemograma. Preparo: Jejum de 8h.');
});
