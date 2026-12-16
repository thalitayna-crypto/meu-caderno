import { useState } from 'react';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { CartaoProjeto } from './Cartoes';
import { FolhaProjeto } from './FolhaProjeto';
import { Vazio } from './pecas';
import type { DadosEstudos } from './usoEstudos';

/** Faculdade particular: mini-projetos montados a partir de ementas. */
export function AbaFaculdade({ dados }: { dados: DadosEstudos }) {
  const [nova, setNova] = useState(false);
  const grupos = [
    { titulo: 'Em andamento', lista: dados.projetos.filter((p) => p.status === 'ativo') },
    { titulo: 'Pausados', lista: dados.projetos.filter((p) => p.status === 'pausado') },
    { titulo: 'Concluídos', lista: dados.projetos.filter((p) => p.status === 'concluido') },
  ];
  return (
    <>
      <p className="est-intro">Sua faculdade particular: pegue a ementa de uma disciplina, de um livro ou de um curso e estude por tópicos, na ordem ou livre.</p>
      {dados.projetos.length === 0 ? (
        <Vazio texto="Nenhum mini-projeto ainda." acao="Montar o primeiro mini-projeto" onAcao={() => setNova(true)} />
      ) : grupos.map((g) => g.lista.length > 0 && (
        <section key={g.titulo} aria-label={g.titulo}>
          <h2 className="titulo titulo-secao">{g.titulo} <span className="est-contagem">{g.lista.length}</span></h2>
          <div className="est-grade">{g.lista.map((p) => <CartaoProjeto key={p.id} projeto={p} dados={dados} />)}</div>
        </section>
      ))}
      <BotaoFlutuante texto="Novo mini-projeto" onClick={() => setNova(true)} />
      {nova && <FolhaProjeto dados={dados} onFechar={() => setNova(false)} />}
    </>
  );
}
