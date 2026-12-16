import { useState } from 'react';
import { hojeISO } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import type { Avaliacao } from '../modelo';
import { pendente } from '../regras';
import { FolhaAvaliacao } from './FolhaAvaliacao';
import { ItemAvaliacao, Vazio } from './pecas';
import { type DadosFaculdade, separar } from './usoFaculdade';

/** Provas: as que vêm (com o que estudar e pontos já garantidos) e as já feitas, com nota e comentário. */
export function AbaProvas({ dados }: { dados: DadosFaculdade }) {
  const [hoje] = useState(hojeISO);
  const [folha, setFolha] = useState<{ a?: Avaliacao } | null>(null);
  const { ativas, porId } = separar(dados);
  const provas = dados.avaliacoes.filter((a) => a.tipo === 'prova' && porId.get(a.disciplinaId) && !porId.get(a.disciplinaId)!.arquivada);
  const proximas = provas.filter(pendente).sort((a, b) => a.data.localeCompare(b.data));
  const feitas = provas.filter((a) => !pendente(a)).sort((a, b) => b.data.localeCompare(a.data));

  return (
    <div className="faculdade-corpo">
      <section className="faculdade-cartao" aria-label="Próximas provas">
        <h2 className="titulo titulo-secao">Próximas</h2>
        {proximas.length ? (
          <ul className="fac-lista">
            {proximas.map((a) => (
              <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} onAbrir={() => setFolha({ a })} />
            ))}
          </ul>
        ) : (
          <Vazio texto={ativas.length ? 'Nenhuma prova marcada. Que tal adicionar a próxima?' : 'Cadastre uma disciplina para marcar provas.'} acao={ativas.length ? 'Adicionar prova' : undefined} onAcao={() => setFolha({})} />
        )}
        {proximas.some((a) => a.topicos) && <p className="nota fac-dica">Toque numa prova para ver o que estudar.</p>}
      </section>

      {feitas.length > 0 && (
        <section className="faculdade-cartao" aria-label="Provas feitas">
          <h2 className="titulo titulo-secao">Já feitas</h2>
          <ul className="fac-lista">
            {feitas.map((a) => <ItemAvaliacao key={a.id} a={a} disciplina={porId.get(a.disciplinaId)} hoje={hoje} mostrarNota onAbrir={() => setFolha({ a })} />)}
          </ul>
        </section>
      )}

      {ativas.length > 0 && <BotaoFlutuante texto="Nova prova" onClick={() => setFolha({})} />}
      {folha && (
        <FolhaAvaliacao disciplinas={ativas} disciplinaId={folha.a?.disciplinaId} avaliacao={folha.a} predefinido={folha.a ? undefined : { tipo: 'prova' }} onFechar={() => setFolha(null)} />
      )}
    </div>
  );
}
