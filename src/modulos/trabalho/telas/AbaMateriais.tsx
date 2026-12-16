import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import type { Material } from '../modelo';
import { repositorioItens } from '../repositorios';
import { alternarMaterial } from './acoes';
import { FolhaItem } from './FolhaItem';
import { Check, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** O que separar ou repor: adicionar numa linha só, marcar quando resolver. */
export function AbaMateriais({ dados }: { dados: DadosTrabalho }) {
  const { db } = useApp();
  const id = useId();
  const [nome, setNome] = useState('');
  const [folha, setFolha] = useState<Material | null>(null);
  const materiais = doTipo(dados.itens, 'material').sort((a, b) => Number(a.resolvido) - Number(b.resolvido) || a.nome.localeCompare(b.nome, 'pt-BR'));

  const adicionar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    await repositorioItens(db).criar({ tipo: 'material', nome: nome.trim(), resolvido: false });
    setNome('');
  };

  return (
    <div className="trab-corpo">
      <form className="trab-cartao trab-adicionar" onSubmit={(e) => void adicionar(e)}>
        <label htmlFor={id} className="trab-rotulo">Separar ou repor</label>
        <div className="trab-adicionar-linha">
          <input id={id} type="text" value={nome} maxLength={140} autoComplete="off" placeholder="Ex.: cola branca, papel crepom" onChange={(e) => setNome(e.target.value)} />
          <Botao type="submit">Adicionar</Botao>
        </div>
      </form>
      <section className="trab-cartao" aria-label="Materiais">
        {materiais.length ? (
          <ul className="trab-lista">
            {materiais.map((m) => (
              <li key={m.id} className={`trab-item${m.resolvido ? ' trab-item-feito' : ''}`}>
                <Check feito={m.resolvido} rotulo={m.resolvido ? `Desmarcar ${m.nome}` : `Separei ${m.nome}`} onClick={() => void alternarMaterial(db, m)} />
                <button type="button" className="trab-item-corpo" onClick={() => setFolha(m)}>
                  <span className="trab-item-titulo">{m.nome}</span>
                  {m.quantidade && <span className="nota">{m.quantidade}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : <Vazio texto="Nada para separar ou repor." />}
      </section>
      {folha && <FolhaItem tipo="material" item={folha} onFechar={() => setFolha(null)} />}
    </div>
  );
}
