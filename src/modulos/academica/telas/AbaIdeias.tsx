import { type FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Folha } from '../../../visual/componentes/Folha';
import type { IdeiaPesquisa } from '../modelo';
import { repositorioAcademico } from '../repositorios';
import { Vazio } from './pecas';
import type { DadosAcademica } from './usoAcademica';

/** Banco de temas para virar resumo ou artigo. */
export function AbaIdeias({ dados }: { dados: DadosAcademica }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const [folha, setFolha] = useState<{ ideia?: IdeiaPesquisa } | null>(null);
  const virarProducao = async (i: IdeiaPesquisa) => {
    const p = await repositorioAcademico(db).criar({
      tipo: 'producao', titulo: i.titulo, formato: 'resumo-expandido', veiculo: 'anais', status: 'ideia', sozinha: true,
      autores: [{ id: crypto.randomUUID(), nome: '', eu: true, correspondente: true }], prazos: [], custos: [], ano: Number(hojeISO().slice(0, 4)), notas: i.texto,
    });
    navegar(`/academica/producao/${p.id}`);
  };
  return (
    <div className="aca-corpo">
      {dados.ideias.length ? (
        <ul className="aca-ideias">
          {dados.ideias.map((i) => (
            <li key={i.id} className="aca-cartao aca-ideia">
              <button type="button" className="aca-ideia-corpo" onClick={() => setFolha({ ideia: i })}>
                <span className="aca-ideia-titulo">{i.titulo}</span>
                {i.texto && <span className="aca-ideia-texto">{i.texto}</span>}
              </button>
              <button type="button" className="aca-mini-botao" onClick={() => void virarProducao(i)}>Transformar em produção</button>
            </li>
          ))}
        </ul>
      ) : <section className="aca-cartao"><Vazio texto="Guarde temas que você quer pesquisar: uma observação da sala, uma leitura, uma pergunta. Depois, um toque transforma em produção." acao="Anotar a primeira ideia" onAcao={() => setFolha({})} /></section>}
      <BotaoFlutuante texto="Nova ideia" onClick={() => setFolha({})} />
      {folha && <FolhaIdeia ideia={folha.ideia} onFechar={() => setFolha(null)} />}
    </div>
  );
}

function FolhaIdeia({ ideia, onFechar }: { ideia?: IdeiaPesquisa; onFechar: () => void }) {
  const { db } = useApp();
  const base = useId();
  const [titulo, setTitulo] = useState(ideia?.titulo ?? '');
  const [texto, setTexto] = useState(ideia?.texto ?? '');
  const [erro, setErro] = useState(false);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro(true); return; }
    const repo = repositorioAcademico(db);
    const dados = { titulo: titulo.trim(), texto: texto.trim() || undefined };
    if (ideia) await repo.atualizar(ideia.id, dados); else await repo.criar({ tipo: 'ideia', ...dados });
    onFechar();
  };
  return (
    <Folha titulo={ideia ? 'Editar ideia' : 'Nova ideia de pesquisa'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${base}-t`}>Tema</label>
          <input id={`${base}-t`} type="text" maxLength={200} autoComplete="off" autoFocus value={titulo} aria-invalid={erro || undefined} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${base}-x`}>Anotações (opcional)</label>
          <textarea id={`${base}-x`} rows={5} maxLength={6000} placeholder="Pergunta, autores de referência, onde poderia submeter…" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        {erro && <p className="aviso" role="alert">Escreva o tema.</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit">Salvar</Botao>
          {ideia && <Botao variante="perigo" onClick={() => void repositorioAcademico(db).excluir(ideia.id).then(onFechar)}>Excluir</Botao>}
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
