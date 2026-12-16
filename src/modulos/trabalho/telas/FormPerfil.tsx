import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { type Cargo, NOME_DO_CARGO, NOME_DO_SETOR, NOME_DO_TURNO, type PerfilTrabalho, type Setor, type Turno } from '../modelo';
import { horarioPadrao } from '../regras';
import { salvarPerfil } from '../repositorios';

const DIAS = [{ d: 1, n: 'Seg' }, { d: 2, n: 'Ter' }, { d: 3, n: 'Qua' }, { d: 4, n: 'Qui' }, { d: 5, n: 'Sex' }, { d: 6, n: 'Sáb' }];
const AJUDA_DO_CARGO: Record<Cargo, string> = {
  apoio: 'Acompanha uma criança: perfil dela, lembretes para os pais, demandas e prazos.',
  sala: 'Apoia a turma: demandas da sala, projetos, atividades e materiais.',
};

/** Formulário do perfil de trabalho. Mudar depois não apaga nada: só troca as abas que aparecem. */
export function FormPerfil({ perfil, onSalvo, onCancelar }: { perfil?: PerfilTrabalho; onSalvo: () => void; onCancelar?: () => void }) {
  const { db } = useApp();
  const ids = { escola: useId(), entrada: useId(), saida: useId(), erro: useId(), cargo: useId() };
  const [escola, setEscola] = useState(perfil?.escola ?? '');
  const [setor, setSetor] = useState<Setor>(perfil?.setor ?? 'infantil');
  const [cargo, setCargo] = useState<Cargo>(perfil?.cargo ?? 'apoio');
  const [turno, setTurno] = useState<Turno>(perfil?.turno ?? 'tarde');
  const [entrada, setEntrada] = useState(perfil?.entrada ?? horarioPadrao('tarde').entrada);
  const [saida, setSaida] = useState(perfil?.saida ?? horarioPadrao('tarde').saida);
  const [dias, setDias] = useState<number[]>(perfil?.dias ?? [1, 2, 3, 4, 5]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const escolherTurno = (t: Turno) => {
    setTurno(t);
    setEntrada(horarioPadrao(t).entrada);
    setSaida(horarioPadrao(t).saida);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = !dias.length ? 'Escolha pelo menos um dia de trabalho.' : entrada && saida && saida <= entrada ? 'A saída precisa ser depois da entrada.' : null;
    setErro(problema);
    if (problema || salvando) return;
    setSalvando(true);
    try {
      await salvarPerfil(db, { escola: escola.trim() || undefined, setor, cargo, turno, entrada: entrada || undefined, saida: saida || undefined, dias: [...dias].sort() });
      onSalvo();
    } finally {
      setSalvando(false);
    }
  };

  const pilulas = <T extends string>(nome: string, valores: T[], nomes: Record<T, string>, atual: T, mudar: (v: T) => void) => (
    <div className="trab-opcoes">
      {valores.map((v) => (
        <label key={v} className="pilula-opcao">
          <input type="radio" name={nome} checked={atual === v} onChange={() => mudar(v)} />
          {nomes[v]}
        </label>
      ))}
    </div>
  );

  return (
    <form className="folha-form trab-perfil" onSubmit={(e) => void salvar(e)} noValidate>
      <div className="campo">
        <label htmlFor={ids.escola}>Escola (opcional)</label>
        <input id={ids.escola} type="text" value={escola} maxLength={60} autoComplete="off" placeholder="Nome ou sigla" onChange={(e) => setEscola(e.target.value)} />
      </div>
      <fieldset className="campo"><legend>Setor</legend>{pilulas('setor', ['infantil', 'fundamental'], NOME_DO_SETOR, setor, setSetor)}</fieldset>
      <fieldset className="campo" aria-describedby={ids.cargo}>
        <legend>Cargo</legend>
        {pilulas('cargo', ['apoio', 'sala'], NOME_DO_CARGO, cargo, setCargo)}
        <p id={ids.cargo} className="nota">{AJUDA_DO_CARGO[cargo]}</p>
      </fieldset>
      <fieldset className="campo"><legend>Turno</legend>{pilulas('turno', ['manha', 'tarde', 'integral'], NOME_DO_TURNO, turno, escolherTurno)}</fieldset>
      <div className="folha-linha">
        <div className="campo">
          <label htmlFor={ids.entrada}>Entrada</label>
          <input id={ids.entrada} type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={ids.saida}>Saída</label>
          <input id={ids.saida} type="time" value={saida} onChange={(e) => setSaida(e.target.value)} />
        </div>
      </div>
      <fieldset className="campo">
        <legend>Dias de trabalho</legend>
        <div className="trab-opcoes">
          {DIAS.map(({ d, n }) => (
            <label key={d} className="pilula-opcao">
              <input type="checkbox" checked={dias.includes(d)} onChange={(e) => setDias((x) => (e.target.checked ? [...x, d] : x.filter((y) => y !== d)))} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}
      <div className="acoes folha-acoes">
        <Botao type="submit" disabled={salvando}>{perfil ? 'Salvar' : 'Começar'}</Botao>
        {onCancelar && <Botao variante="secundario" onClick={onCancelar}>Fechar</Botao>}
      </div>
    </form>
  );
}
