import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { type MarcaDoDia, NOME_DA_MARCA, type RegistroDoDia } from '../modelo';
import { repositorioItens } from '../repositorios';

const MARCAS: MarcaDoDia[] = ['positivo', 'atencao', 'comunicar'];

/** Campo rápido do registro do dia: texto e marcas. Se já existe o de hoje, edita ele. */
export function RegistroRapido({ dia, existente, rotulo = 'Como foi o turno de hoje?', onSalvo }: {
  dia: string; existente?: RegistroDoDia; rotulo?: string; onSalvo?: () => void;
}) {
  const { db } = useApp();
  const id = useId();
  const [texto, setTexto] = useState(existente?.texto ?? '');
  const [marcas, setMarcas] = useState<MarcaDoDia[]>(existente?.marcas ?? []);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) { setErro(true); return; }
    setErro(false);
    const repo = repositorioItens(db);
    if (existente) await repo.atualizar(existente.id, { texto: texto.trim(), marcas });
    else await repo.criar({ tipo: 'registro', dia, texto: texto.trim(), marcas });
    setSalvo(true);
    onSalvo?.();
  };

  return (
    <form className="trab-registro" onSubmit={(e) => void salvar(e)} noValidate>
      <label htmlFor={id} className="trab-registro-rotulo">{rotulo}</label>
      <textarea
        id={id} rows={3} maxLength={4000} value={texto} placeholder="Comportamento, avanços, dificuldades, o que combinar amanhã…"
        aria-invalid={erro || undefined} onChange={(e) => { setTexto(e.target.value); setSalvo(false); }}
      />
      <div className="trab-opcoes" role="group" aria-label="Marcas do dia">
        {MARCAS.map((m) => (
          <label key={m} className={`pilula-opcao trab-marca-${m}`}>
            <input type="checkbox" checked={marcas.includes(m)} onChange={(e) => { setMarcas((x) => (e.target.checked ? [...x, m] : x.filter((y) => y !== m))); setSalvo(false); }} />
            {NOME_DA_MARCA[m]}
          </label>
        ))}
      </div>
      {erro && <p className="aviso" role="alert">Escreva alguma coisa antes de salvar.</p>}
      <div className="trab-registro-acoes">
        <Botao type="submit">{existente ? 'Atualizar registro' : 'Salvar registro'}</Botao>
        {salvo && <span className="trab-salvo" role="status">Registro salvo</span>}
      </div>
    </form>
  );
}
