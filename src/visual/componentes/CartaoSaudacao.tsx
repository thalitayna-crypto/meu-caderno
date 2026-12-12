import { type DiaISO, formatarDiaLongo } from '../../nucleo/datas';
import { Laco } from './Laco';

interface Props {
  saudacao: string;
  nome?: string;
  dia: DiaISO;
  resumo: string;
}

/** Etiqueta vichy com laço abraçando a saudação; a data e o resumo vêm logo abaixo. */
export function CartaoSaudacao({ saudacao, nome, dia, resumo }: Props) {
  const texto = nome?.trim() ? `${saudacao.replace(/!$/, '')}, ${nome.trim()}!` : saudacao;
  return (
    <header className="saudacao">
      <div className="vichy">
        <Laco className="vichy-laco" />
        <div className="vichy-dentro">
          <h1 className="titulo titulo-solto">{texto}</h1>
        </div>
      </div>
      <p className="saudacao-resumo">
        <b>{formatarDiaLongo(dia)}.</b> {resumo}
      </p>
    </header>
  );
}
