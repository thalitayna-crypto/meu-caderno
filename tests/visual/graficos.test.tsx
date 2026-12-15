import { render, screen } from '@testing-library/react';
import { BarrasAgrupadas } from '../../src/visual/graficos/BarrasAgrupadas';
import { BarrasHorizontais } from '../../src/visual/graficos/BarrasHorizontais';
import { Linha } from '../../src/visual/graficos/Linha';

const semEspacoRigido = (t: string | null) => (t ?? '').replace(/\u00a0/g, ' ');
const titulos = (c: HTMLElement) => [...c.querySelectorAll('svg title')].map((t) => semEspacoRigido(t.textContent));

test('BarrasHorizontais descreve cada barra com rótulo e valor', () => {
  const { container } = render(
    <BarrasHorizontais titulo="Gastos por categoria" itens={[
      { rotulo: 'Mercado', valor: 7000, cor: '#E46F8E' },
      { rotulo: 'Lazer', valor: 3500, cor: '#F2A3B8' },
    ]} />,
  );
  expect(screen.getByText('Gastos por categoria').tagName).toBe('FIGCAPTION');
  expect(titulos(container)).toEqual(expect.arrayContaining(['Mercado: R$ 70,00', 'Lazer: R$ 35,00']));
  expect(container.querySelector('svg')).toHaveAttribute('role', 'img');
  expect(container.querySelector('svg')!.getAttribute('aria-label')).toContain('Mercado');
});

test('BarrasHorizontais: a largura das barras é proporcional ao valor', () => {
  const { container } = render(
    <BarrasHorizontais titulo="t" itens={[
      { rotulo: 'Mercado', valor: 7000, cor: '#E46F8E' },
      { rotulo: 'Lazer', valor: 3500, cor: '#F2A3B8' },
    ]} />,
  );
  const [a, b] = [...container.querySelectorAll('rect[data-barra]')].map((r) => Number(r.getAttribute('width')));
  expect(a).toBeGreaterThan(0);
  expect(a).toBeCloseTo(b * 2, 5);
});

test('BarrasHorizontais sem itens ou só com zeros mostra o estado vazio e nenhum svg', () => {
  const { container, rerender } = render(<BarrasHorizontais titulo="t" itens={[]} />);
  expect(container.querySelector('figure > svg')).toBeNull();
  expect(screen.getByText('Ainda sem dados')).toBeInTheDocument();
  rerender(<BarrasHorizontais titulo="t" itens={[{ rotulo: 'A', valor: 0, cor: '#E46F8E' }]} />);
  expect(container.querySelector('figure > svg')).toBeNull();
});

test('BarrasAgrupadas desenha uma barra por série em cada grupo, com legenda', () => {
  const { container } = render(
    <BarrasAgrupadas titulo="Receitas e despesas" grupos={[
      { rotulo: 'Out', valores: [{ serie: 'Receitas', valor: 10000, cor: '#E46F8E' }, { serie: 'Despesas', valor: 5000, cor: '#7A1F3D' }] },
      { rotulo: 'Nov', valores: [{ serie: 'Receitas', valor: 8000, cor: '#E46F8E' }, { serie: 'Despesas', valor: 6000, cor: '#7A1F3D' }] },
    ]} />,
  );
  expect(container.querySelectorAll('rect[data-barra]')).toHaveLength(4);
  expect(titulos(container)).toContain('Out, Receitas: R$ 100,00');
  expect(screen.getByText('Despesas', { selector: '.grafico-legenda *' })).toBeInTheDocument();
  const larguras = [...container.querySelectorAll('rect[data-barra]')].map((r) => Number(r.getAttribute('height')));
  expect(larguras[0]).toBeCloseTo(larguras[1] * 2, 5);
});

test('BarrasAgrupadas sem dados mostra o estado vazio', () => {
  const { container } = render(<BarrasAgrupadas titulo="t" grupos={[]} />);
  expect(container.querySelector('figure > svg')).toBeNull();
  expect(screen.getByText('Ainda sem dados')).toBeInTheDocument();
});

test('Linha com valores negativos desenha o eixo do zero', () => {
  const { container } = render(<Linha titulo="Saldo" pontos={[
    { rotulo: '1', valor: -2000 }, { rotulo: '2', valor: 3000 }, { rotulo: '3', valor: 1000 },
  ]} />);
  expect(container.querySelector('[data-eixo-zero]')).not.toBeNull();
  expect(container.querySelector('path[data-linha]')).not.toBeNull();
  expect(titulos(container)).toContain('1: -R$ 20,00');
});

test('Linha só com valores positivos não desenha o eixo do zero; sem pontos mostra estado vazio', () => {
  const { container, rerender } = render(<Linha titulo="Saldo" pontos={[{ rotulo: '1', valor: 1000 }, { rotulo: '2', valor: 2000 }]} />);
  expect(container.querySelector('[data-eixo-zero]')).toBeNull();
  rerender(<Linha titulo="Saldo" pontos={[]} />);
  expect(container.querySelector('figure > svg')).toBeNull();
  expect(screen.getByText('Ainda sem dados')).toBeInTheDocument();
});

test('o aro dos pontos da Linha tem a cor do cartão branco, sem halo azul', () => {
  const { container } = render(<Linha titulo="Saldo" pontos={[{ rotulo: '1', valor: 1000 }, { rotulo: '2', valor: 2000 }]} />);
  const pontos = [...container.querySelectorAll('[data-ponto]')];
  expect(pontos.length).toBe(2);
  for (const p of pontos) expect(p).toHaveAttribute('stroke', 'var(--branco)');
});
