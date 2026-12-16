import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { formatarDiaCurto, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Folha } from '../../../visual/componentes/Folha';
import type { Etapa, Projeto } from '../modelo';
import { lembreteDePrazo } from '../regras';
import { repositorioItens } from '../repositorios';
import { Check, Etiqueta, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** Projetos da turma com etapas (marcáveis) e prazos. */
export function AbaProjetos({ dados }: { dados: DadosTrabalho }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [folha, setFolha] = useState<{ item?: Projeto } | null>(null);
  const projetos = doTipo(dados.itens, 'projeto').sort((a, b) => (a.prazo ?? '9').localeCompare(b.prazo ?? '9'));
  const marcarEtapa = (p: Projeto, i: number) => void repositorioItens(db).atualizar(p.id, { etapas: p.etapas.map((e, j) => (j === i ? { ...e, feita: !e.feita } : e)) });

  return (
    <div className="trab-corpo">
      {projetos.length ? (
        <div className="trab-projetos">
          {projetos.map((p) => {
            const feitas = p.etapas.filter((e) => e.feita).length;
            const pct = p.etapas.length ? Math.round((feitas / p.etapas.length) * 100) : 0;
            return (
              <section key={p.id} className="trab-cartao trab-projeto" aria-label={p.titulo}>
                <div className="trab-cartao-cabeca">
                  <h2 className="titulo titulo-secao">{p.titulo}</h2>
                  <button type="button" className="trab-link" onClick={() => setFolha({ item: p })}>Editar</button>
                </div>
                <span className="trab-etiquetas">
                  {p.prazo && <Etiqueta tom={p.prazo < hoje && pct < 100 ? 'vermelho' : 'neutro'}>Prazo {formatarDiaCurto(p.prazo)}</Etiqueta>}
                  {p.etapas.length > 0 && <Etiqueta tom={pct === 100 ? 'verde' : 'neutro'}>{feitas} de {p.etapas.length} etapas</Etiqueta>}
                </span>
                {p.etapas.length > 0 && (
                  <>
                    <div className="trab-barra" role="progressbar" aria-label={`Progresso de ${p.titulo}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></div>
                    <ul className="trab-lista">
                      {p.etapas.map((e, i) => (
                        <li key={i} className={`trab-item${e.feita ? ' trab-item-feito' : ''}`}>
                          <Check feito={e.feita} rotulo={e.feita ? `Reabrir etapa ${e.texto}` : `Concluir etapa ${e.texto}`} onClick={() => marcarEtapa(p, i)} />
                          <span className="trab-item-corpo trab-item-estatico">
                            <span className="trab-item-titulo">{e.texto}</span>
                            {e.prazo && !e.feita && <span className="nota">{formatarDiaCurto(e.prazo)} · {lembreteDePrazo(e.prazo, hoje)}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {p.notas && <p className="trab-nota-texto">{p.notas}</p>}
              </section>
            );
          })}
        </div>
      ) : <section className="trab-cartao"><Vazio texto="Nenhum projeto em andamento." acao="Criar o primeiro projeto" onAcao={() => setFolha({})} /></section>}
      <BotaoFlutuante texto="Novo projeto" onClick={() => setFolha({})} />
      {folha && <FolhaProjeto projeto={folha.item} onFechar={() => setFolha(null)} />}
    </div>
  );
}

function FolhaProjeto({ projeto, onFechar }: { projeto?: Projeto; onFechar: () => void }) {
  const { db } = useApp();
  const ids = { titulo: useId(), prazo: useId(), notas: useId() };
  const campo = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState(projeto?.titulo ?? '');
  const [prazo, setPrazo] = useState(projeto?.prazo ?? '');
  const [notas, setNotas] = useState(projeto?.notas ?? '');
  const [etapas, setEtapas] = useState<Etapa[]>(projeto?.etapas ?? []);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => campo.current?.focus(), []);
  const mudar = (i: number, m: Partial<Etapa>) => setEtapas((es) => es.map((e, j) => (j === i ? { ...e, ...m } : e)));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro('Dê um nome ao projeto.'); return; }
    const dados = {
      tipo: 'projeto' as const, titulo: titulo.trim(), prazo: prazo || undefined, notas: notas.trim() || undefined,
      etapas: etapas.filter((x) => x.texto.trim()).map((x) => ({ ...x, texto: x.texto.trim(), prazo: x.prazo || undefined })),
    };
    const repo = repositorioItens(db);
    if (projeto) await repo.atualizar(projeto.id, dados);
    else await repo.criar(dados);
    onFechar();
  };

  return (
    <Folha titulo={projeto ? 'Editar projeto' : 'Novo projeto'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={ids.titulo}>Projeto</label>
          <input id={ids.titulo} ref={campo} type="text" value={titulo} maxLength={120} autoComplete="off" aria-invalid={erro ? true : undefined} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={ids.prazo}>Prazo (opcional)</label>
          <input id={ids.prazo} type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
        </div>
        <fieldset className="campo trab-etapas">
          <legend>Etapas</legend>
          {etapas.map((et, i) => (
            <div key={i} className="trab-etapa">
              <input type="text" aria-label={`Etapa ${i + 1}`} value={et.texto} maxLength={140} placeholder="O que fazer" onChange={(e) => mudar(i, { texto: e.target.value })} />
              <input type="date" aria-label={`Prazo da etapa ${i + 1}`} value={et.prazo ?? ''} onChange={(e) => mudar(i, { prazo: e.target.value })} />
              <button type="button" className="trab-remover" aria-label={`Remover etapa ${i + 1}`} onClick={() => setEtapas((es) => es.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <Botao variante="secundario" className="trab-botao-pequeno" onClick={() => setEtapas((es) => [...es, { texto: '', feita: false }])}>Adicionar etapa</Botao>
        </fieldset>
        <div className="campo">
          <label htmlFor={ids.notas}>Anotações (opcional)</label>
          <textarea id={ids.notas} rows={3} maxLength={4000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir o projeto? Não dá para desfazer.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioItens(db).excluir(projeto!.id).then(onFechar)}>Excluir de vez</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {projeto && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
