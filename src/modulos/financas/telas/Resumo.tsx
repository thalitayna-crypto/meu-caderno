import { type ReactNode, useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { type MesISO, formatarDiaCurto, formatarMes, hojeISO, mesDe, primeiroDiaDoMes, somarMeses, ultimoDiaDoMes } from '../../../nucleo/datas';
import { formatarReais } from '../../../nucleo/dinheiro';
import { areaPorId } from '../../../visual/areas';
import { EstadoVazio } from '../../../visual/componentes/EstadoVazio';
import { BarrasAgrupadas } from '../../../visual/graficos/BarrasAgrupadas';
import { BarrasHorizontais } from '../../../visual/graficos/BarrasHorizontais';
import { Linha } from '../../../visual/graficos/Linha';
import { comparacaoMensal, evolucaoSaldo, gastosPorCategoria, previsaoFimDoMes, saldos, serieReceitasDespesas } from '../nucleo/calculos';
import { fraseDoMes } from '../nucleo/frase';
import { ListaAConfirmar } from './ListaAConfirmar';
import { Narrador } from './Narrador';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

/** Receita em verde calmo (o mesmo do token --receita); despesa no azul de Finanças. */
const COR_RECEITAS = '#2E6B55';
const COR_DESPESAS = areaPorId('financas').cor;

const dataDoMes = (mes: MesISO) => new Date(`${primeiroDiaDoMes(mes)}T12:00:00Z`);
const formatoLongo = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const formatoCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });

/** "novembro" */
const nomeDoMes = (mes: MesISO) => formatoLongo.format(dataDoMes(mes));
/** "dez" (sem o ponto do Intl) */
const mesCurto = (mes: MesISO) => formatoCurto.format(dataDoMes(mes)).replace('.', '');

/** "R$ 120,00 a mais (+12%) que no mesmo período de novembro"; sem percentual, só o valor do mês anterior. */
function textoComparacao(atual: number, anterior: number, percentual: number | null, mesAnterior: MesISO): string {
  const periodo = `no mesmo período de ${nomeDoMes(mesAnterior)}`;
  if (percentual === null) return `${formatarReais(anterior)} ${periodo}`;
  const diferenca = atual - anterior;
  if (diferenca === 0) return `Igual ao mesmo período de ${nomeDoMes(mesAnterior)}`;
  return diferenca > 0
    ? `${formatarReais(diferenca)} a mais (+${percentual}%) que ${periodo}`
    : `${formatarReais(-diferenca)} a menos (−${Math.abs(percentual)}%) que ${periodo}`;
}

/** Bloco do painel com título; vira uma região nomeada para leitores de tela. */
function Bloco({ titulo, className = '', children }: { titulo: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className={`resumo-bloco ${className}`} aria-labelledby={id}>
      <h3 id={id} className="resumo-bloco-titulo">{titulo}</h3>
      {children}
    </section>
  );
}

/** Aba Resumo: o droide conta o mês; depois saldo, receitas e despesas, previsão e gráficos. */
export function Resumo() {
  const dados = useDadosFinancas();
  const [hoje] = useState(hojeISO);
  const mesDeHoje = mesDe(hoje);
  const [mes, setMes] = useState<MesISO>(mesDeHoje);
  const atual = mes === mesDeHoje;
  const mesAnterior = somarMeses(mes, -1);

  const painel = useMemo(() => {
    if (!dados) return undefined;
    const corte = atual ? hoje : ultimoDiaDoMes(mes);
    return {
      corte,
      saldo: saldos(dados, corte).total,
      comparacao: comparacaoMensal(dados.movimentacoes, mes, hoje),
      previsao: atual ? previsaoFimDoMes(dados, hoje) : undefined,
      serie: serieReceitasDespesas(dados.movimentacoes, mes),
      categorias: gastosPorCategoria(dados.movimentacoes, dados.categorias, mes),
      evolucao: evolucaoSaldo(dados, mes, hoje),
      frase: fraseDoMes(dados, mes, hoje),
    };
  }, [dados, mes, atual, hoje]);

  if (!dados || !painel) return null;

  if (dados.contas.length === 0) {
    return (
      <section className="resumo" aria-label="Resumo">
        <EstadoVazio
          titulo="Nenhuma conta ainda"
          texto="Cadastre a primeira conta para ver o saldo, as receitas e as despesas do mês."
          acao={<Link to="/financas/contas" className="botao botao-principal">Cadastrar conta</Link>}
        />
      </section>
    );
  }

  const { comparacao, previsao } = painel;
  const mesesComSaldo = painel.evolucao.filter((p) => p.saldo !== 0).length;
  const mesesComMovimento = painel.serie.filter((s) => s.receitas > 0 || s.despesas > 0).length;
  const atrasadas = previsao?.atrasadas ?? [];
  const deHoje = previsao?.aConfirmar.filter((o) => o.data >= hoje) ?? [];

  const { receitas, despesas } = comparacao.atual;
  const gastoPct = receitas > 0 ? Math.round((despesas / receitas) * 100) : null;

  return (
    <section className="resumo" aria-label="Resumo">
      <div className="resumo-mes">
        <button type="button" className="resumo-mes-seta" aria-label="Mês anterior" onClick={() => setMes(mesAnterior)}>‹</button>
        <h2 className="titulo titulo-secao resumo-mes-nome">{formatarMes(mes)}</h2>
        <button type="button" className="resumo-mes-seta" aria-label="Próximo mês" disabled={atual} onClick={() => setMes(somarMeses(mes, 1))}>›</button>
        {!atual && <button type="button" className="resumo-mes-hoje" onClick={() => setMes(mesDeHoje)}>Voltar para este mês</button>}
      </div>

      <Narrador frase={painel.frase} />

      <div className="resumo-painel">
        <Bloco titulo="Saldo total" className="resumo-saldo">
          <p className={`resumo-valor resumo-valor-grande${painel.saldo < 0 ? ' resumo-valor-negativo' : ''}`}>{formatarReais(painel.saldo)}</p>
          <p className="resumo-nota">{atual ? 'Somando todas as contas, hoje' : `Somando todas as contas, em ${formatarDiaCurto(painel.corte)}`}</p>
          {previsao && (
            <dl className="resumo-previsao">
              <div>
                <dt>Disponível até o fim do mês</dt>
                <dd className={`resumo-valor resumo-valor-disponivel${previsao.disponivel < 0 ? ' resumo-valor-negativo' : ''}`}>{formatarReais(previsao.disponivel)}</dd>
              </div>
              <div>
                <dt>Previsão do saldo total no fim do mês</dt>
                <dd className={`resumo-valor${previsao.total < 0 ? ' resumo-valor-negativo' : ''}`}>{formatarReais(previsao.total)}</dd>
              </div>
            </dl>
          )}
        </Bloco>

        <Bloco titulo="Receitas e despesas do mês" className="resumo-entradas">
          <dl className="resumo-totais">
            <div className="resumo-total resumo-total-receita">
              <dt><span className="resumo-seta" aria-hidden="true">↑</span>Receitas</dt>
              <dd className="resumo-valor resumo-valor-receita">{formatarReais(receitas)}</dd>
              <dd className="resumo-nota">{textoComparacao(receitas, comparacao.anterior.receitas, comparacao.percentual.receitas, mesAnterior)}</dd>
            </div>
            <div className="resumo-total resumo-total-despesa">
              <dt><span className="resumo-seta" aria-hidden="true">↓</span>Despesas</dt>
              <dd className="resumo-valor">{formatarReais(despesas)}</dd>
              <dd className="resumo-nota">{textoComparacao(despesas, comparacao.anterior.despesas, comparacao.percentual.despesas, mesAnterior)}</dd>
            </div>
          </dl>
          {gastoPct !== null && (
            <div className="resumo-proporcao">
              <p><b>{gastoPct}%</b> do que entrou já saiu{gastoPct > 100 ? ': gastou mais do que recebeu' : ''}.</p>
              <span className="resumo-proporcao-trilho" aria-hidden="true">
                <span style={{ width: `${Math.min(gastoPct, 100)}%` }} data-passou={gastoPct > 100 || undefined} />
              </span>
            </div>
          )}
        </Bloco>
      </div>

      {(atrasadas.length > 0 || deHoje.length > 0) && (
        <div className="resumo-pendencias">
          {atrasadas.length > 0 && (
            <Bloco titulo="Atrasadas" className="resumo-atrasadas">
              <ListaAConfirmar ocorrencias={atrasadas} />
            </Bloco>
          )}
          {deHoje.length > 0 && (
            <Bloco titulo="A confirmar">
              <ListaAConfirmar ocorrencias={deHoje} />
            </Bloco>
          )}
        </div>
      )}

      <div className="resumo-graficos">
          <div className="resumo-bloco">
            {mesesComMovimento >= 2 ? (
              <BarrasAgrupadas
                titulo="Receitas e despesas nos últimos 6 meses"
                grupos={painel.serie.map((s) => ({
                  rotulo: mesCurto(s.mes),
                  valores: [
                    { serie: 'Receitas', valor: s.receitas, cor: COR_RECEITAS },
                    { serie: 'Despesas', valor: s.despesas, cor: COR_DESPESAS },
                  ],
                }))}
              />
            ) : (
              <>
                <h3 className="resumo-bloco-titulo">Receitas e despesas nos últimos 6 meses</h3>
                <p className="resumo-nota">Ainda há movimentações em um só mês. O gráfico aparece quando houver em pelo menos dois.</p>
              </>
            )}
          </div>
          <div className="resumo-bloco">
            <BarrasHorizontais
              titulo="Gastos por categoria"
              itens={painel.categorias.map((c) => ({ rotulo: c.nome, valor: c.valor, cor: c.cor }))}
            />
          </div>
          <div className="resumo-bloco">
            {mesesComSaldo >= 2 ? (
              <Linha titulo="Evolução do saldo" pontos={painel.evolucao.map((p) => ({ rotulo: mesCurto(p.mes), valor: p.saldo }))} />
            ) : (
              <>
                <h3 className="resumo-bloco-titulo">Evolução do saldo</h3>
                <p className="resumo-nota">O saldo só mudou em um mês até agora. A linha aparece quando houver pelo menos dois.</p>
              </>
            )}
          </div>
      </div>
    </section>
  );
}
