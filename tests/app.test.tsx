import { render, screen } from '@testing-library/react';
import App from '../src/App';
import { bancoPronto } from './ajudantes';

test('mostra o nome do app', async () => {
  render(<App db={await bancoPronto()} motor={null} />);
  expect(await screen.findByRole('link', { name: /Thali's Life/ })).toBeInTheDocument();
});
