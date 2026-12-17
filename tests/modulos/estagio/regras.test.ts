import type { ConfigEstagio, DiaDeEstagio, Documento } from '../../../src/modulos/estagio/modelo';
import { checklistCompleto, falasEstagio, fimPrevisto, formatarHoras, horasCumpridas, horasDoDia, paginas, prazoDoRelatorio, progressoDocumentos } from '../../../src/modulos/estagio/regras';

// 2027-03-01 é uma segunda-feira.
const cfg: ConfigEstagio = { tipo: 'config', estagio: 'III', diasSemana: [1, 3], horasPorDia: 5, inicio: '2027-03-01', cargaTotal: 60, prazoRelatorioDias: 20 };
const dia = (d: string, m: Partial<DiaDeEstagio> = {}): DiaDeEstagio => ({ tipo: 'dia', estagio: 'III', dia: d, regencia: false, ...m });
const doc = (nome: string, status: Documento['status'], m: Partial<Documento> = {}): Documento => ({ tipo: 'documento', estagio: 'III', nome, status, checklist: [], ordem: 0, ...m });

test('horas do dia pela entrada e saída; sem elas, a carga prevista', () => {
  expect(horasDoDia({ entrada: '07:30', saida: '12:00' }, 5)).toBe(4.5);
  expect(horasDoDia({}, 5)).toBe(5);
  expect(horasCumpridas([dia('2027-03-01', { entrada: '07:00', saida: '13:00' }), dia('2027-03-03')], cfg)).toBe(11);
  expect(formatarHoras(4.5)).toBe('4h30');
  expect(formatarHoras(60)).toBe('60h');
});

test('previsão de término: 60h com 2 dias de 5h por semana dá 12 dias de estágio', () => {
  // seg e qua a partir de 01/03: o 12º dia é quarta, 07/04.
  expect(fimPrevisto(cfg, [], '2027-02-15')).toBe('2027-04-07');
  expect(prazoDoRelatorio(cfg, '2027-04-07')).toBe('2027-04-27');
  // Quando as horas registradas fecham a carga, o fim é o dia em que fecharam.
  const doze = ['01', '03', '08', '10', '15', '17', '22', '24', '29', '31'].map((d) => dia(`2027-03-${d}`, { entrada: '07:00', saida: '13:00' }));
  expect(horasCumpridas(doze, cfg)).toBe(60);
  expect(fimPrevisto(cfg, doze, '2027-04-01')).toBe('2027-03-31');
});

test('documentos: "não se aplica" sai da conta e o checklist precisa estar completo', () => {
  expect(progressoDocumentos([doc('TCE', 'concluido'), doc('Aceite', 'pendente'), doc('Seguro', 'nao-se-aplica')])).toEqual({ concluidos: 1, total: 2 });
  expect(checklistCompleto({ checklist: [{ id: 'a', texto: 'x', feito: true }, { id: 'b', texto: 'y', feito: false }] })).toBe(false);
  expect(paginas('a'.repeat(5000))).toBe(2);
  expect(paginas('')).toBe(0);
});

test('o robô fala de assinaturas, do dia de estágio, das horas e da aula no mesmo dia', () => {
  const docs = [doc('TCE', 'assinatura-ies'), doc('Termo de Aceite', 'assinatura-unidade'), doc('Ficha de Frequência', 'assinatura-unidade')];
  const textos = falasEstagio({ hoje: '2027-03-03', cfg, docs, dias: [dia('2027-03-01')], notas: [], aulasHoje: ['Estágio III – Gestão Escolar'] }).map((f) => f.texto);
  expect(textos).toContain('Hoje é dia de estágio. Já registrou as atividades?');
  expect(textos).toContain('Atenção: você tem aula (Estágio III – Gestão Escolar) e estágio no mesmo dia.');
  expect(textos).toContain('Você tem 2 documentos com assinatura pendente da Unidade Concedente.');
  expect(textos).toContain('TCE ainda está aguardando assinatura da IES.');
  expect(textos).toContain('Faltam 55h para completar as 60h.');
  expect(textos).toContain('Registre o que aconteceu hoje. Depois fica muito mais fácil escrever o relatório.');
});
