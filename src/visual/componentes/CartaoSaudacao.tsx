import { type DiaISO, formatarDiaLongo } from '../../nucleo/datas';

interface Props {
  saudacao: string;
  nome?: string;
  dia: DiaISO;
  resumo: string;
}

/** Saudação limpa: a data como sobretítulo, a saudação grande e o resumo do dia logo abaixo. */
export function CartaoSaudacao({ saudacao, nome, dia, resumo }: Props) {
  const texto = nome?.trim() ? `${saudacao.replace(/!$/, '')}, ${nome.trim()}!` : saudacao;
  return (
    <header className="saudacao">
      <p className="saudacao-data">{formatarDiaLongo(dia)}.</p>
      <h1 className="titulo titulo-solto saudacao-titulo">{texto}</h1>
      {resumo && <p className="saudacao-resumo">{resumo}</p>}
    </header>
  );
}
