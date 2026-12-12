import { render, screen, within } from '@testing-library/react';
import App from '../../src/App';
import { criarBanco } from '../../src/nucleo/banco/banco';
import { registrarFonte, type ItemDeAgenda } from '../../src/nucleo/agenda';
import { hojeISO } from '../../src/nucleo/datas';

let n = 0;
const novoBanco = () => criarBanco(`hoje-${++n}`);
beforeEach(() => { window.location.hash = '#/'; });

const item = (chave: string, titulo: string, hora: string): ItemDeAgenda => ({
  chave, modulo: 'saude', titulo, inicio: `${hojeISO()}T${hora}:00-03:00`, diaInteiro: false, origem: { tabela: 't', id: chave },
});

test('mostra os compromissos de hoje e o resumo', async () => {
  const sair = registrarFonte({ modulo: 'saude', itens: async () => [item('a', 'Dentista', '14:30'), item('b', 'Exame de sangue', '08:00')] });
  try {
    render(<App db={novoBanco()} motor={null} />);
    expect(await screen.findByText(/2 compromissos hoje\./)).toBeInTheDocument();
    const agenda = screen.getByRole('region', { name: 'Agenda de hoje' });
    const titulos = within(agenda).getAllByRole('listitem').map((li) => li.textContent);
    expect(titulos[0]).toContain('08:00');
    expect(titulos[0]).toContain('Exame de sangue');
    expect(titulos[1]).toContain('Dentista');
  } finally {
    sair();
  }
});

test('sem compromissos mostra o estado vazio', async () => {
  render(<App db={novoBanco()} motor={null} />);
  expect(await screen.findByText('Nada marcado para hoje')).toBeInTheDocument();
  expect(screen.getByText(/Nenhum compromisso hoje\./)).toBeInTheDocument();
});

test('a semana destaca o dia de hoje', async () => {
  const { container } = render(<App db={novoBanco()} motor={null} />);
  await screen.findByText('Nada marcado para hoje');
  expect(container.querySelector(`[data-dia="${hojeISO()}"]`)).toHaveAttribute('data-estado', 'hoje');
});
