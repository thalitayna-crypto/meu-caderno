import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { Droide } from '../../src/visual/componentes/Droide';

const svg = (c: HTMLElement) => c.querySelector('svg[data-mascote="droide"]')!;

test('sem título é decorativo', () => {
  const { container } = render(<Droide />);
  expect(svg(container)).toHaveAttribute('aria-hidden', 'true');
  expect(svg(container)).not.toHaveAttribute('role');
});

test('com título vira imagem', () => {
  render(<Droide titulo="Droide" />);
  expect(screen.getByRole('img', { name: 'Droide' })).toBeInTheDocument();
});

test('humor padrão é tranquilo', () => {
  const { container } = render(<Droide />);
  expect(svg(container)).toHaveAttribute('data-humor', 'tranquilo');
});

test('preocupado tem a luz que pisca e a gotinha', () => {
  const { container } = render(<Droide humor="preocupado" />);
  expect(container.querySelector('.droide-luz-pisca')).not.toBeNull();
  expect(container.querySelector('.droide-gota')).not.toBeNull();
});

test('feliz tem a estrelinha e pula', () => {
  const { container } = render(<Droide humor="feliz" />);
  expect(container.querySelector('.droide-estrela')).not.toBeNull();
  expect(svg(container)).toHaveClass('droide-pula');
});

test('animações só sem preferência por menos movimento, e nunca em loop', () => {
  const css = readFileSync(join(__dirname, '..', '..', 'src', 'visual', 'componentes.css'), 'utf-8');
  const inicio = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  expect(inicio).toBeGreaterThan(-1);
  const linhas = css.split('\n');
  let pos = 0;
  for (const linha of linhas) {
    if (/\.droide-[\w-]+[^{]*\{[^}]*animation:/.test(linha)) expect(pos).toBeGreaterThan(inicio);
    pos += linha.length + 1;
  }
  expect(css).not.toMatch(/droide[^}]*infinite/);
});
