import { bancoPronto } from '../../ajudantes';
import { criarBanco } from '../../../src/nucleo/banco/banco';
import { lerPreferencias, salvarPreferencias } from '../../../src/nucleo/banco/preferencias';
import {
  gerarInstantaneo, gravarInstantaneo, lerArquivo, resumir, nomeDoArquivoDeBackup, ErroDeArquivo,
} from '../../../src/nucleo/sincronizacao/instantaneo';
import type { Instantaneo, RegistroBase } from '../../../src/nucleo/banco/tipos';

test('ida e volta: exportar e importar num banco novo dá os mesmos dados', async () => {
  const a = criarBanco('inst-a');
  await salvarPreferencias(a, { nome: 'Ana', primeiroDia: 'domingo' });
  const texto = JSON.stringify(await gerarInstantaneo(a));
  const b = criarBanco('inst-b');
  await gravarInstantaneo(b, lerArquivo(texto));
  expect(await lerPreferencias(b)).toEqual(await lerPreferencias(a));
});

describe('arquivos inválidos são recusados sem mudar nada', () => {
  test.each([
    ['{quebrado', "Este arquivo não é um backup do Thali's Life."],
    ['{"formato":"outro"}', "Este arquivo não é um backup do Thali's Life."],
    ['{"formato":"meu-caderno","versaoEsquema":1,"geradoEm":"x","tabelas":{"preferencias":"oi"}}', "Este arquivo não é um backup do Thali's Life."],
    ['{"formato":"meu-caderno","versaoEsquema":99,"geradoEm":"x","tabelas":{}}', 'Este backup foi feito numa versão mais nova do app. Atualize o app e tente de novo.'],
  ])('%s', async (texto, mensagem) => {
    const db = criarBanco(`inst-ruim-${mensagem.length}-${texto.length}`);
    await salvarPreferencias(db, { nome: 'Bia' });
    const antes = await gerarInstantaneo(db);
    expect(() => lerArquivo(texto)).toThrow(ErroDeArquivo);
    expect(() => lerArquivo(texto)).toThrow(mensagem);
    expect((await gerarInstantaneo(db)).tabelas).toEqual(antes.tabelas);
  });
});

test('resumir conta o que muda', () => {
  const r = (id: string, t: string, extra: Partial<RegistroBase> = {}): RegistroBase =>
    ({ id, criadoEm: 't', atualizadoEm: t, aparelho: 'a', ...extra });
  const i = (regs: RegistroBase[]): Instantaneo => ({ formato: 'meu-caderno', versaoEsquema: 1, geradoEm: 'x', tabelas: { n: regs } });
  const atual = i([r('1', 'a'), r('2', 'a'), r('3', 'a')]);
  const resultado = i([r('1', 'a'), r('2', 'b'), r('3', 'b', { excluidoEm: 'b' }), r('4', 'b')]);
  expect(resumir(atual, resultado)).toEqual({ adicionar: 1, atualizar: 1, excluir: 1 });
});

test('nome do arquivo de backup', () => {
  expect(nomeDoArquivoDeBackup(new Date('2026-12-12T17:30:00Z'))).toBe('meu-caderno-2026-12-12-1430.json');
});

test('o arquivo gerado já sai na versão 9 do esquema, com as tabelas de todas as áreas', async () => {
  const inst = await gerarInstantaneo(await bancoPronto());
  expect(inst.versaoEsquema).toBe(9);
  expect(Object.keys(inst.tabelas)).toEqual(expect.arrayContaining(['contas', 'movimentacoes', 'compromissos', 'disciplinas', 'avaliacoes', 'trabalhoItens', 'academico', 'estudos', 'saude', 'estagio']));
});

test('um app na versão 9 aceita arquivos das versões 2 a 9 e recusa o da versão 10', () => {
  const com = (v: number) => JSON.stringify({ formato: 'meu-caderno', versaoEsquema: v, geradoEm: 'x', tabelas: {} });
  expect(() => lerArquivo(com(2))).not.toThrow();
  expect(() => lerArquivo(com(3))).not.toThrow();
  expect(() => lerArquivo(com(4))).not.toThrow();
  expect(() => lerArquivo(com(5))).not.toThrow();
  expect(() => lerArquivo(com(6))).not.toThrow();
  expect(() => lerArquivo(com(7))).not.toThrow();
  expect(() => lerArquivo(com(8))).not.toThrow();
  expect(() => lerArquivo(com(9))).not.toThrow();
  expect(() => lerArquivo(com(10))).toThrow('versão mais nova');
});
