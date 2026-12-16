import { useState } from 'react';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Curso, StatusCurso } from '../modelo';
import { CartaoCurso } from './Cartoes';
import { useAcoesEstudos } from './contexto';
import { FolhaCurso, FolhaLancarCurso } from './FolhaCurso';
import { Vazio } from './pecas';
import type { DadosEstudos } from './usoEstudos';

const GRUPOS: { status: StatusCurso[]; titulo: string }[] = [
  { status: ['ativo'], titulo: 'Fazendo agora' },
  { status: ['pausado'], titulo: 'Pausados' },
  { status: ['quero'], titulo: 'Quero fazer' },
  { status: ['concluido'], titulo: 'Concluídos' },
];

/** Cursos: no máximo 1 ou 2 em destaque; o resto em fila. */
export function AbaCursos({ dados }: { dados: DadosEstudos }) {
  const { registrar } = useAcoesEstudos();
  const [folha, setFolha] = useState<{ curso?: Curso } | null>(null);
  const [lancar, setLancar] = useState<Curso | null>(null);
  const ativos = dados.cursos.filter((c) => c.status === 'ativo').length;
  return (
    <>
      {dados.cursos.length === 0 ? (
        <Vazio texto="Nenhum curso ainda. Guarde aqui os que você faz e os que quer fazer, com preço e certificado." acao="Cadastrar o primeiro curso" onAcao={() => setFolha({})} />
      ) : (
        <>
          {ativos > 2 && <p className="nota est-nota-destaque">Você está com {ativos} cursos ao mesmo tempo. Foco em 1 ou 2 rende mais: que tal pausar algum?</p>}
          {GRUPOS.map((g) => {
            const lista = dados.cursos.filter((c) => g.status.includes(c.status));
            if (!lista.length) return null;
            return (
              <section key={g.titulo} aria-label={g.titulo}>
                <h2 className="titulo titulo-secao">{g.titulo} <span className="est-contagem">{lista.length}</span></h2>
                <div className={g.status[0] === 'ativo' ? 'est-grade' : 'est-grade est-grade-compacta'}>
                  {lista.map((c) => (
                    <CartaoCurso key={c.id} curso={c} dados={dados} onRegistrar={() => registrar({ cursoId: c.id })} onEditar={() => setFolha({ curso: c })} onLancar={() => setLancar(c)} />
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}
      <BotaoFlutuante texto="Novo curso" onClick={() => setFolha({})} />
      {folha && <FolhaCurso dados={dados} curso={folha.curso} onFechar={() => setFolha(null)} />}
      {lancar && <FolhaLancarCurso dados={dados} curso={lancar} onFechar={() => setLancar(null)} />}
    </>
  );
}
