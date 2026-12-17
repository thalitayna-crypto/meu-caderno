import { type FormEvent, useId, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { type DiaISO, formatarDiaLongo } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { ehDiaDeEstagio, formatarHoras, horasCumpridas, horasDoDia } from '../regras';
import { repositorioEstagio } from '../repositorios';
import { useAcoesEstagio } from './contexto';
import type { DadosDoEstagio } from './usoEstagio';

const somar = (hora: string, h: number) => {
  const [a, b] = hora.split(':').map(Number);
  const t = Math.min(23 * 60 + 59, a * 60 + b + Math.round(h * 60));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Registrar um dia de estágio: entrada, saída, atividades, regência e observações. */
export function FolhaDia({ dados, dia, onFechar }: { dados: DadosDoEstagio; dia: DiaISO; onFechar: () => void }) {
  const cfg = dados.cfg!;
  const { db } = useApp();
  const { reagir } = useAcoesEstagio();
  const b = useId();
  const reg = dados.dias.find((d) => d.dia === dia);
  const [entrada, setEntrada] = useState(reg?.entrada ?? cfg.horaEntrada ?? '');
  const [saida, setSaida] = useState(reg?.saida ?? (cfg.horaEntrada ? somar(cfg.horaEntrada, cfg.horasPorDia) : ''));
  const [atividades, setAtividades] = useState(reg?.atividades ?? '');
  const [regencia, setRegencia] = useState(reg?.regencia ?? false);
  const [observacoes, setObservacoes] = useState(reg?.observacoes ?? '');
  const [noDiario, setNoDiario] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const aulas = dados.aulasDo(dia);
  const horas = horasDoDia({ entrada: entrada || undefined, saida: saida || undefined }, cfg.horasPorDia);
  const registroAtividades = dados.docs.find((d) => /Registro de Atividades/i.test(d.nome));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (entrada && saida && saida <= entrada) { setErro('A saída precisa ser depois da entrada.'); return; }
    const d = { tipo: 'dia' as const, estagio: cfg.estagio, dia, entrada: entrada || undefined, saida: saida || undefined, atividades: atividades.trim() || undefined, regencia, observacoes: observacoes.trim() || undefined };
    const repo = repositorioEstagio(db);
    if (reg) await repo.atualizar(reg.id, d); else await repo.criar(d);
    const texto = [atividades.trim(), observacoes.trim()].filter(Boolean).join('\n\n');
    if (noDiario && texto) await repo.criar({ tipo: 'nota', estagio: cfg.estagio, dia, texto, tags: regencia ? ['Rotina', 'Regência'] : ['Rotina'], usarNoRelatorio: false });
    const outros = dados.dias.filter((x) => x.dia !== dia);
    const total = horasCumpridas([...outros, d], cfg);
    reagir(total >= cfg.cargaTotal
      ? { texto: `${formatarHoras(cfg.cargaTotal)} completas! 🎉 Agora é com o relatório.`, humor: 'orgulhoso' }
      : { texto: `Registrado: ${formatarHoras(horas)}. Agora são ${formatarHoras(total)} de ${formatarHoras(cfg.cargaTotal)}.`, humor: 'feliz' });
    onFechar();
  };
  const apagar = async () => {
    if (reg) await repositorioEstagio(db).excluir(reg.id);
    onFechar();
  };

  return (
    <Folha titulo={`Estágio · ${formatarDiaLongo(dia)}`} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        {!ehDiaDeEstagio(cfg, dia) && !reg && <p className="nota">Este não é um dos seus dias de estágio, mas dá para registrar mesmo assim (reposição, dia extra).</p>}
        {aulas.length > 0 && <p className="aviso">Atenção: você tem aula ({aulas.join(', ')}) e estágio no mesmo dia.</p>}
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-e`}>Entrada</label>
            <input id={`${b}-e`} type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-s`}>Saída</label>
            <input id={`${b}-s`} type="time" value={saida} onChange={(e) => setSaida(e.target.value)} />
          </div>
        </div>
        <p className="etg-horas-dia" aria-live="polite">{formatarHoras(horas)} neste dia{!(entrada && saida) ? ` (a carga prevista, sem entrada e saída)` : ''}</p>
        <div className="campo">
          <label htmlFor={`${b}-a`}>Atividades realizadas</label>
          <textarea id={`${b}-a`} rows={3} maxLength={2000} placeholder="Ex.: acompanhei a reunião de planejamento com a coordenação." value={atividades} onChange={(e) => setAtividades(e.target.value)} />
        </div>
        <label className="etg-check"><input type="checkbox" checked={regencia} onChange={(e) => setRegencia(e.target.checked)} />Houve regência (eu conduzi a atividade)</label>
        <div className="campo">
          <label htmlFor={`${b}-o`}>Observações do dia (opcional)</label>
          <textarea id={`${b}-o`} rows={2} maxLength={2000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </div>
        <label className="etg-check"><input type="checkbox" checked={noDiario} onChange={(e) => setNoDiario(e.target.checked)} />Guardar também no diário de campo</label>
        {registroAtividades && <Link to={`/estagio/documentos?doc=${registroAtividades.id}`} className="etg-link" onClick={onFechar}>Abrir o Registro de Atividades →</Link>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="folha-acoes">
          {reg && <Botao variante="secundario" onClick={() => void apagar()}>Apagar registro</Botao>}
          <Botao variante="secundario" onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit">{reg ? 'Salvar' : 'Registrar o dia'}</Botao>
        </div>
      </form>
    </Folha>
  );
}
