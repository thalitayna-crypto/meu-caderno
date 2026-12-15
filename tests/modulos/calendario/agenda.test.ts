import { itensNoIntervalo } from '../../../src/nucleo/agenda';
import { TABELAS_SINCRONIZAVEIS } from '../../../src/nucleo/banco/banco';
import { VERSAO_ESQUEMA } from '../../../src/nucleo/banco/tipos';
import '../../../src/modulos/calendario';
import { repositorioCompromissos } from '../../../src/modulos/calendario/repositorio';
import { areaPorId } from '../../../src/visual/areas';
import { bancoPronto } from '../../ajudantes';

test('compromissos sincronizam e o arquivo sobe de versão', () => {
  expect(TABELAS_SINCRONIZAVEIS).toContain('compromissos');
  expect(VERSAO_ESQUEMA).toBe(3);
  expect(areaPorId('calendario').pronta).toBe(true);
});

test('o calendário entrega seus compromissos à agenda, com hora exata e repetições', async () => {
  const db = await bancoPronto();
  const repo = repositorioCompromissos(db);
  const aula = await repo.criar({ titulo: 'Aula de inglês', dia: '2026-12-01', hora: '19:00', horaFim: '20:30', repeticao: 'semanal' });
  await repo.criar({ titulo: 'Aniversário da Bia', dia: '2026-12-16', repeticao: 'nao' });
  const apagado = await repo.criar({ titulo: 'Cancelado', dia: '2026-12-15', repeticao: 'nao' });
  await repo.excluir(apagado.id);

  const itens = (await itensNoIntervalo('2026-12-14', '2026-12-20', db)).filter((i) => i.modulo === 'calendario');
  expect(itens).toEqual([
    { chave: `calendario:${aula.id}:2026-12-15`, modulo: 'calendario', titulo: 'Aula de inglês', inicio: '2026-12-15T22:00:00.000Z', fim: '2026-12-15T23:30:00.000Z', diaInteiro: false, origem: { tabela: 'compromissos', id: aula.id } },
    expect.objectContaining({ titulo: 'Aniversário da Bia', inicio: '2026-12-16', diaInteiro: true }),
  ]);
});
