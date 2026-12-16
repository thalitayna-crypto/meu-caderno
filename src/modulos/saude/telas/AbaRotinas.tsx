import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { formatarDiaLongo, hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { Folha } from '../../../visual/componentes/Folha';
import { FREQUENCIAS, ROTINAS_SUGERIDAS, type Rotina } from '../modelo';
import { situacaoDaRotina } from '../regras';
import { marcarRotina, repositorioSaude } from '../repositorios';
import { useAcoesSaude } from './contexto';
import type { DadosSaude } from './usoSaude';

const ORDEM = ['atrasado', 'proximo', 'sem-registro', 'em-dia'];
const NOME_STATUS = { atrasado: 'Atrasado', proximo: 'Próximo', 'em-dia': 'Em dia', 'sem-registro': 'Sem registro' };

/** Rotinas e preventivos: frequência, última vez, próxima e situação. */
export function AbaRotinas({ dados }: { dados: DadosSaude }) {
  const { db } = useApp();
  const { agendar, reagir } = useAcoesSaude();
  const [hoje] = useState(hojeISO);
  const [folha, setFolha] = useState<{ rotina?: Rotina } | null>(null);
  const lista = dados.rotinas.map((r) => ({ r, s: situacaoDaRotina(r, hoje) })).sort((a, b) => ORDEM.indexOf(a.s.status) - ORDEM.indexOf(b.s.status));
  const sugeridas = ROTINAS_SUGERIDAS.filter((s) => !dados.rotinas.some((r) => r.nome.toLowerCase() === s.nome.toLowerCase()));
  const progresso = (r: Rotina) => {
    if (!r.ultima) return 0;
    const total = r.frequenciaMeses * 30.4;
    const passou = (Date.parse(hoje) - Date.parse(r.ultima)) / 86400000;
    return Math.max(0, Math.min(100, (passou / total) * 100));
  };

  return (
    <>
      <p className="sau-intro">Exames e consultas que se repetem. Eu calculo a próxima data e aviso quando estiver perto ou atrasado.</p>
      {lista.length > 0 && (
        <ul className="sau-rotinas">
          {lista.map(({ r, s }) => (
            <li key={r.id} className={`sau-cartao sau-rotina sau-st-${s.status}`}>
              <div className="sau-rotina-topo">
                <button type="button" className="sau-rotina-titulo" onClick={() => setFolha({ rotina: r })} aria-label={`Editar ${r.nome}`}>{r.nome}</button>
                <span className={`sau-status sau-status-${s.status}`}>{NOME_STATUS[s.status]}</span>
              </div>
              <span className="sau-trilho" role="progressbar" aria-label={`Tempo desde a última vez: ${r.nome}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso(r))}>
                <span style={{ width: `${progresso(r)}%` }} />
              </span>
              <p className="sau-rotina-info">
                <span>{s.texto}</span>
                <span className="sau-sub">{FREQUENCIAS.find((f) => f.meses === r.frequenciaMeses)?.nome ?? `A cada ${r.frequenciaMeses} meses`}{r.ultima ? ` · última: ${formatarDiaLongo(r.ultima)}` : ''}</span>
              </p>
              <div className="sau-rotina-acoes">
                <button type="button" className="sau-mini sau-mini-forte" onClick={() => void marcarRotina(db, r.id, hoje).then(() => reagir({ texto: `Pronto: ${r.nome} marcado como feito hoje.`, humor: 'feliz' }))}>Já realizei</button>
                <button type="button" className="sau-mini" onClick={() => agendar({ categoria: r.especialidade ? 'consulta' : 'exame', titulo: r.especialidade ? undefined : r.nome, especialidade: r.especialidade, rotinaId: r.id })}>Agendar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {sugeridas.length > 0 && (
        <section aria-labelledby="sau-sug">
          <h2 id="sau-sug" className="titulo titulo-secao">{dados.rotinas.length ? 'Mais sugestões' : 'Comece por estas'}</h2>
          <div className="sau-sugestoes">
            {sugeridas.map((s) => (
              <button key={s.nome} type="button" className="sau-sugestao" onClick={() => void repositorioSaude(db).criar({ tipo: 'rotina', ...s })}>
                <span aria-hidden="true">+</span> {s.nome} <span className="sau-sub">{FREQUENCIAS.find((f) => f.meses === s.frequenciaMeses)?.nome.toLowerCase()}</span>
              </button>
            ))}
          </div>
          <p className="nota">As frequências são só um ponto de partida: combine com seu médico o que vale para você.</p>
        </section>
      )}
      <BotaoFlutuante texto="Nova rotina" onClick={() => setFolha({})} />
      {folha && <FolhaRotina rotina={folha.rotina} onFechar={() => setFolha(null)} />}
    </>
  );
}

function FolhaRotina({ rotina, onFechar }: { rotina?: Rotina; onFechar: () => void }) {
  const { db } = useApp();
  const b = useId();
  const [nome, setNome] = useState(rotina?.nome ?? '');
  const [freq, setFreq] = useState(rotina?.frequenciaMeses ?? 12);
  const [ultima, setUltima] = useState(rotina?.ultima ?? '');
  const [especialidade, setEspecialidade] = useState(rotina?.especialidade ?? '');
  const [erro, setErro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro(true); return; }
    const d = { tipo: 'rotina' as const, nome: nome.trim(), frequenciaMeses: freq, ultima: ultima || undefined, especialidade: especialidade.trim() || undefined };
    const repo = repositorioSaude(db);
    if (rotina) await repo.atualizar(rotina.id, d); else await repo.criar(d);
    onFechar();
  };
  return (
    <Folha titulo={rotina ? 'Editar rotina' : 'Nova rotina'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${b}-n`}>Nome</label>
          <input id={`${b}-n`} type="text" maxLength={100} autoComplete="off" placeholder="Ex.: Ultrassom de mama" value={nome} aria-invalid={erro || undefined} onChange={(e) => setNome(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Frequência</legend>
          <div className="sau-opcoes">
            {FREQUENCIAS.map((f) => (
              <label key={f.meses} className="pilula-opcao"><input type="radio" name={`${b}-f`} checked={freq === f.meses} onChange={() => setFreq(f.meses)} />{f.nome}</label>
            ))}
          </div>
        </fieldset>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-u`}>Última vez (opcional)</label>
            <input id={`${b}-u`} type="date" value={ultima} onChange={(e) => setUltima(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-e`}>Especialidade, se for consulta (opcional)</label>
            <input id={`${b}-e`} type="text" maxLength={80} autoComplete="off" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)} />
          </div>
        </div>
        {erro && <p className="aviso" role="alert">Dê um nome à rotina.</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir a rotina “{rotina!.nome}”?</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioSaude(db).excluir(rotina!.id).then(onFechar)}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {rotina && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
