import { useState } from 'react';
import { Link } from 'react-router';
import { NOME_DO_FORMATO } from '../modelo';
import { referencia } from '../regras';
import { EtiquetaStatus, Vazio } from './pecas';
import type { DadosAcademica } from './usoAcademica';

/** Tudo o que foi aceito ou publicado, por ano, com a referência pronta para o currículo. */
export function AbaPortfolio({ dados }: { dados: DadosAcademica }) {
  const [copiado, setCopiado] = useState<number | null>(null);
  const feitos = dados.producoes.filter((p) => p.status === 'aceito' || p.status === 'publicado');
  const anos = [...new Set(feitos.map((p) => p.ano))].sort((a, b) => b - a);
  const copiar = async (ano: number) => {
    const texto = feitos.filter((p) => p.ano === ano).map(referencia).join('\n');
    try { await navigator.clipboard.writeText(texto); setCopiado(ano); } catch { setCopiado(null); }
  };
  if (!feitos.length) {
    return <div className="aca-corpo"><section className="aca-cartao"><Vazio texto="Quando um trabalho for aceito ou publicado, ele aparece aqui, pronto para o currículo Lattes." /></section></div>;
  }
  return (
    <div className="aca-corpo">
      {anos.map((ano) => (
        <section key={ano} className="aca-cartao" aria-label={`Portfólio ${ano}`}>
          <div className="aca-cartao-cabeca">
            <h2 className="titulo titulo-secao">{ano}</h2>
            <button type="button" className="aca-link" onClick={() => void copiar(ano)}>{copiado === ano ? 'Copiado!' : 'Copiar referências'}</button>
          </div>
          <ul className="aca-portfolio">
            {feitos.filter((p) => p.ano === ano).map((p) => (
              <li key={p.id}>
                <div className="aca-producao-topo"><span className="aca-item-sub">{NOME_DO_FORMATO[p.formato]}</span><EtiquetaStatus status={p.status} /></div>
                <Link to={`/academica/producao/${p.id}`} className="aca-producao-titulo">{p.titulo}</Link>
                <p className="aca-texto aca-ref">{referencia(p)}</p>
                {p.linkPublicacao && <a href={p.linkPublicacao} target="_blank" rel="noopener noreferrer" className="aca-link-externo">Publicação ou certificado ↗</a>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
