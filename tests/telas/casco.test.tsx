import { render, screen, within } from '@testing-library/react';
import App from '../../src/App';
import { criarBanco } from '../../src/nucleo/banco/banco';
import { salvarPreferencias } from '../../src/nucleo/banco/preferencias';

let n = 0;
const novoBanco = () => criarBanco(`casco-${++n}`);

beforeEach(() => { window.location.hash = '#/'; });

test('áreas ocultas somem do menu', async () => {
  const db = novoBanco();
  await salvarPreferencias(db, { areasOcultas: ['saude'] });
  render(<App db={db} motor={null} />);
  expect(await screen.findAllByRole('link', { name: /Finanças/ })).not.toHaveLength(0);
  expect(screen.queryAllByRole('link', { name: /Saúde/ })).toHaveLength(0);
});

test('área futura mostra o aviso e nenhum botão falso', async () => {
  window.location.hash = '#/financas';
  render(<App db={novoBanco()} motor={null} />);
  const principal = await screen.findByRole('main');
  expect(await within(principal).findByText('Esta área chega numa próxima etapa.')).toBeInTheDocument();
  expect(within(principal).getByRole('heading', { name: 'Finanças' })).toBeInTheDocument();
  expect(within(principal).queryAllByRole('button')).toHaveLength(0);
});

test('sem Dropbox o rodapé convida a conectar', async () => {
  render(<App db={novoBanco()} motor={null} />);
  expect((await screen.findAllByText('Conecte o Dropbox para sincronizar')).length).toBeGreaterThan(0);
});
