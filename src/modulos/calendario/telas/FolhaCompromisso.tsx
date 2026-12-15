import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useApp } from '../../../estado';
import type { DiaISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import type { Compromisso, DadosCompromisso, Repeticao } from '../modelo';
import { repositorioCompromissos } from '../repositorio';
import { linkGoogleAgenda, validarCompromisso } from '../regras';

const REPETICOES: { valor: Repeticao; nome: string }[] = [
  { valor: 'nao', nome: 'Não repete' },
  { valor: 'semanal', nome: 'Toda semana' },
  { valor: 'mensal', nome: 'Todo mês' },
  { valor: 'anual', nome: 'Todo ano' },
];

/** Campo opcional vazio vira undefined, para não guardar texto em branco. */
const opcional = (t: string) => (t.trim() ? t.trim() : undefined);

/** Criar ou editar um compromisso. Numa série que se repete, a edição vale para todas as repetições. */
export function FolhaCompromisso({ compromisso, dia, onFechar }: { compromisso?: Compromisso; dia: DiaISO; onFechar: () => void }) {
  const { db } = useApp();
  const idTitulo = useId();
  const ids = { nome: useId(), dia: useId(), hora: useId(), fim: useId(), repetir: useId(), ate: useId(), local: useId(), notas: useId(), erro: useId() };
  const caixa = useRef<HTMLDivElement>(null);
  const campoNome = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);

  const [titulo, setTitulo] = useState(compromisso?.titulo ?? '');
  const [diaEscolhido, setDia] = useState<DiaISO>(compromisso?.dia ?? dia);
  const [diaTodo, setDiaTodo] = useState(!compromisso?.hora);
  const [hora, setHora] = useState(compromisso?.hora ?? '');
  const [horaFim, setHoraFim] = useState(compromisso?.horaFim ?? '');
  const [repeticao, setRepeticao] = useState<Repeticao>(compromisso?.repeticao ?? 'nao');
  const [ate, setAte] = useState(compromisso?.ate ?? '');
  const [local, setLocal] = useState(compromisso?.local ?? '');
  const [notas, setNotas] = useState(compromisso?.notas ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => campoNome.current?.focus(), []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFechar();
      } else if (e.key === 'Tab' && caixa.current) {
        // Mantém o foco dentro da folha.
        const focaveis = [...caixa.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
        const [primeiro, ultimo] = [focaveis[0], focaveis[focaveis.length - 1]];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus(); }
      }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onFechar]);

  const dados: DadosCompromisso = {
    titulo: titulo.trim(),
    dia: diaEscolhido,
    hora: diaTodo ? undefined : opcional(hora),
    horaFim: diaTodo ? undefined : opcional(horaFim),
    repeticao,
    ate: repeticao === 'nao' ? undefined : opcional(ate),
    local: opcional(local),
    notas: opcional(notas),
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado.current) return;
    const problema = !diaTodo && !hora ? 'Escolha o horário de início ou marque "Dia todo".' : validarCompromisso(dados);
    setErro(problema);
    if (problema) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      const repo = repositorioCompromissos(db);
      if (compromisso) await repo.atualizar(compromisso.id, dados);
      else await repo.criar(dados);
      onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!compromisso || ocupado.current) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      await repositorioCompromissos(db).excluir(compromisso.id);
      onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const erroNoNome = erro === 'Dê um nome ao compromisso.';

  return (
    <div className="folha-fundo">
      <div ref={caixa} role="dialog" aria-modal="true" aria-labelledby={idTitulo} className="folha-lancamento">
        <h2 id={idTitulo} className="titulo titulo-secao">{compromisso ? 'Editar compromisso' : 'Novo compromisso'}</h2>
        <form className="compromisso-form" onSubmit={(e) => void salvar(e)} noValidate>
          <div className="campo">
            <label htmlFor={ids.nome}>Nome</label>
            <input
              id={ids.nome} ref={campoNome} type="text" value={titulo} autoComplete="off" maxLength={120}
              placeholder="Ex.: Dentista, aula de inglês"
              aria-invalid={erroNoNome || undefined} aria-describedby={erroNoNome ? ids.erro : undefined}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </div>

          <div className="compromisso-linha">
            <div className="campo">
              <label htmlFor={ids.dia}>Dia</label>
              <input id={ids.dia} type="date" value={diaEscolhido} required onChange={(e) => setDia(e.target.value)} />
            </div>
            <label className="pilula-opcao compromisso-dia-todo">
              <input type="checkbox" checked={diaTodo} onChange={(e) => setDiaTodo(e.target.checked)} />
              Dia todo
            </label>
          </div>

          {!diaTodo && (
            <div className="compromisso-linha">
              <div className="campo">
                <label htmlFor={ids.hora}>Início</label>
                <input id={ids.hora} type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor={ids.fim}>Fim (opcional)</label>
                <input id={ids.fim} type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} />
              </div>
            </div>
          )}

          <div className="compromisso-linha">
            <div className="campo">
              <label htmlFor={ids.repetir}>Repetir</label>
              <select id={ids.repetir} value={repeticao} onChange={(e) => setRepeticao(e.target.value as Repeticao)}>
                {REPETICOES.map((r) => <option key={r.valor} value={r.valor}>{r.nome}</option>)}
              </select>
            </div>
            {repeticao !== 'nao' && (
              <div className="campo">
                <label htmlFor={ids.ate}>Até (opcional)</label>
                <input id={ids.ate} type="date" value={ate} min={diaEscolhido} onChange={(e) => setAte(e.target.value)} />
              </div>
            )}
          </div>
          {compromisso && compromisso.repeticao !== 'nao' && (
            <p className="nota">As mudanças valem para todas as repetições.</p>
          )}

          <div className="campo">
            <label htmlFor={ids.local}>Local (opcional)</label>
            <input id={ids.local} type="text" value={local} autoComplete="off" maxLength={120} onChange={(e) => setLocal(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.notas}>Notas (opcional)</label>
            <textarea id={ids.notas} value={notas} rows={2} maxLength={1000} onChange={(e) => setNotas(e.target.value)} />
          </div>

          {compromisso && (
            <a className="compromisso-google" href={linkGoogleAgenda(compromisso, compromisso.dia)} target="_blank" rel="noopener noreferrer">
              Adicionar ao Google Agenda, para receber lembretes
            </a>
          )}

          {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}

          {confirmando ? (
            <div className="confirmacao">
              <p>{compromisso?.repeticao !== 'nao' ? 'Excluir este compromisso e todas as repetições? Não dá para desfazer.' : 'Excluir este compromisso? Não dá para desfazer.'}</p>
              <div className="acoes">
                <Botao variante="perigo" autoFocus disabled={salvando} onClick={() => void excluir()}>Excluir de vez</Botao>
                <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
              </div>
            </div>
          ) : (
            <div className="acoes compromisso-acoes">
              <Botao type="submit" disabled={salvando}>Salvar</Botao>
              {compromisso && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
              <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
