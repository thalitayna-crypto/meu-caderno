import type { Producao } from '../../../src/modulos/academica/modelo';
import {
  buscasProntas, duplicar, grupoDoStatus, marcasDoMes, progressoMeta, proximoPrazo, proximosPrazos, referencia, resumoDoAno, textoFaltam, urgente, valores,
} from '../../../src/modulos/academica/regras';

const hoje = '2026-12-16';
let n = 0;
function prod(m: Partial<Producao> = {}): Producao {
  n++;
  return {
    id: `p${n}`, criadoEm: '', atualizadoEm: '', aparelho: 'a', tipo: 'producao', titulo: `Trabalho ${n}`, formato: 'resumo-expandido',
    veiculo: 'anais', status: 'escrita', sozinha: true, autores: [], prazos: [], custos: [], ano: 2026, ...m,
  };
}

test('textoFaltam fala quantos dias faltam ou passaram', () => {
  expect(textoFaltam('2026-12-16', hoje)).toBe('Hoje');
  expect(textoFaltam('2026-12-17', hoje)).toBe('Amanhã');
  expect(textoFaltam('2026-12-21', hoje)).toBe('Faltam 5 dias');
  expect(textoFaltam('2026-12-15', hoje)).toBe('Venceu ontem');
  expect(textoFaltam('2026-12-12', hoje)).toBe('Venceu há 4 dias');
});

test('próximos prazos: atrasados e os dos próximos 14 dias, sem feitos nem trabalhos encerrados', () => {
  const a = prod({ prazos: [
    { id: 'x1', tipo: 'resumo', dia: '2026-12-20', feito: false },
    { id: 'x2', tipo: 'inscricao', dia: '2026-12-14', feito: false },
    { id: 'x3', tipo: 'completo', dia: '2027-01-20', feito: false },
    { id: 'x4', tipo: 'final', dia: '2026-12-18', feito: true },
  ] });
  const b = prod({ status: 'desistiu', prazos: [{ id: 'y1', tipo: 'resumo', dia: '2026-12-17', feito: false }] });
  expect(proximosPrazos([a, b], hoje).map((p) => p.prazo.id)).toEqual(['x2', 'x1']);
  expect(proximoPrazo(a, hoje)?.id).toBe('x2');
  expect(urgente(a, hoje)).toBe(true);
  expect(urgente(prod({ prazos: [{ id: 'z', tipo: 'resumo', dia: '2026-12-25', feito: false }] }), hoje)).toBe(false);
});

test('resumo do ano conta submetidos, aceitos, publicados e periódicos', () => {
  const lista = [
    prod({ status: 'ideia' }), prod({ status: 'submetido' }), prod({ status: 'rejeitado' }),
    prod({ status: 'aceito' }), prod({ status: 'publicado', veiculo: 'periodico' }), prod({ status: 'publicado', ano: 2025 }),
  ];
  expect(resumoDoAno(lista, 2026)).toEqual({ submetidos: 4, aceitos: 2, publicados: 1, periodico: 1 });
  expect(progressoMeta({ criterio: 'aceitos', alvo: 3, ano: 2026 }, lista)).toEqual({ feito: 2, alvo: 3, pct: 67 });
  expect(grupoDoStatus('avaliacao')).toBe('aguardando');
});

test('valores: a pagar (qualquer ano) e pago no ano', () => {
  const lista = [
    prod({ custos: [
      { id: 'c1', descricao: 'Inscrição', valor: 12000, situacao: 'pendente', vencimento: '2026-12-20' },
      { id: 'c2', descricao: 'Hospedagem', valor: 30000, situacao: 'pago' },
      { id: 'c3', descricao: 'Certificado', valor: 1000, situacao: 'isento' },
    ] }),
    prod({ ano: 2025, custos: [{ id: 'c4', descricao: 'Inscrição', valor: 5000, situacao: 'pago' }] }),
  ];
  expect(valores(lista, 2026)).toEqual({ aPagar: 12000, pagoNoAno: 30000, pendentes: 1 });
});

test('marcas do mês trazem prazos e custos a vencer, com grupo de cor', () => {
  const p = prod({
    prazos: [{ id: 'r', tipo: 'resumo', dia: '2026-12-20', feito: false }, { id: 'e', tipo: 'evento', dia: '2027-02-01', feito: false }],
    custos: [{ id: 'c', descricao: 'Inscrição', valor: 100, situacao: 'pendente', vencimento: '2026-12-20' }],
  });
  const m = marcasDoMes([p], '2026-12-01', '2026-12-31');
  expect([...m.keys()]).toEqual(['2026-12-20']);
  expect(m.get('2026-12-20')!.map((x) => [x.grupo, x.titulo])).toEqual([['submissao', 'Submissão do resumo'], ['pagamento', 'Pagar: Inscrição']]);
});

test('duplicar zera o andamento e os pagamentos', () => {
  const p = prod({
    status: 'aceito', parecer: 'Ótimo', linkPublicacao: 'x',
    prazos: [{ id: 'r', tipo: 'resumo', dia: '2026-12-20', feito: true }],
    custos: [{ id: 'c', descricao: 'Inscrição', valor: 100, situacao: 'pago', movimentacaoId: 'm1' }],
  });
  const d = duplicar(p);
  expect(d.titulo).toBe(`${p.titulo} (cópia)`);
  expect(d.status).toBe('ideia');
  expect(d.prazos[0]).toMatchObject({ tipo: 'resumo', feito: false });
  expect(d.prazos[0].id).not.toBe('r');
  expect(d.custos[0]).toMatchObject({ situacao: 'pendente', movimentacaoId: undefined });
  expect(d).not.toHaveProperty('id');
  expect(d.parecer).toBeUndefined();
});

test('referência simples para o currículo', () => {
  const p = prod({ titulo: 'Brincar e aprender', evento: 'CONEDU', sozinha: false, autores: [{ id: '1', nome: 'Ana Souza', eu: true }, { id: '2', nome: 'Bia Lima' }] });
  expect(referencia(p)).toBe('Ana Souza; Bia Lima. Brincar e aprender. CONEDU, 2026.');
});

test('buscas prontas abrem o Google com a pesquisa da área', () => {
  const b = buscasProntas(2027);
  expect(b.length).toBeGreaterThanOrEqual(4);
  expect(b[0].url).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
  expect(decodeURIComponent(b[0].url)).toContain('2027');
});
