import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';

import { Botao } from '../../../visual/componentes/Botao';
import { type ConfigEstagio, DIAS_DA_SEMANA, ESTAGIOS, type QualEstagio } from '../modelo';
import { fimPrevisto, formatarHoras, prazoDoRelatorio, diaNaFrase } from '../regras';
import { type DadosConfig, salvarConfig } from '../repositorios';

/** Configuração do estágio: qual é, os dias, a carga e a aula obrigatória (que vira disciplina na Faculdade). */
export function FormConfig({ cfg, onSalvo, textoBotao }: { cfg?: ConfigEstagio; onSalvo?: (c: DadosConfig) => void; textoBotao: string }) {
  const { db } = useApp();
  const b = useId();
  const [estagio, setEstagio] = useState<QualEstagio | undefined>(cfg?.estagio);
  const [dias, setDias] = useState<number[]>(cfg?.diasSemana ?? []);
  const [horas, setHoras] = useState(cfg?.horasPorDia ?? 4);
  const [entrada, setEntrada] = useState(cfg?.horaEntrada ?? '');
  const [inicio, setInicio] = useState(cfg?.inicio ?? '');
  const [total, setTotal] = useState(String(cfg?.cargaTotal ?? 60));
  const [temAula, setTemAula] = useState(!!cfg?.aula);
  const [aulaDia, setAulaDia] = useState(cfg?.aula?.diaSemana ?? 1);
  const [aulaInicio, setAulaInicio] = useState(cfg?.aula?.inicio ?? '');
  const [aulaFim, setAulaFim] = useState(cfg?.aula?.fim ?? '');
  const [aulaLocal, setAulaLocal] = useState(cfg?.aula?.local ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const carga = Number(total.replace(',', '.'));
  const rascunho: ConfigEstagio = {
    ...(cfg ?? {}), tipo: 'config', estagio: estagio ?? 'III', diasSemana: dias, horasPorDia: horas, inicio: inicio || undefined,
    cargaTotal: carga > 0 ? carga : 60, prazoRelatorioDias: cfg?.prazoRelatorioDias ?? 20,
  };
  const previsao = inicio && dias.length ? fimPrevisto(rascunho, [], inicio) : undefined;

  const alternarDia = (d: number) => setDias((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d].sort()));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!estagio) { setErro('Escolha qual estágio você vai fazer.'); return; }
    if (!dias.length) { setErro('Marque os dias da semana em que você vai ao estágio.'); return; }
    if (!(carga > 0)) { setErro('Escreva a carga horária total.'); return; }
    if (temAula && (!aulaInicio || !aulaFim || aulaFim <= aulaInicio)) { setErro('Escreva o horário da aula obrigatória (o fim depois do início).'); return; }
    setSalvando(true);
    const { tipo: _t, disciplinaId: _d, ...resto } = rascunho;
    const dados: DadosConfig = {
      ...resto, horaEntrada: entrada || undefined,
      aula: temAula ? { diaSemana: aulaDia, inicio: aulaInicio, fim: aulaFim, local: aulaLocal.trim() || undefined } : undefined,
    };
    await salvarConfig(db, dados);
    setSalvando(false);
    onSalvo?.(dados);
  };

  return (
    <form className="folha-form etg-config" onSubmit={(e) => void salvar(e)} noValidate>
      <fieldset className="campo">
        <legend>Qual estágio você está fazendo?</legend>
        <div className="etg-escolha">
          {(['III', 'IV'] as QualEstagio[]).map((q) => (
            <label key={q} className={`etg-opcao-estagio${estagio === q ? ' etg-opcao-on' : ''}`}>
              <input type="radio" name={`${b}-e`} checked={estagio === q} onChange={() => setEstagio(q)} />
              <span className="etg-opcao-numero" aria-hidden="true">{q}</span>
              <span className="etg-opcao-texto"><strong>{ESTAGIOS[q].titulo}</strong><span>{ESTAGIOS[q].semestre}º semestre</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="campo">
        <legend>Dias da semana do estágio</legend>
        <div className="etg-dias">
          {[1, 2, 3, 4, 5, 6].map((d) => (
            <label key={d} className="pilula-opcao"><input type="checkbox" checked={dias.includes(d)} onChange={() => alternarDia(d)} />{DIAS_DA_SEMANA[d]}</label>
          ))}
        </div>
      </fieldset>

      <div className="folha-linha">
        <fieldset className="campo">
          <legend>Horas por dia</legend>
          <div className="etg-dias">
            {[4, 5, 6].map((h) => <label key={h} className="pilula-opcao"><input type="radio" name={`${b}-h`} checked={horas === h} onChange={() => setHoras(h)} />{h}h</label>)}
          </div>
        </fieldset>
        <div className="campo">
          <label htmlFor={`${b}-en`}>Horário de chegada (opcional)</label>
          <input id={`${b}-en`} type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
        </div>
      </div>

      <div className="folha-linha">
        <div className="campo">
          <label htmlFor={`${b}-i`}>Data de início</label>
          <input id={`${b}-i`} type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-t`}>Carga horária total (horas)</label>
          <input id={`${b}-t`} type="text" inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} />
        </div>
      </div>
      {previsao && (
        <p className="etg-previsao" aria-live="polite">
          Com {dias.length} {dias.length === 1 ? 'dia' : 'dias'} por semana de {formatarHoras(horas)}, as {formatarHoras(rascunho.cargaTotal)} terminam em <strong>{diaNaFrase(previsao)}</strong>.
          O relatório fica para até {diaNaFrase(prazoDoRelatorio(rascunho, previsao)!)}.
        </p>
      )}

      <fieldset className="campo etg-aula">
        <legend>Aula obrigatória da disciplina de estágio</legend>
        <label className="etg-check"><input type="checkbox" checked={temAula} onChange={(e) => setTemAula(e.target.checked)} />Tenho aula obrigatória na faculdade</label>
        {temAula && (
          <>
            <div className="folha-linha">
              <div className="campo">
                <label htmlFor={`${b}-ad`}>Dia da aula</label>
                <select id={`${b}-ad`} value={aulaDia} onChange={(e) => setAulaDia(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{DIAS_DA_SEMANA[d]}</option>)}
                </select>
              </div>
              <div className="campo">
                <label htmlFor={`${b}-al`}>Sala ou local (opcional)</label>
                <input id={`${b}-al`} type="text" maxLength={60} value={aulaLocal} onChange={(e) => setAulaLocal(e.target.value)} />
              </div>
            </div>
            <div className="folha-linha">
              <div className="campo">
                <label htmlFor={`${b}-ai`}>Começa às</label>
                <input id={`${b}-ai`} type="time" value={aulaInicio} onChange={(e) => setAulaInicio(e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor={`${b}-af`}>Termina às</label>
                <input id={`${b}-af`} type="time" value={aulaFim} onChange={(e) => setAulaFim(e.target.value)} />
              </div>
            </div>
            {dias.includes(aulaDia) && <p className="aviso">Atenção: a aula cai num dia de estágio ({DIAS_DA_SEMANA[aulaDia].toLocaleLowerCase('pt-BR')}). Eu te aviso nesses dias.</p>}
          </>
        )}
        <p className="nota">{estagio ? `O ${ESTAGIOS[estagio].titulo} entra na aba Faculdade como disciplina do ${ESTAGIOS[estagio].semestre}º semestre${temAula ? ', com o horário da aula' : ''}.` : 'O estágio entra na aba Faculdade como disciplina do semestre.'}</p>
      </fieldset>

      {erro && <p className="aviso" role="alert">{erro}</p>}
      <div className="folha-acoes"><Botao type="submit" disabled={salvando}>{textoBotao}</Botao></div>
    </form>
  );
}

