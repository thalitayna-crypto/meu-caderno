import type { Curso, Foco, Projeto, Sessao } from '../../../src/modulos/estudos/modelo';
import {
  areaDaSessao, bloqueado, falas, focoAtual, formatarMinutos, historicoDeFocos, minutosPorArea, progressoDoProjeto, proximoTopico,
  reconhecerLink, sequencia, somaMinutos, trocas,
} from '../../../src/modulos/estudos/regras';

const base = { criadoEm: '2026-12-01T10:00:00Z', atualizadoEm: '2026-12-01T10:00:00Z', aparelho: 'a' };
let n = 0;
const sessao = (dia: string, minutos: number, m: Partial<Sessao> = {}): Sessao => ({ ...base, id: `s${++n}`, tipo: 'sessao', dia, minutos, ...m });
const foco = (periodo: 'semana' | 'mes', inicio: string, areaId: string, criadoEm: string): Foco =>
  ({ ...base, criadoEm, id: `f${++n}`, tipo: 'foco', periodo, inicio, areaId, checklist: [] });

test('formatarMinutos', () => {
  expect(formatarMinutos(0)).toBe('0 min');
  expect(formatarMinutos(45)).toBe('45 min');
  expect(formatarMinutos(60)).toBe('1h');
  expect(formatarMinutos(222)).toBe('3h42');
  expect(formatarMinutos(65)).toBe('1h05');
});

test('soma de minutos e minutos por área, com a área herdada do curso ou do projeto', () => {
  const curso = { id: 'c1', areaId: 'neuro' } as Curso;
  const projeto = { id: 'p1', areaId: 'inclusiva' } as Projeto;
  const s = [sessao('2026-12-14', 60, { cursoId: 'c1' }), sessao('2026-12-15', 30, { projetoId: 'p1' }), sessao('2026-12-15', 20, { areaId: 'neuro' }), sessao('2026-12-01', 100)];
  expect(areaDaSessao(s[0], [curso], [projeto])).toBe('neuro');
  expect(somaMinutos(s, '2026-12-14', '2026-12-20')).toBe(110);
  expect(minutosPorArea(s, [curso], [projeto], '2026-12-14', '2026-12-20')).toEqual(new Map([['neuro', 80], ['inclusiva', 30]]));
});

test('sequência de dias estudados termina hoje ou ontem', () => {
  const s = [sessao('2026-12-13', 10), sessao('2026-12-14', 20), sessao('2026-12-15', 5)];
  expect(sequencia(s, '2026-12-16')).toBe(3);
  expect(sequencia([...s, sessao('2026-12-16', 15)], '2026-12-16')).toBe(4);
  expect(sequencia(s, '2026-12-17')).toBe(0);
  expect(sequencia([sessao('2026-12-16', 0, { estudei: 'só anotação' })], '2026-12-16')).toBe(0);
});

test('foco atual é o último escolhido no período; trocas contam as mudanças', () => {
  const f = [
    foco('semana', '2026-12-14', 'neuro', '2026-12-14T10:00:00Z'),
    foco('semana', '2026-12-14', 'inclusiva', '2026-12-15T10:00:00Z'),
    foco('semana', '2026-12-07', 'arte', '2026-12-07T10:00:00Z'),
    foco('mes', '2026-12-01', 'neuro', '2026-12-01T10:00:00Z'),
  ];
  expect(focoAtual(f, 'semana', '2026-12-14')?.areaId).toBe('inclusiva');
  expect(focoAtual(f, 'mes', '2026-12-01')?.areaId).toBe('neuro');
  expect(focoAtual(f, 'mes', '2026-11-01')).toBeUndefined();
  expect(trocas(f, 'semana', '2026-12-14')).toBe(1);
});

test('histórico de hiperfocos traz o período, a área e as horas nela', () => {
  const f = [foco('semana', '2026-12-07', 'arte', '2026-12-07T10:00:00Z'), foco('semana', '2026-12-14', 'neuro', '2026-12-14T10:00:00Z')];
  const s = [sessao('2026-12-08', 90, { areaId: 'arte' }), sessao('2026-12-09', 30, { areaId: 'neuro' }), sessao('2026-12-15', 60, { areaId: 'neuro' })];
  expect(historicoDeFocos(f, s, [], [], 'semana')).toEqual([
    { inicio: '2026-12-14', fim: '2026-12-20', areaIds: ['neuro'], minutos: 60, total: 60 },
    { inicio: '2026-12-07', fim: '2026-12-13', areaIds: ['arte'], minutos: 90, total: 120 },
  ]);
});

test('projeto: progresso, próximo tópico e bloqueio no modo sequencial', () => {
  const p = { modo: 'sequencial', topicos: [{ id: '1', texto: 'A', feito: true }, { id: '2', texto: 'B', feito: false }, { id: '3', texto: 'C', feito: false }] } as Projeto;
  expect(progressoDoProjeto(p)).toBe(33);
  expect(proximoTopico(p)?.texto).toBe('B');
  expect(bloqueado(p, 1)).toBe(false);
  expect(bloqueado(p, 2)).toBe(true);
  expect(bloqueado({ ...p, modo: 'livre' }, 2)).toBe(false);
});

test('o robô fala do que importa primeiro', () => {
  const vazio = { focoSemana: undefined, focoMes: undefined, minSemana: 0, minHoje: 0, minOntem: 0, meta: 300, cursosAtivos: 0, projetosAtivos: 0, sequencia: 0, trocasMes: 0, temAlgo: false };
  expect(falas(vazio)[0]).toMatchObject({ humor: 'surpreso', texto: 'Me conta o que você quer aprender… Eu organizo com você.' });
  expect(falas({ ...vazio, temAlgo: true })[0].texto).toBe('Qual vai ser o foco dessa semana?');
  const cheio = { ...vazio, temAlgo: true, focoSemana: 'Educação Especial', minSemana: 222, cursosAtivos: 1, projetosAtivos: 2, sequencia: 3, trocasMes: 4, focoMes: 'Neurociência' };
  const textos = falas(cheio).map((f) => f.texto);
  expect(textos[0]).toBe('Seu cérebro está em modo Educação Especial essa semana. Já foram 3h42. Continua?');
  expect(textos).toContain('Você tem 1 curso ativo e 2 mini-projetos. Quer focar em qual agora?');
  expect(textos).toContain('3 dias seguidos estudando. Bora manter?');
  expect(textos).toContain('Hiperfoco do mês mudou 4 vezes. Eu estou de olho… 👀');
  expect(falas({ ...cheio, minSemana: 300 })[0]).toMatchObject({ humor: 'orgulhoso' });
});

test('reconhece links do Drive, YouTube e PDF', () => {
  expect(reconhecerLink('https://drive.google.com/drive/folders/abc')).toEqual({ formato: 'drive', rotulo: 'Pasta do Drive' });
  expect(reconhecerLink('https://docs.google.com/document/d/x/edit')).toEqual({ formato: 'drive', rotulo: 'Documento Google' });
  expect(reconhecerLink('https://docs.google.com/spreadsheets/d/x')).toEqual({ formato: 'drive', rotulo: 'Planilha Google' });
  expect(reconhecerLink('https://www.youtube.com/playlist?list=1')).toEqual({ formato: 'playlist', rotulo: 'Playlist do YouTube' });
  expect(reconhecerLink('https://youtu.be/abc')).toEqual({ formato: 'video', rotulo: 'Vídeo do YouTube' });
  expect(reconhecerLink('https://site.com/artigo.pdf')).toEqual({ formato: 'leitura', rotulo: 'PDF' });
  expect(reconhecerLink('https://site.com')).toBeNull();
});
