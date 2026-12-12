import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const estado = { precisa: false };
const atualizar = vi.fn();
const opcoes: { onRegisteredSW?: (url: string, r: { update: () => Promise<void> } | undefined) => void } = {};
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (o: typeof opcoes) => (Object.assign(opcoes, o), { needRefresh: [estado.precisa, vi.fn()], offlineReady: [false, vi.fn()], updateServiceWorker: atualizar }),
}));

import { AvisoAtualizacao } from '../../src/casco/AvisoAtualizacao';

test('sem versão nova não mostra nada', () => {
  estado.precisa = false;
  const { container } = render(<AvisoAtualizacao />);
  expect(container).toBeEmptyDOMElement();
});

test('com versão nova mostra o aviso e atualiza ao clicar', async () => {
  estado.precisa = true;
  render(<AvisoAtualizacao />);
  expect(screen.getByText('Há uma versão nova do app.')).toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole('button', { name: 'Atualizar agora' }));
  expect(atualizar).toHaveBeenCalledWith(true);
});

test('procura versão nova quando o app volta para a tela', () => {
  estado.precisa = false;
  render(<AvisoAtualizacao />);
  const registro = { update: vi.fn(async () => undefined) };
  opcoes.onRegisteredSW?.('sw.js', registro);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(registro.update).toHaveBeenCalled();
});
