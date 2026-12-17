import { render, screen } from '@testing-library/react';
import App from '../../src/App';
import { bancoPronto } from '../ajudantes';
import { salvarPreferencias } from '../../src/nucleo/banco/preferencias';

const novoBanco = () => bancoPronto();

beforeEach(() => { window.location.hash = '#/'; });

test('áreas ocultas somem do menu', async () => {
  const db = await novoBanco();
  await salvarPreferencias(db, { areasOcultas: ['saude'] });
  render(<App db={db} motor={null} />);
  expect(await screen.findAllByRole('link', { name: /Finanças/ })).not.toHaveLength(0);
  expect(screen.queryAllByRole('link', { name: /Saúde/ })).toHaveLength(0);
});

test('Relatórios saiu: o Estágio entrou no menu e não sobrou nada "Em breve"', async () => {
  render(<App db={await novoBanco()} motor={null} />);
  expect(await screen.findAllByRole('link', { name: /Estágio/ })).not.toHaveLength(0);
  expect(screen.queryAllByText('Relatórios')).toHaveLength(0);
  expect(screen.queryAllByText('Em breve')).toHaveLength(0);
});

test('sem Dropbox configurado o rodapé não convida a conectar', async () => {
  render(<App db={await novoBanco()} motor={null} />);
  await screen.findByRole('main');
  expect(screen.queryAllByText('Conecte o Dropbox para sincronizar')).toHaveLength(0);
});
