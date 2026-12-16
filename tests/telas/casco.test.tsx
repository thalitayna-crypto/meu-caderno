import { render, screen, within } from '@testing-library/react';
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

test('área futura mostra o aviso e nenhum botão falso', async () => {
  window.location.hash = '#/relatorios';
  render(<App db={await novoBanco()} motor={null} />);
  const principal = await screen.findByRole('main');
  expect(await within(principal).findByText('Esta área chega numa próxima etapa.')).toBeInTheDocument();
  expect(within(principal).getByRole('heading', { name: 'Relatórios' })).toBeInTheDocument();
  expect(within(principal).queryAllByRole('button')).toHaveLength(0);
});

test('sem Dropbox configurado o rodapé não convida a conectar', async () => {
  render(<App db={await novoBanco()} motor={null} />);
  await screen.findByRole('main');
  expect(screen.queryAllByText('Conecte o Dropbox para sincronizar')).toHaveLength(0);
});
