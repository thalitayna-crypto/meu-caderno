import { Droide } from '../../../visual/componentes/Droide';
import type { FraseDoMes } from '../nucleo/frase';

/** O droide conta o mês num balão: o bip em cima, a frase com o valor e a categoria em destaque. */
export function Narrador({ frase }: { frase: FraseDoMes }) {
  return (
    <div className="narrador">
      <Droide tamanho={62} humor={frase.humor} />
      <p className="narrador-balao">
        <span className="narrador-bip">{frase.bip}</span>{' '}
        {frase.partes.map((p, i) => (p.destaque ? <b key={i} className={p.valor ? 'narrador-valor' : undefined}>{p.texto}</b> : <span key={i}>{p.texto}</span>))}
      </p>
    </div>
  );
}
