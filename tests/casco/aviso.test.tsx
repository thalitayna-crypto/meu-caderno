import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const estado = { precisa: false };
const atualizar = vi.fn();
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [estado.precisa, vi.fn()], offlineReady: [false, vi.fn()], updateServiceWorker: atualizar }),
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
