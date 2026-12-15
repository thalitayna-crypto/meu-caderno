import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import type { DadosDisciplina, Disciplina, Horario } from '../modelo';
import { DIAS_DA_SEMANA, lerNota, validarDisciplina } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

const opcional = (t: string) => (t.trim() ? t.trim() : undefined);
const numeroDecimal = (n: number) => String(n).replace('.', ',');

/** Criar ou editar uma disciplina: nome, professor, horários da semana, período, média para passar e limite de faltas. */
export function FolhaDisciplina({ disciplina, onFechar }: { disciplina?: Disciplina; onFechar: () => void }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const ids = { nome: useId(), professor: useId(), inicio: useId(), fim: useId(), media: useId(), limite: useId(), erro: useId() };
  const campoNome = useRef<HTMLInputElement>(null);
  const ocupado = useRef(false);

  const [nome, setNome] = useState(disciplina?.nome ?? '');
  const [professor, setProfessor] = useState(disciplina?.professor ?? '');
  const [horarios, setHorarios] = useState<Horario[]>(disciplina?.horarios ?? []);
  const [inicio, setInicio] = useState(disciplina?.inicio ?? '');
  const [fim, setFim] = useState(disciplina?.fim ?? '');
  const [media, setMedia] = useState(disciplina ? numeroDecimal(disciplina.mediaMinima) : '6');
  const [limite, setLimite] = useState(disciplina?.limiteFaltas === undefined ? '' : String(disciplina.limiteFaltas));
  const [arquivada, setArquivada] = useState(disciplina?.arquivada ?? false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => campoNome.current?.focus(), []);

  const mudarHorario = (i: number, mudanca: Partial<Horario>) => setHorarios((hs) => hs.map((h, j) => (j === i ? { ...h, ...mudanca } : h)));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado.current) return;
    const mediaMinima = lerNota(media, 10);
    const limiteFaltas = limite.trim() ? Number(limite.trim()) : undefined;
    const dados: DadosDisciplina = {
      nome: nome.trim(),
      professor: opcional(professor),
      horarios: horarios.map((h) => ({ ...h, sala: opcional(h.sala ?? '') })),
      inicio: opcional(inicio),
      fim: opcional(fim),
      mediaMinima: mediaMinima ?? NaN,
      faltas: disciplina?.faltas ?? 0,
      limiteFaltas,
      arquivada,
    };
    const problema = limiteFaltas !== undefined && !(Number.isInteger(limiteFaltas) && limiteFaltas >= 0)
      ? 'O limite de faltas precisa ser um número inteiro.'
      : validarDisciplina(dados);
    setErro(problema);
    if (problema) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      const { disciplinas } = repositoriosFaculdade(db);
      if (disciplina) await disciplinas.atualizar(disciplina.id, dados);
      else await disciplinas.criar(dados);
      onFechar();
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!disciplina || ocupado.current) return;
    ocupado.current = true;
    setSalvando(true);
    try {
      const { disciplinas, avaliacoes } = repositoriosFaculdade(db);
      for (const a of await avaliacoes.listar()) if (a.disciplinaId === disciplina.id) await avaliacoes.excluir(a.id);
      await disciplinas.excluir(disciplina.id);
      onFechar();
      navegar('/faculdade');
    } finally {
      ocupado.current = false;
      setSalvando(false);
    }
  };

  const erroNoNome = erro === 'Dê um nome à disciplina.';

  return (
    <Folha titulo={disciplina ? 'Editar disciplina' : 'Nova disciplina'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={ids.nome}>Nome</label>
          <input
            id={ids.nome} ref={campoNome} type="text" value={nome} autoComplete="off" maxLength={100} placeholder="Ex.: Cálculo I"
            aria-invalid={erroNoNome || undefined} aria-describedby={erroNoNome ? ids.erro : undefined}
            onChange={(e) => setNome(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor={ids.professor}>Professor (opcional)</label>
          <input id={ids.professor} type="text" value={professor} autoComplete="off" maxLength={100} onChange={(e) => setProfessor(e.target.value)} />
        </div>

        <fieldset className="campo faculdade-horarios">
          <legend>Horários das aulas</legend>
          {horarios.length === 0 && <p className="nota">Sem horários: a disciplina não aparece na agenda, só as provas e entregas.</p>}
          {horarios.map((h, i) => (
            <div key={i} className="faculdade-horario">
              <select aria-label={`Dia do horário ${i + 1}`} value={h.diaSemana} onChange={(e) => mudarHorario(i, { diaSemana: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{DIAS_DA_SEMANA[d]}</option>)}
              </select>
              <input type="time" aria-label={`Início do horário ${i + 1}`} value={h.inicio} onChange={(e) => mudarHorario(i, { inicio: e.target.value })} />
              <input type="time" aria-label={`Fim do horário ${i + 1}`} value={h.fim} onChange={(e) => mudarHorario(i, { fim: e.target.value })} />
              <input type="text" aria-label={`Sala do horário ${i + 1} (opcional)`} placeholder="Sala (opcional)" value={h.sala ?? ''} maxLength={40} onChange={(e) => mudarHorario(i, { sala: e.target.value })} />
              <button type="button" className="faculdade-remover" aria-label={`Remover horário ${i + 1}`} onClick={() => setHorarios((hs) => hs.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <Botao variante="secundario" className="faculdade-adicionar" onClick={() => setHorarios((hs) => [...hs, { diaSemana: 1, inicio: '', fim: '' }])}>
            Adicionar horário
          </Botao>
        </fieldset>

        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={ids.inicio}>Começo das aulas (opcional)</label>
            <input id={ids.inicio} type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.fim}>Fim das aulas (opcional)</label>
            <input id={ids.fim} type="date" value={fim} min={inicio || undefined} onChange={(e) => setFim(e.target.value)} />
          </div>
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={ids.media}>Média para passar</label>
            <input id={ids.media} type="text" inputMode="decimal" value={media} maxLength={5} onChange={(e) => setMedia(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.limite}>Limite de faltas (opcional)</label>
            <input id={ids.limite} type="text" inputMode="numeric" value={limite} maxLength={3} onChange={(e) => setLimite(e.target.value)} />
          </div>
        </div>

        {disciplina && (
          <label className="pilula-opcao faculdade-arquivar">
            <input type="checkbox" checked={arquivada} onChange={(e) => setArquivada(e.target.checked)} />
            Arquivada (semestre que já acabou)
          </label>
        )}

        {erro && <p id={ids.erro} className="aviso" role="alert">{erro}</p>}

        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir a disciplina e todas as provas e entregas dela? Não dá para desfazer. Para guardar o histórico, prefira arquivar.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus disabled={salvando} onClick={() => void excluir()}>Excluir de vez</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit" disabled={salvando}>Salvar</Botao>
            {disciplina && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
