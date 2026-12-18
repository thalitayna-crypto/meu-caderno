import { type DiaISO, formatarDiaLongo } from '../../nucleo/datas';

interface Props {
  saudacao: string;
  nome?: string;
  dia: DiaISO;
  resumo: string;
}

/** Saudação: o título grande (com o nome, se houver) e o resumo do dia começando pela data em negrito. */
export function CartaoSaudacao({ saudacao, nome, dia, resumo }: Props) {
  const base = saudacao.replace(/!$/, '');
  return (
    <header className="saudacao">
      <h1 className="titulo titulo-solto saudacao-titulo">
        {nome?.trim() ? <>{base}, <em>{nome.trim()}!</em></> : `${base}!`}
      </h1>
      <p className="saudacao-resumo"><b>{formatarDiaLongo(dia)}.</b>{resumo ? ` ${resumo}` : ''}</p>
    </header>
  );
}
