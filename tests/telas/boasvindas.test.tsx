import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { criarBanco, lerMeta } from '../../src/nucleo/banco/banco';
import { criarMotor } from '../../src/nucleo/sincronizacao/motor';

const portaVazia = { baixar: async () => null, enviar: async () => ({ rev: '1' }), renovarAcesso: async () => { throw new Error('não usado'); } };

beforeEach(() => { window.location.hash = '#/'; });

test('primeira abertura mostra boas-vindas e "Agora não" leva para Hoje', async () => {
  const db = criarBanco('boas-vindas-1');
  const usuario = userEvent.setup();
  const motor = criarMotor(db, portaVazia, 'chave');
  const { unmount } = render(<App db={db} motor={motor} />);
  expect(await screen.findByText('Sua vida inteira, num lugar só.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Conectar Dropbox' })).toBeInTheDocument();
  await usuario.click(screen.getByRole('button', { name: 'Agora não' }));
  expect(await screen.findByRole('region', { name: 'Agenda de hoje' })).toBeInTheDocument();
  expect(await lerMeta(db, 'boasVindasVista')).toBe(true);
  unmount();
  render(<App db={db} motor={null} />);
  expect(await screen.findByRole('region', { name: 'Agenda de hoje' })).toBeInTheDocument();
  expect(screen.queryByText('Sua vida inteira, num lugar só.')).toBeNull();
});

test('boas-vindas explica como instalar no iPhone, iPad e Android', async () => {
  render(<App db={criarBanco('boas-vindas-2')} motor={null} />);
  expect(await screen.findByText(/Adicionar à Tela de Início/)).toBeInTheDocument();
  expect(screen.getByText(/Instalar app/)).toBeInTheDocument();
});

test('sem sincronização configurada o botão é "Começar"', async () => {
  render(<App db={criarBanco('boas-vindas-3')} motor={null} />);
  expect(await screen.findByRole('button', { name: 'Começar' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Conectar Dropbox' })).toBeNull();
});
