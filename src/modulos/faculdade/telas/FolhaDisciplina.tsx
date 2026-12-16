import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import {
  type AreaDoConhecimento, CORES_DISCIPLINA, type DadosDisciplina, type Disciplina, type Horario, type Modalidade, NOME_DA_AREA, NOME_DA_MODALIDADE,
} from '../modelo';
import { DIAS_DA_SEMANA, lerNota, proximaCorLivre, validarDisciplina } from '../regras';
import { repositoriosFaculdade } from '../repositorios';

const opcional = (t: string) => (t.trim() ? t.trim() : undefined);
const numeroDecimal = (n: number) => String(n).replace('.', ',');

const MODALIDADES: Modalidade[] = ['presencial', 'hibrida', 'online'];
const AJUDA_DA_MODALIDADE: Record<Modalidade, string> = {
  presencial: 'Aulas na sala, com chamada.',
  hibrida: 'Aulas e 2 questionários do AVA, que somam até 2 pontos na média.',
  online: 'DOL: 4 questionários do AVA e a prova AV2, com prazos no Calendário.',
};
const inteiroOpcional = (t: string) => (t.trim() ? Number(t.trim()) : undefined);
const inteiroValido = (n: number | undefined) => n === undefined || (Number.isInteger(n) && n >= 0);

/**
 * Criar ou editar uma disciplina: nome, professor, modalidade, cor, área, horários da semana, período,
 * carga horária, link da aula, conteúdo, média para passar e limite de faltas.
 */
export function FolhaDisciplina({ disciplina, disciplinas = [], onFechar }: { disciplina?: Disciplina; disciplinas?: Disciplina[]; onFechar: () => void }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const ids = {
    nome: useId(), professor: useId(), inicio: useId(), fim: useId(), media: useId(), limite: useId(), erro: useId(),
    area: useId(), carga: useId(), link: useId(), conteudo: useId(), ajudaModalidade: useId(),
  };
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
  const [modalidade, setModalidade] = useState<Modalidade>(disciplina?.modalidade ?? 'presencial');
  const [cor, setCor] = useState(disciplina?.cor ?? proximaCorLivre(disciplinas.filter((d) => !d.arquivada)));
  const [area, setArea] = useState<AreaDoConhecimento | ''>(disciplina?.area ?? '');
  const [carga, setCarga] = useState(disciplina?.cargaHoraria === undefined ? '' : String(disciplina.cargaHoraria));
  const [link, setLink] = useState(disciplina?.link ?? '');
  const [conteudo, setConteudo] = useState(disciplina?.conteudoTotal === undefined ? '' : String(disciplina.conteudoTotal));
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => campoNome.current?.focus(), []);

  const mudarHorario = (i: number, mudanca: Partial<Horario>) => setHorarios((hs) => hs.map((h, j) => (j === i ? { ...h, ...mudanca } : h)));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado.current) return;
    const mediaMinima = lerNota(media, 10);
    const limiteFaltas = inteiroOpcional(limite);
    const cargaHoraria = inteiroOpcional(carga);
    const conteudoTotal = inteiroOpcional(conteudo);
    const linkLimpo = link.trim() ? (/^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`) : undefined;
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
      modalidade,
      cor,
      area: area || undefined,
      cargaHoraria,
      link: linkLimpo,
      conteudoTotal,
      conteudoFeito: conteudoTotal === undefined ? undefined : Math.min(disciplina?.conteudoFeito ?? 0, conteudoTotal),
      presencas: disciplina?.presencas,
    };
    const problema = !inteiroValido(limiteFaltas)
      ? 'O limite de faltas precisa ser um número inteiro.'
      : !inteiroValido(cargaHoraria) ? 'A carga horária precisa ser um número inteiro de horas.'
        : !inteiroValido(conteudoTotal) ? 'O conteúdo precisa ser um número inteiro (de capítulos, unidades…).'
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

        <fieldset className="campo">
          <legend>Modalidade</legend>
          <div className="faculdade-tipos" aria-describedby={ids.ajudaModalidade}>
            {MODALIDADES.map((m) => (
              <label key={m} className="pilula-opcao">
                <input type="radio" name="modalidade" checked={modalidade === m} onChange={() => setModalidade(m)} />
                {NOME_DA_MODALIDADE[m]}
              </label>
            ))}
          </div>
          <p id={ids.ajudaModalidade} className="nota">{AJUDA_DA_MODALIDADE[modalidade]}</p>
        </fieldset>

        <fieldset className="campo">
          <legend>Cor</legend>
          <div className="fac-cores">
            {CORES_DISCIPLINA.map((c) => (
              <label key={c.id} className="fac-cor" style={{ background: c.valor }} title={c.nome}>
                <input type="radio" name="cor" aria-label={c.nome} checked={cor === c.id} onChange={() => setCor(c.id)} />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="campo">
          <label htmlFor={ids.area}>Área (opcional)</label>
          <select id={ids.area} value={area} onChange={(e) => setArea(e.target.value as AreaDoConhecimento | '')}>
            <option value="">—</option>
            {(Object.keys(NOME_DA_AREA) as AreaDoConhecimento[]).map((a) => <option key={a} value={a}>{NOME_DA_AREA[a]}</option>)}
          </select>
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

        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={ids.carga}>Carga horária em horas (opcional)</label>
            <input id={ids.carga} type="text" inputMode="numeric" value={carga} maxLength={4} onChange={(e) => setCarga(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={ids.conteudo}>Capítulos ou unidades (opcional)</label>
            <input id={ids.conteudo} type="text" inputMode="numeric" value={conteudo} maxLength={3} onChange={(e) => setConteudo(e.target.value)} />
          </div>
        </div>
        <div className="campo">
          <label htmlFor={ids.link}>Link da sala virtual ou do AVA (opcional)</label>
          <input id={ids.link} type="url" inputMode="url" value={link} maxLength={300} placeholder="https://…" autoComplete="off" onChange={(e) => setLink(e.target.value)} />
        </div>

        {disciplina && (
          <label className="pilula-opcao faculdade-arquivar">
            <input type="checkbox" checked={arquivada} onChange={(e) => setArquivada(e.target.checked)} />
            Concluída (o semestre acabou)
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
