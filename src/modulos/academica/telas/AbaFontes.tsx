import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { buscasProntas, FONTES_RECOMENDADAS } from '../regras';
import { repositorioAcademico } from '../repositorios';
import type { DadosAcademica } from './usoAcademica';

const urlValida = (u: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u);

/** Buscas prontas (sempre atualizadas, pelo Google), fontes confiáveis e os sites que você salvar. */
export function AbaFontes({ dados }: { dados: DadosAcademica }) {
  const { db } = useApp();
  const base = useId();
  const [ano] = useState(() => {
    const h = hojeISO();
    return Number(h.slice(5, 7)) >= 11 ? Number(h.slice(0, 4)) + 1 : Number(h.slice(0, 4));
  });
  const [nome, setNome] = useState('');
  const [url, setUrl] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const u = url.trim().match(/^https?:\/\//i) ? url.trim() : `https://${url.trim()}`;
    if (!nome.trim()) { setErro('Dê um nome ao site.'); return; }
    if (!urlValida(u)) { setErro('Confira o endereço do site.'); return; }
    await repositorioAcademico(db).criar({ tipo: 'fonte', nome: nome.trim(), url: u });
    setNome(''); setUrl(''); setErro(null);
  };
  const externo = { target: '_blank', rel: 'noopener noreferrer' } as const;

  return (
    <div className="aca-corpo">
      <section className="aca-cartao aca-explica" aria-label="Como funciona">
        <h2 className="titulo titulo-secao">Buscas sempre atualizadas</h2>
        <p>O app não tem um servidor próprio para vasculhar a internet, e não existe um catálogo público gratuito de eventos de Pedagogia. Então cada botão abaixo abre o Google já com a pesquisa pronta: os resultados são sempre os de hoje.</p>
      </section>
      <ul className="aca-buscas" aria-label="Buscas prontas">
        {buscasProntas(ano).map((b) => (
          <li key={b.nome}>
            <a href={b.url} {...externo} className="aca-busca">
              <span className="aca-busca-icone" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
              </span>
              <span><strong>{b.nome}</strong><span className="aca-item-sub">{b.descricao}</span></span>
            </a>
          </li>
        ))}
      </ul>
      <div className="aca-grade">
        <section className="aca-cartao" aria-label="Fontes recomendadas">
          <h2 className="titulo titulo-secao">Fontes recomendadas</h2>
          <ul className="aca-fontes">
            {FONTES_RECOMENDADAS.map((f) => (
              <li key={f.url}><a href={f.url} {...externo} className="aca-link-externo">{f.nome} ↗</a><span className="aca-item-sub">{f.descricao}</span></li>
            ))}
          </ul>
        </section>
        <section className="aca-cartao" aria-label="Meus sites">
          <h2 className="titulo titulo-secao">Meus sites</h2>
          {dados.fontes.length > 0 && (
            <ul className="aca-fontes">
              {dados.fontes.map((f) => (
                <li key={f.id} className="aca-fonte-minha">
                  <a href={f.url} {...externo} className="aca-link-externo">{f.nome} ↗</a>
                  <button type="button" className="aca-icone" aria-label={`Remover ${f.nome}`} onClick={() => void repositorioAcademico(db).excluir(f.id)}>×</button>
                </li>
              ))}
            </ul>
          )}
          <form className="aca-nova-fonte" onSubmit={(e) => void salvar(e)} noValidate>
            <div className="campo">
              <label htmlFor={`${base}-n`}>Nome</label>
              <input id={`${base}-n`} type="text" maxLength={80} autoComplete="off" placeholder="Ex.: Congresso da universidade" value={nome} onChange={(e) => setNome(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor={`${base}-u`}>Endereço</label>
              <input id={`${base}-u`} type="url" inputMode="url" maxLength={500} autoComplete="off" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            {erro && <p className="aviso" role="alert">{erro}</p>}
            <Botao type="submit" variante="secundario">Salvar site</Botao>
          </form>
        </section>
      </div>
    </div>
  );
}
