import { useId, useMemo } from 'react';
import { Link } from 'react-router';
import type { DiaISO } from '../../../nucleo/datas';
import { formatarReais } from '../../../nucleo/dinheiro';
import { previsaoFimDoMes } from '../nucleo/calculos';
import { useLancador } from './Lancador';
import { ListaAConfirmar } from './ListaAConfirmar';
import { useDadosFinancas } from './usoFinancas';
import './financas.css';

/** Cartão da tela Hoje: quanto está disponível até o fim do mês, lançar gasto e o que falta confirmar. */
export function CartaoDisponivel({ hoje }: { hoje: DiaISO }) {
  const dados = useDadosFinancas();
  const { abrir } = useLancador();
  const idTitulo = useId();
  const previsao = useMemo(() => (dados && dados.contas.length > 0 ? previsaoFimDoMes(dados, hoje) : undefined), [dados, hoje]);

  if (!dados) return null;

  return (
    <section className="cartao-disponivel" aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className="cartao-disponivel-titulo">Disponível até o fim do mês</h2>
      {previsao ? (
        <>
          <p className={`resumo-valor resumo-valor-grande resumo-valor-disponivel`}>{formatarReais(previsao.disponivel)}</p>
          <div className="acoes">
            <button type="button" className="botao botao-principal" onClick={() => abrir()}>Lançar gasto</button>
          </div>
          <ListaAConfirmar ocorrencias={previsao.aConfirmar} />
        </>
      ) : (
        <>
          <p className="nota">Cadastre uma conta para ver quanto está disponível.</p>
          <div className="acoes">
            <Link to="/financas/contas" className="botao botao-principal">Cadastrar conta</Link>
          </div>
        </>
      )}
    </section>
  );
}
