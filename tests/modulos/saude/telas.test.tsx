import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../../src/App';
import type { Evento, Medico, Rotina } from '../../../src/modulos/saude/modelo';
import { repositorioSaude } from '../../../src/modulos/saude/repositorios';
import type { Banco } from '../../../src/nucleo/banco/banco';
import { hojeISO, somarDias } from '../../../src/nucleo/datas';
import { bancoPronto } from '../../ajudantes';

const hoje = hojeISO();

async function abrir(db: Banco, hash = '#/saude') {
  window.location.hash = hash;
  const user = userEvent.setup();
  render(<App db={db} motor={null} />);
  await screen.findByRole('heading', { name: 'Saúde', level: 1 });
  return user;
}
const medico = (m: Partial<Medico> = {}) => ({ tipo: 'medico' as const, nome: 'Dra. Mariana', especialidade: 'Dermatologia', unidade: 'Boa Viagem', atendimento: 'plano' as const, confianca: true, ...m });

test('a faixa mostra o plano com a logo; vazio, o robô convida a montar a rede de confiança', async () => {
  await abrir(await bancoPronto());
  expect(screen.getByText('Hapvida Nosso Plano Amplo')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Hapvida' })).toBeInTheDocument();
  expect(screen.getByText('Vamos montar sua rede de confiança? Comece pelo primeiro médico.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Próxima: nenhuma consulta agendada/ })).toBeInTheDocument();
});

test('cadastrar um médico e vê-lo no cartão com as etiquetas', async () => {
  const db = await bancoPronto();
  const user = await abrir(db, '#/saude/medicos');
  await user.click(screen.getByRole('button', { name: 'Adicionar o primeiro médico' }));
  const folha = await screen.findByRole('dialog', { name: 'Novo médico' });
  await user.type(within(folha).getByLabelText('Nome'), 'Dra. Mariana');
  await user.type(within(folha).getByLabelText('Especialidade'), 'Dermatologia');
  await user.type(within(folha).getByLabelText('Unidade (opcional)'), 'Hapvida Boa Viagem');
  await user.type(within(folha).getByLabelText('WhatsApp (opcional)'), '(81) 99999-1234');
  await user.type(within(folha).getByLabelText('Referências (opcional)'), 'Indicada pela Ana');
  await user.click(within(folha).getByRole('button', { name: 'Salvar' }));

  const cartao = await screen.findByRole('article', { name: 'Dra. Mariana' });
  expect(within(cartao).getByText('De confiança')).toBeInTheDocument();
  expect(within(cartao).getByText('Tem referência')).toBeInTheDocument();
  expect(within(cartao).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5581999991234');
}, 15000);

test('agendar pelo médico: vai para a página da consulta com o checklist padrão, e aparece no painel como hoje', async () => {
  const db = await bancoPronto();
  await repositorioSaude(db).criar(medico());
  const user = await abrir(db, '#/saude/medicos');
  const cartao = await screen.findByRole('article', { name: 'Dra. Mariana' });
  await user.click(within(cartao).getByRole('button', { name: 'Agendar' }));
  const folha = await screen.findByRole('dialog', { name: 'Nova consulta ou exame' });
  expect(within(folha).getByLabelText('Onde (opcional)')).toHaveValue('Boa Viagem');
  await user.type(within(folha).getByLabelText('Dia'), hoje);
  await user.type(within(folha).getByLabelText('Hora (opcional)'), '15:00');
  await user.click(within(folha).getByRole('button', { name: 'Agendar' }));

  expect(await screen.findByRole('heading', { name: 'Consulta com Dra. Mariana', level: 2 })).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Sintomas atuais' })).toBeInTheDocument();
  expect(await screen.findByText(/Agendado e já está no seu calendário/)).toBeInTheDocument();

  await user.click(screen.getByRole('navigation', { name: 'Seções de Saúde' }).querySelector('a')!);
  const destaque = await screen.findByRole('link', { name: 'Hoje: Consulta com Dra. Mariana' });
  expect(within(destaque).getByText('às 15:00 · Boa Viagem')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Robô: tocar para outra mensagem' }));
  expect(await screen.findByText('Você tem consulta hoje às 15:00 com Dra. Mariana (Dermatologia) em Boa Viagem.')).toBeInTheDocument();
}, 15000);

test('modo "Estou na consulta": marcar, anotar, finalizar com 5 estrelas e ver no histórico', async () => {
  const db = await bancoPronto();
  const repo = repositorioSaude(db);
  const m = await repo.criar(medico());
  const e = (await repo.criar({ tipo: 'evento', categoria: 'consulta', medicoId: m.id, dia: hoje, hora: '15:00', status: 'agendado',
    checklist: [{ id: 'a', texto: 'Sintomas atuais', feito: false }, { id: 'b', texto: 'Dúvidas que quero tirar', feito: false }] })) as Evento;
  const user = await abrir(db, `#/saude/consulta/${e.id}`);
  await user.click(await screen.findByRole('button', { name: 'Estou na consulta' }));
  const modo = await screen.findByRole('dialog', { name: 'Durante a consulta' });
  await user.click(within(modo).getByRole('checkbox', { name: 'Sintomas atuais' }));
  expect(within(modo).getByText('1 de 2 itens falados')).toBeInTheDocument();
  await user.click(within(modo).getAllByRole('button', { name: '+ Nota' })[0]);
  await user.type(within(modo).getByLabelText('Nota: Sintomas atuais'), 'Coceira há 2 semanas');
  await user.click(within(modo).getByRole('button', { name: 'Finalizar consulta' }));
  await user.click(within(modo).getByRole('radio', { name: '5 estrelas' }));
  expect(within(modo).getByText('Excelente')).toBeInTheDocument();
  await user.type(within(modo).getByLabelText('Notas finais (opcional)'), 'Pomada por 10 dias');
  await user.click(within(modo).getByRole('button', { name: 'Salvar no histórico' }));

  expect(await screen.findByText('Anotado. 5 estrelas para Dra. Mariana. Vou lembrar dessa avaliação.')).toBeInTheDocument();
  await waitFor(async () => expect(await repo.obter(e.id)).toMatchObject({
    status: 'realizado', avaliacao: 5, notas: 'Pomada por 10 dias',
    checklist: [expect.objectContaining({ feito: true, nota: 'Coceira há 2 semanas' }), expect.objectContaining({ feito: false })],
  }));
  await user.click(screen.getByRole('link', { name: 'Histórico' }));
  expect(await screen.findByRole('img', { name: '5 de 5 estrelas' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Ver notas e checklist' }));
  expect(screen.getByText('Coceira há 2 semanas')).toBeInTheDocument();
}, 20000);

test('rotinas: sugestão com um toque, atrasada pede atenção e "Já realizei" põe em dia', async () => {
  const db = await bancoPronto();
  const repo = repositorioSaude(db);
  const r = (await repo.criar({ tipo: 'rotina', nome: 'Exame de sangue', frequenciaMeses: 12, ultima: somarDias(hoje, -500) })) as Rotina;
  const user = await abrir(db, '#/saude/rotinas');
  expect(await screen.findByText('Atrasado')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Dentista \(limpeza\)/ }));
  expect(await screen.findByRole('button', { name: 'Editar Dentista (limpeza)' })).toBeInTheDocument();
  const cartao = screen.getByRole('button', { name: 'Editar Exame de sangue' }).closest('li')!;
  await user.click(within(cartao as HTMLElement).getByRole('button', { name: 'Já realizei' }));
  await waitFor(async () => expect(((await repo.obter(r.id)) as Rotina).ultima).toBe(hoje));
}, 15000);

test('meu plano: a carteirinha fica escondida até pedir para mostrar', async () => {
  const db = await bancoPronto();
  const user = await abrir(db, '#/saude/plano');
  await user.type(screen.getByLabelText('Número da carteirinha (opcional)'), '123456789');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));
  expect(await screen.findByText('•••••6789')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Mostrar' }));
  expect(screen.getByText('123456789')).toBeInTheDocument();
  await waitFor(async () => expect(await repositorioSaude(db).obter('plano')).toMatchObject({ carteirinha: '123456789' }));
}, 15000);
