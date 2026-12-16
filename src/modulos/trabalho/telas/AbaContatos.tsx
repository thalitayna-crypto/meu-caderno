import { useState } from 'react';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Contato } from '../modelo';
import { linkWhatsApp } from '../regras';
import { FolhaItem, PAPEIS } from './FolhaItem';
import { Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

export function BotoesDeContato({ contato: c }: { contato: Contato }) {
  const whats = linkWhatsApp(c.telefone);
  if (!c.telefone) return null;
  return (
    <span className="trab-contato-botoes">
      <a className="trab-contato-botao" href={`tel:${c.telefone.replace(/[^\d+]/g, '')}`} aria-label={`Ligar para ${c.nome}`}>Ligar</a>
      {whats && <a className="trab-contato-botao trab-whats" href={whats} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${c.nome}`}>WhatsApp</a>}
    </span>
  );
}

/** Contatos importantes, agrupados por papel (coordenação, professoras, responsáveis…). */
export function AbaContatos({ dados }: { dados: DadosTrabalho }) {
  const [folha, setFolha] = useState<{ item?: Contato } | null>(null);
  const contatos = doTipo(dados.itens, 'contato').sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const grupos = PAPEIS.map((p) => ({ papel: p, lista: contatos.filter((c) => (PAPEIS.includes(c.papel) ? c.papel : 'Outro') === p) })).filter((g) => g.lista.length);

  return (
    <div className="trab-corpo">
      {grupos.length ? grupos.map((g) => (
        <section key={g.papel} className="trab-cartao" aria-label={g.papel}>
          <h2 className="trab-rotulo">{g.papel}</h2>
          <ul className="trab-contatos">
            {g.lista.map((c) => (
              <li key={c.id}>
                <button type="button" className="trab-item-corpo" onClick={() => setFolha({ item: c })}>
                  <span className="trab-item-titulo">{c.nome}</span>
                  {c.telefone && <span className="nota">{c.telefone}</span>}
                  {c.notas && <span className="nota">{c.notas}</span>}
                </button>
                <BotoesDeContato contato={c} />
              </li>
            ))}
          </ul>
        </section>
      )) : (
        <section className="trab-cartao"><Vazio texto="Nenhum contato ainda. Coordenação, professoras e responsáveis ficam aqui." acao="Novo contato" onAcao={() => setFolha({})} /></section>
      )}
      <BotaoFlutuante texto="Novo contato" onClick={() => setFolha({})} />
      {folha && <FolhaItem tipo="contato" item={folha.item} onFechar={() => setFolha(null)} />}
    </div>
  );
}
