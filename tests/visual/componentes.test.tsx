import { render, screen } from '@testing-library/react';
import { SemanaRastro } from '../../src/visual/componentes/SemanaRastro';
import { CartaoSaudacao } from '../../src/visual/componentes/CartaoSaudacao';
import { EstadoVazio } from '../../src/visual/componentes/EstadoVazio';
import { MolduraAgenda } from '../../src/visual/componentes/MolduraAgenda';
import { semanaDe } from '../../src/nucleo/datas';

test('SemanaRastro marca passado, hoje e futuro e mostra uma bolinha por item', () => {
  const dias = semanaDe('2026-12-12', 'segunda'); // 07 a 13
  const { container } = render(<SemanaRastro dias={dias} hoje="2026-12-12" marcas={{ '2026-12-10': ['faculdade', 'estudos'] }} />);
  const pilula = (n: number) => container.querySelector(`[data-dia="2026-12-${String(n).padStart(2, '0')}"]`)!;
  expect(pilula(12)).toHaveAttribute('data-estado', 'hoje');
  for (const n of [7, 8, 9, 10, 11]) expect(pilula(n)).toHaveAttribute('data-estado', 'passado');
  expect(pilula(13)).toHaveAttribute('data-estado', 'futuro');
  expect(pilula(10).querySelectorAll('.semana-marca')).toHaveLength(2);
  expect(pilula(12)).toHaveAttribute('aria-current', 'date');
});

test('CartaoSaudacao usa o nome e a data por extenso', () => {
  render(<CartaoSaudacao saudacao="Bom dia!" nome="Ana" dia="2026-12-12" resumo="2 compromissos hoje." />);
  expect(screen.getByRole('heading', { name: 'Bom dia, Ana!' })).toBeInTheDocument();
  expect(screen.getByText('Sábado, 12 de dezembro.')).toBeInTheDocument();
  expect(screen.getByText(/2 compromissos hoje\./)).toBeInTheDocument();
});

test('CartaoSaudacao sem nome mostra só a saudação', () => {
  render(<CartaoSaudacao saudacao="Boa noite!" dia="2026-12-12" resumo="" />);
  expect(screen.getByRole('heading', { name: 'Boa noite!' })).toBeInTheDocument();
});

test('EstadoVazio mostra título e texto', () => {
  render(<EstadoVazio titulo="Nada marcado para hoje" texto="Um dia livre também faz parte da agenda." />);
  expect(screen.getByRole('heading', { name: 'Nada marcado para hoje' })).toBeInTheDocument();
  expect(screen.getByText('Um dia livre também faz parte da agenda.')).toBeInTheDocument();
});

test('MolduraAgenda mostra o título e o conteúdo', () => {
  render(<MolduraAgenda titulo="Agenda de hoje"><p>item</p></MolduraAgenda>);
  expect(screen.getByRole('heading', { name: 'Agenda de hoje' })).toBeInTheDocument();
  expect(screen.getByText('item')).toBeInTheDocument();
});

test('EstadoVazio mostra o droide tranquilo', () => {
  const { container } = render(<EstadoVazio titulo="t" texto="x" />);
  expect(container.querySelector('[data-mascote="droide"]')).toHaveAttribute('data-humor', 'tranquilo');
});

test('SemanaRastro põe o droide no dia de hoje', () => {
  const { container } = render(<SemanaRastro dias={semanaDe('2026-12-12', 'segunda')} hoje="2026-12-12" marcas={{}} />);
  expect(container.querySelector('.droide-no-rastro [data-mascote="droide"]')).not.toBeNull();
});

test('CartaoSaudacao é limpa: sem moldura postal nem laço', () => {
  const { container } = render(<CartaoSaudacao saudacao="Bom dia!" dia="2026-12-12" resumo="" />);
  expect(container.querySelector('.vichy')).toBeNull();
  expect(container.querySelector('svg')).toBeNull();
});
