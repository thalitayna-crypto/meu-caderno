import { useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { CHECKLIST_PADRAO } from '../modelo';
import { salvarPlano } from '../repositorios';
import logoHapvida from './logo-hapvida.webp';
import type { DadosSaude } from './usoSaude';

/** Meu plano: nome, carteirinha (escondida por padrão), unidades, observações e o checklist padrão das consultas. */
export function AbaPlano({ dados }: { dados: DadosSaude }) {
  const { db } = useApp();
  const b = useId();
  const p = dados.plano;
  const [nome, setNome] = useState(p.nome);
  const [carteirinha, setCarteirinha] = useState(p.carteirinha ?? '');
  const [mostrar, setMostrar] = useState(false);
  const [unidades, setUnidades] = useState(p.unidades ?? '');
  const [observacoes, setObservacoes] = useState(p.observacoes ?? '');
  const [itens, setItens] = useState(p.checklistPadrao);
  const [novo, setNovo] = useState('');
  const [salvo, setSalvo] = useState(false);
  const mascara = (c: string) => (c.length > 4 ? `${'•'.repeat(c.length - 4)}${c.slice(-4)}` : c);

  const salvar = async () => {
    await salvarPlano(db, { nome: nome.trim() || p.nome, carteirinha: carteirinha.trim() || undefined, unidades: unidades.trim() || undefined, observacoes: observacoes.trim() || undefined, checklistPadrao: itens });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2500);
  };

  return (
    <div className="sau-plano">
      <section className="sau-carteirinha" aria-label="Carteirinha">
        {/hapvida/i.test(nome) && <img src={logoHapvida} alt="Hapvida" className="sau-carteirinha-logo" width={640} height={142} />}
        <p className="sau-carteirinha-plano">{nome}</p>
        <p className="sau-carteirinha-numero">
          {carteirinha ? (mostrar ? carteirinha : mascara(carteirinha)) : 'Carteirinha não cadastrada'}
          {carteirinha && <button type="button" className="sau-link" onClick={() => setMostrar((v) => !v)}>{mostrar ? 'Ocultar' : 'Mostrar'}</button>}
        </p>
      </section>
      <div className="folha-form">
        <div className="campo">
          <label htmlFor={`${b}-n`}>Nome do plano</label>
          <input id={`${b}-n`} type="text" maxLength={100} value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-c`}>Número da carteirinha (opcional)</label>
          <input id={`${b}-c`} type={mostrar ? 'text' : 'password'} inputMode="numeric" autoComplete="off" maxLength={40} value={carteirinha} onChange={(e) => setCarteirinha(e.target.value)} />
          <p className="nota">Fica só nos seus aparelhos e no seu Dropbox, e aparece escondido por padrão.</p>
        </div>
        <div className="campo">
          <label htmlFor={`${b}-u`}>Unidades que mais uso (opcional)</label>
          <input id={`${b}-u`} type="text" maxLength={300} placeholder="Ex.: Boa Viagem, Derby" value={unidades} onChange={(e) => setUnidades(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-o`}>Observações (opcional)</label>
          <textarea id={`${b}-o`} rows={3} maxLength={2000} placeholder="Ex.: precisa de guia para alguns exames; telefone da central" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Checklist que aparece em toda consulta nova</legend>
          <ul className="sau-checklist-edicao">
            {itens.map((t, i) => (
              <li key={`${t}-${i}`}><span>{t}</span><button type="button" className="sau-icone" aria-label={`Remover ${t}`} onClick={() => setItens(itens.filter((_, j) => j !== i))}>×</button></li>
            ))}
          </ul>
          <div className="sau-adicionar">
            <input type="text" aria-label="Novo item padrão" maxLength={120} value={novo} onChange={(e) => setNovo(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && novo.trim()) { e.preventDefault(); setItens([...itens, novo.trim()]); setNovo(''); } }} />
            <Botao variante="secundario" onClick={() => { if (novo.trim()) { setItens([...itens, novo.trim()]); setNovo(''); } }}>Adicionar</Botao>
          </div>
          <button type="button" className="sau-link" onClick={() => setItens(CHECKLIST_PADRAO)}>Voltar ao padrão</button>
        </fieldset>
        <div className="acoes">
          <Botao onClick={() => void salvar()}>Salvar</Botao>
          {salvo && <span className="sau-salvo" role="status">Salvo ✓</span>}
        </div>
      </div>
    </div>
  );
}
