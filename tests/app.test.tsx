import { render, screen } from '@testing-library/react';
import App from '../src/App';
import { criarBanco } from '../src/nucleo/banco/banco';

test('mostra o nome do app', async () => {
  render(<App db={criarBanco('app-fumaca')} motor={null} />);
  expect(await screen.findByRole('link', { name: /Meu Caderno/ })).toBeInTheDocument();
});
