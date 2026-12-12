import { render, screen } from '@testing-library/react';
import App from '../src/App';

test('mostra o nome do app', () => {
  render(<App />);
  expect(screen.getByText('Meu Caderno')).toBeInTheDocument();
});
