import { render, screen, within } from '@testing-library/react';
import App from '../../../src/App';
import { fonteFinancas } from '../../../src/modulos/financas/agenda';
import { repositoriosFinancas } from '../../../src/modulos/financas/nucleo/repositorios';
import { hojeISO } from '../../../src/nucleo/datas';
import { formatarReais } from '../../../src/nucleo/dinheiro';
import { bancoPronto } from '../../ajudantes';

beforeEach(() => { window.location.hash = '#/'; });

const mov = { tipo: 'despesa' as const, valor: 150000, descricao: 'Aluguel', contaId: 'c1' };
const regra = { tipo: 'despesa' as const, valor: 150000, descricao: 'Aluguel', contaId: 'c1', frequencia: 'mensal' as const };

test('ocorrência pendente vira item de dia inteiro com título e origem', async () => {
  const db = await bancoPronto();
  const r = await repositoriosFinancas(db).recorrencias.criar({ ...regra, inicio: '2026-12-05', geraDesde: '2026-12-05' }, 'r1');
  const itens = await fonteFinancas.itens('2026-12-01', '2026-12-31', db);
  expect(itens).toEqual([
    {
      chave: 'financas:rec:r1:2026-12-05',
      modulo: 'financas',
      titulo: `Aluguel (${formatarReais(150000)})`,
      inicio: '2026-12-05',
      diaInteiro: true,
      origem: { tabela: 'recorrencias', id: r.id },
    },
  ]);
  expect(itens[0].titulo).toContain('R$');
});

test('prevista aparece; efetivada e ignorada não', async () => {
  const db = await bancoPronto();
  const { movimentacoes } = repositoriosFinancas(db);
  const p = await movimentacoes.criar({ ...mov, data: '2026-12-20', situacao: 'prevista' });
  await movimentacoes.criar({ ...mov, data: '2026-12-21', situacao: 'efetivada' });
  await movimentacoes.criar({ ...mov, data: '2026-12-22', situacao: 'ignorada' });
  expect(await fonteFinancas.itens('2026-12-01', '2026-12-31', db)).toEqual([
    {
      chave: `financas:mov:${p.id}`,
      modulo: 'financas',
      titulo: `Aluguel (${formatarReais(150000)})`,
      inicio: '2026-12-20',
      diaInteiro: true,
      origem: { tabela: 'movimentacoes', id: p.id },
    },
  ]);
});

test('ocorrência confirmada ou pulada não aparece', async () => {
  const db = await bancoPronto();
  const { recorrencias, movimentacoes } = repositoriosFinancas(db);
  await recorrencias.criar({ ...regra, inicio: '2026-12-05', geraDesde: '2026-12-05' }, 'r1');
  await movimentacoes.criar({ ...mov, data: '2026-12-05', situacao: 'efetivada', recorrenciaId: 'r1' }, 'rec:r1:2026-12-05');
  expect(await fonteFinancas.itens('2026-12-01', '2026-12-31', db)).toEqual([]);
});

test('título cai para o nome da categoria, depois para Lançamento e Transferência', async () => {
  const db = await bancoPronto();
  const { categorias, movimentacoes } = repositoriosFinancas(db);
  const cat = await categorias.criar({ nome: 'Mercado', natureza: 'despesa', cor: '#000', ordem: 0, arquivada: false });
  await movimentacoes.criar({ ...mov, descricao: '', categoriaId: cat.id, data: '2026-12-10', situacao: 'prevista' });
  await movimentacoes.criar({ ...mov, descricao: '', data: '2026-12-11', situacao: 'prevista' });
  await movimentacoes.criar({ ...mov, tipo: 'transferencia', descricao: '', contaDestinoId: 'c2', data: '2026-12-12', situacao: 'prevista' });
  const r = formatarReais(150000);
  const titulos = (await fonteFinancas.itens('2026-12-01', '2026-12-31', db)).map((i) => i.titulo);
  // A fonte não garante ordem (itensNoIntervalo é quem ordena).
  expect([...titulos].sort()).toEqual([`Lançamento (${r})`, `Mercado (${r})`, `Transferência (${r})`].sort());
});

test('a tela Hoje mostra o item de finanças em "Agenda de hoje"', async () => {
  const db = await bancoPronto();
  const hoje = hojeISO();
  await repositoriosFinancas(db).recorrencias.criar({ ...regra, descricao: 'Internet', inicio: hoje, geraDesde: hoje });
  render(<App db={db} motor={null} />);
  const agenda = await screen.findByRole('region', { name: 'Agenda de hoje' });
  expect(await within(agenda).findByText(/Internet/)).toBeInTheDocument();
});
