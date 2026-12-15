import { type DiaISO, type MesISO, mesDe, primeiroDiaDoMes, ultimoDiaDoMes } from '../../../nucleo/datas';
import { formatarReais } from '../../../nucleo/dinheiro';
import { gastosPorCategoria } from './calculos';
import type { DadosFinancas } from './dados';
import { ocorrenciasPendentes } from './recorrencia';

/** Os mesmos humores do componente Droide. */
export type Humor = 'feliz' | 'tranquilo' | 'preocupado';
export type Bip = 'Bip-bup!' | 'Bip.' | 'Bip… bup?';
/** `valor`: dinheiro, que não pode quebrar de linha entre o "R$" e o número. */
export interface Parte { texto: string; destaque?: boolean; valor?: boolean }
export interface FraseDoMes { humor: Humor; bip: Bip; partes: Parte[] }

/**
 * Receitas e despesas que contam na sobra do mês (transferências não contam).
 * Mês fechado: só efetivadas. Mês atual: efetivadas, previstas e recorrentes pendentes com data no mês.
 */
export function sobraDoMes(dados: DadosFinancas, mes: MesISO, hoje: DiaISO): { receitas: number; despesas: number; temLancamento: boolean } {
  const atual = mes === mesDe(hoje);
  let receitas = 0;
  let despesas = 0;
  let temLancamento = false;
  const somar = (tipo: string, valor: number) => {
    if (tipo === 'receita') receitas += valor;
    else if (tipo === 'despesa') despesas += valor;
    else return;
    temLancamento = true;
  };
  for (const m of dados.movimentacoes) {
    if (mesDe(m.data) !== mes) continue;
    if (m.situacao === 'efetivada' || (atual && m.situacao === 'prevista')) somar(m.tipo, m.valor);
  }
  if (atual) {
    for (const o of ocorrenciasPendentes(dados, primeiroDiaDoMes(mes), ultimoDiaDoMes(mes))) somar(o.regra.tipo, o.regra.valor);
  }
  return { receitas, despesas, temLancamento };
}

const formatoMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const nomeDoMes = (mes: MesISO) => formatoMes.format(new Date(`${primeiroDiaDoMes(mes)}T12:00:00Z`));
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const BIP: Record<Humor, Bip> = { feliz: 'Bip-bup!', tranquilo: 'Bip.', preocupado: 'Bip… bup?' };

/** O que o droide diz sobre o mês no topo do Resumo (spec 2026-12-15, seção 6.2). */
export function fraseDoMes(dados: DadosFinancas, mes: MesISO, hoje: DiaISO): FraseDoMes {
  const atual = mes === mesDe(hoje);
  const nome = nomeDoMes(mes);
  const Nome = maiuscula(nome);
  const { receitas, despesas, temLancamento } = sobraDoMes(dados, mes, hoje);

  if (!temLancamento) {
    return { humor: 'tranquilo', bip: 'Bip.', partes: [{ texto: atual ? `Ainda não tem nada lançado em ${nome}.` : `${Nome} não teve lançamentos.` }] };
  }

  const sobra = receitas - despesas;
  const limite = receitas > 0 ? receitas * 0.05 : 2000;
  const humor: Humor = Math.abs(sobra) <= limite ? 'tranquilo' : sobra > 0 ? 'feliz' : 'preocupado';
  const valor: Parte = { texto: formatarReais(Math.abs(sobra)), destaque: true, valor: true };

  const partes: Parte[] =
    humor === 'feliz'
      ? atual
        ? [{ texto: `${Nome} vai fechar no azul: devem sobrar ` }, valor, { texto: '.' }]
        : [{ texto: `${Nome} fechou no azul: sobraram ` }, valor, { texto: '.' }]
      : humor === 'tranquilo'
        ? [{ texto: atual ? `${Nome} deve fechar empatado, quase sem sobra.` : `${Nome} fechou empatado, quase sem sobra.` }]
        : atual
          ? [{ texto: `${Nome} está apertado: a previsão é faltar ` }, valor, { texto: '. Com calma a gente ajeita.' }]
          : [{ texto: `${Nome} fechou no vermelho: faltaram ` }, valor, { texto: '. Mês novo, chance nova.' }];

  const vila = gastosPorCategoria(dados.movimentacoes, dados.categorias, mes).find((g) => g.categoriaId !== null);
  if (vila) {
    partes.push({ texto: atual ? ' Até agora, o que mais pesou foi ' : ' O que mais pesou foi ' }, { texto: vila.nome, destaque: true }, { texto: '.' });
  }
  return { humor, bip: BIP[humor], partes };
}
