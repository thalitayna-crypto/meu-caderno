import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { NOME_DA_ENERGIA, type Projeto, type Sessao } from '../modelo';
import { focoAtual, proximoTopico } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { type DadosEstudos, usePeriodos } from './usoEstudos';

const RAPIDOS = [15, 30, 45, 60, 90, 120];
const rotuloTempo = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)}h${m % 60}` : `${m / 60}h`);

/** "Em quê" vira um valor só: área, curso ou projeto. */
function alvoDe(s?: Partial<Sessao>): string {
  if (s?.cursoId) return `curso:${s.cursoId}`;
  if (s?.projetoId) return `projeto:${s.projetoId}`;
  if (s?.areaId) return `area:${s.areaId}`;
  return '';
}

/** Registrar estudo: tempo e diário no mesmo lugar. Ao salvar, avisa quanto tempo foi (para o robô comemorar). */
export function FolhaRegistro({ dados, sessao, predefinido, onFechar, onSalvo }: {
  dados: DadosEstudos; sessao?: Sessao; predefinido?: Partial<Sessao>; onFechar: () => void; onSalvo?: (minutos: number) => void;
}) {
  const { db } = useApp();
  const base = useId();
  const per = usePeriodos();
  const focoSemana = focoAtual(dados.focos, 'semana', per.semana);
  const [dia, setDia] = useState(sessao?.dia ?? per.hoje);
  const [minutos, setMinutos] = useState(sessao?.minutos ?? 0);
  const [horasTexto, setHorasTexto] = useState(sessao ? String(Math.floor(sessao.minutos / 60)) : '');
  const [minTexto, setMinTexto] = useState(sessao ? String(sessao.minutos % 60) : '');
  const [alvo, setAlvo] = useState(alvoDe(sessao ?? predefinido) || (focoSemana ? `area:${focoSemana.areaId}` : ''));
  const [estudei, setEstudei] = useState(sessao?.estudei ?? '');
  const [aprendi, setAprendi] = useState(sessao?.aprendi ?? '');
  const [duvida, setDuvida] = useState(sessao?.duvida ?? '');
  const [energia, setEnergia] = useState<1 | 2 | 3 | undefined>(sessao?.energia);
  const [concluiTopico, setConcluiTopico] = useState(false);
  const [progressoCurso, setProgressoCurso] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const [tipoAlvo, idAlvo] = alvo.split(':');
  const projeto: Projeto | undefined = tipoAlvo === 'projeto' ? dados.projetos.find((p) => p.id === idAlvo) : undefined;
  const curso = tipoAlvo === 'curso' ? dados.cursos.find((c) => c.id === idAlvo) : undefined;
  const topico = projeto && proximoTopico(projeto);
  const ativos = <T extends { status: string }>(l: T[]) => l.filter((x) => x.status === 'ativo' || x.status === 'pausado');

  const escolherRapido = (m: number) => { setMinutos(m); setHorasTexto(String(Math.floor(m / 60))); setMinTexto(String(m % 60)); };
  const mudarManual = (h: string, m: string) => {
    setHorasTexto(h); setMinTexto(m);
    const total = (Number(h) || 0) * 60 + (Number(m) || 0);
    setMinutos(Number.isFinite(total) ? total : 0);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(minutos) || minutos < 0 || minutos > 24 * 60) { setErro('Confira o tempo.'); return; }
    if (!minutos && !estudei.trim() && !aprendi.trim() && !duvida.trim()) { setErro('Coloque o tempo ou escreva o que estudou.'); return; }
    if (!dia) { setErro('Escolha o dia.'); return; }
    const dados2 = {
      tipo: 'sessao' as const, dia, minutos,
      areaId: tipoAlvo === 'area' ? idAlvo : undefined, cursoId: tipoAlvo === 'curso' ? idAlvo : undefined, projetoId: tipoAlvo === 'projeto' ? idAlvo : undefined,
      estudei: estudei.trim() || undefined, aprendi: aprendi.trim() || undefined, duvida: duvida.trim() || undefined, energia,
    };
    const repo = repositorioEstudos(db);
    if (sessao) await repo.atualizar(sessao.id, dados2); else await repo.criar(dados2);
    if (projeto && topico && concluiTopico) {
      await repo.atualizar(projeto.id, { topicos: projeto.topicos.map((t) => (t.id === topico.id ? { ...t, feito: true, feitoEm: dia } : t)) });
    }
    if (curso && progressoCurso !== null && progressoCurso !== curso.progresso) {
      await repo.atualizar(curso.id, { progresso: progressoCurso, ...(progressoCurso >= 100 ? { status: 'concluido' as const } : {}) });
    }
    onFechar();
    if (!sessao) onSalvo?.(minutos);
  };

  return (
    <Folha titulo={sessao ? 'Editar registro' : 'Registrar estudo'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <fieldset className="campo">
          <legend>Quanto tempo</legend>
          <div className="est-opcoes">
            {RAPIDOS.map((m) => (
              <button key={m} type="button" className="est-chip" aria-pressed={minutos === m} onClick={() => escolherRapido(m)}>{rotuloTempo(m)}</button>
            ))}
          </div>
          <div className="est-tempo-manual">
            <label><input type="text" inputMode="numeric" maxLength={2} aria-label="Horas" value={horasTexto} onChange={(e) => mudarManual(e.target.value, minTexto)} /> h</label>
            <label><input type="text" inputMode="numeric" maxLength={3} aria-label="Minutos" value={minTexto} onChange={(e) => mudarManual(horasTexto, e.target.value)} /> min</label>
          </div>
        </fieldset>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${base}-alvo`}>Em quê</label>
            <select id={`${base}-alvo`} value={alvo} onChange={(e) => { setAlvo(e.target.value); setConcluiTopico(false); setProgressoCurso(null); }}>
              <option value="">Sem área</option>
              {dados.areas.length > 0 && <optgroup label="Áreas de interesse">{dados.areas.map((a) => <option key={a.id} value={`area:${a.id}`}>{a.nome}</option>)}</optgroup>}
              {ativos(dados.cursos).length > 0 && <optgroup label="Cursos">{ativos(dados.cursos).map((c) => <option key={c.id} value={`curso:${c.id}`}>{c.titulo}</option>)}</optgroup>}
              {ativos(dados.projetos).length > 0 && <optgroup label="Faculdade particular">{ativos(dados.projetos).map((p) => <option key={p.id} value={`projeto:${p.id}`}>{p.titulo}</option>)}</optgroup>}
            </select>
          </div>
          <div className="campo">
            <label htmlFor={`${base}-dia`}>Dia</label>
            <input id={`${base}-dia`} type="date" value={dia} max={per.hoje} onChange={(e) => setDia(e.target.value)} />
          </div>
        </div>
        {topico && !sessao && (
          <label className="pilula-opcao est-caixa"><input type="checkbox" checked={concluiTopico} onChange={(e) => setConcluiTopico(e.target.checked)} />Concluí o tópico: {topico.texto}</label>
        )}
        {curso && !sessao && (
          <div className="campo">
            <label htmlFor={`${base}-prog`}>Progresso do curso agora: {progressoCurso ?? curso.progresso}%</label>
            <input id={`${base}-prog`} type="range" min={0} max={100} step={5} value={progressoCurso ?? curso.progresso} onChange={(e) => setProgressoCurso(Number(e.target.value))} />
          </div>
        )}
        <div className="campo">
          <label htmlFor={`${base}-estudei`}>O que estudei</label>
          <input id={`${base}-estudei`} type="text" maxLength={200} autoComplete="off" placeholder="Ex.: aula 3, capítulo 2 do livro…" value={estudei} onChange={(e) => setEstudei(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${base}-aprendi`}>O que aprendi / insight (opcional)</label>
          <textarea id={`${base}-aprendi`} rows={3} maxLength={4000} value={aprendi} onChange={(e) => setAprendi(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${base}-duvida`}>Ficou alguma dúvida? (opcional)</label>
          <input id={`${base}-duvida`} type="text" maxLength={300} autoComplete="off" value={duvida} onChange={(e) => setDuvida(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Energia (opcional)</legend>
          <div className="est-opcoes">
            {([1, 2, 3] as const).map((n) => (
              <label key={n} className="pilula-opcao"><input type="checkbox" checked={energia === n} onChange={(e) => setEnergia(e.target.checked ? n : undefined)} />{NOME_DA_ENERGIA[n]}</label>
            ))}
          </div>
        </fieldset>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir este registro?</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioEstudos(db).excluir(sessao!.id).then(onFechar)}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">{sessao ? 'Salvar' : 'Registrar'}</Botao>
            {sessao && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
