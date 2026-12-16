import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import type { Ideia } from '../modelo';
import { repositoriosFaculdade } from '../repositorios';

/** Anotar uma ideia de TCC ou de projeto. */
export function FolhaIdeia({ ideia, onFechar }: { ideia?: Ideia; onFechar: () => void }) {
  const { db } = useApp();
  const ids = { titulo: useId(), notas: useId(), erro: useId() };
  const campo = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState<Ideia['tipo']>(ideia?.tipo ?? 'tcc');
  const [titulo, setTitulo] = useState(ideia?.titulo ?? '');
  const [notas, setNotas] = useState(ideia?.notas ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => campo.current?.focus(), []);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro('Dê um título à ideia.'); return; }
    if (salvando) return;
    setSalvando(true);
    try {
      const dados = { tipo, titulo: titulo.trim(), notas: notas.trim() || undefined };
      const { ideias } = repositoriosFaculdade(db);
      if (ideia) await ideias.atualizar(ideia.id, dados);
      else await ideias.criar(dados);
      onFechar();
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!ideia) return;
    await repositoriosFaculdade(db).ideias.excluir(ideia.id);
    onFechar();
  };

  return (
    <Folha titulo={ideia ? 'Editar ideia' : 'Nova ideia'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <fieldset className="campo">
          <legend>Para</legend>
          <div className="faculdade-tipos">
            <label className="pilula-opcao"><input type="radio" name="tipo-ideia" checked={tipo === 'tcc'} onChange={() => setTipo('tcc')} />TCC</label>
            <label className="pilula-opcao"><input type="radio" name="tipo-ideia" checked={tipo === 'projeto'} onChange={() => setTipo('projeto')} />Projeto futuro</label>
          </div>
        </fieldset>
        <div className="campo">
          <label htmlFor={ids.titulo}>Título</label>
          <input id={ids.titulo} ref={campo} type="text" value={titulo} maxLength={120} autoComplete="off"
            aria-invalid={erro ? true : undefined} aria-describedby={erro ? ids.erro : undefined} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={ids.notas}>Anotações (opcional)</label>
          <textarea id={ids.notas} value={notas} rows={5} maxLength={4000} placeholder="Tema, perguntas, referências, possíveis orientadores…" onChange={(e) => setNotas(e.target.value)} />
        </div>
        {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir esta ideia? Não dá para desfazer.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void excluir()}>Excluir de vez</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit" disabled={salvando}>Salvar</Botao>
            {ideia && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
