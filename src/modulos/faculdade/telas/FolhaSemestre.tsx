import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import type { Semestre } from '../modelo';
import { validarSemestre } from '../regras';
import { salvarSemestre } from '../repositorios';

/** Datas do semestre atual (e um nome opcional, como "2026.2"). */
export function FolhaSemestre({ semestre, onFechar }: { semestre?: Semestre; onFechar: () => void }) {
  const { db } = useApp();
  const ids = { nome: useId(), inicio: useId(), fim: useId(), erro: useId() };
  const campo = useRef<HTMLInputElement>(null);
  const [nome, setNome] = useState(semestre?.nome ?? '');
  const [inicio, setInicio] = useState(semestre?.inicio ?? '');
  const [fim, setFim] = useState(semestre?.fim ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => campo.current?.focus(), []);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = validarSemestre({ inicio, fim });
    setErro(problema);
    if (problema || salvando) return;
    setSalvando(true);
    try {
      await salvarSemestre(db, { nome: nome.trim() || undefined, inicio, fim });
      onFechar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Folha titulo="Datas do semestre" onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={ids.nome}>Nome (opcional)</label>
          <input id={ids.nome} ref={campo} type="text" value={nome} maxLength={30} placeholder="Ex.: 2026.2" autoComplete="off" onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={ids.inicio}>Começo</label>
            <input id={ids.inicio} type="date" value={inicio} aria-describedby={erro ? ids.erro : undefined} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.fim}>Fim</label>
            <input id={ids.fim} type="date" value={fim} min={inicio || undefined} aria-describedby={erro ? ids.erro : undefined} onChange={(e) => setFim(e.target.value)} />
          </div>
        </div>
        <p className="nota">Disciplinas sem período próprio usam estas datas para as aulas no Calendário.</p>
        {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit" disabled={salvando}>Salvar</Botao>
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
