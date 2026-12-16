import { useState } from 'react';
import { Link } from 'react-router';
import { hojeISO, somarDias } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { DIAS_DA_SEMANA, corDaDisciplina, proximaAula } from '../regras';
import { FolhaDisciplina } from './FolhaDisciplina';
import { PontoCor, Vazio } from './pecas';
import { type DadosFaculdade, horaAgora, separar } from './usoFaculdade';

const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** Grade da semana: uma coluna por dia (segunda a sábado; domingo só se tiver aula), com a próxima aula em destaque. */
export function AbaHorario({ dados }: { dados: DadosFaculdade }) {
  const [hoje] = useState(hojeISO);
  const [agora] = useState(() => horaAgora());
  const [nova, setNova] = useState(false);
  const { ativas } = separar(dados);
  const comHorario = ativas.filter((d) => d.horarios.length);
  const semHorario = ativas.filter((d) => !d.horarios.length);
  const proxima = proximaAula(ativas, hoje, agora, dados.semestre);
  const temDomingo = comHorario.some((d) => d.horarios.some((h) => h.diaSemana === 0));
  const dias = temDomingo ? [1, 2, 3, 4, 5, 6, 0] : [1, 2, 3, 4, 5, 6];
  const semanaHoje = diaDaSemana(hoje);
  // A próxima aula só ganha destaque se cair nesta semana (até 6 dias à frente).
  const semanaDaProxima = proxima && proxima.dia <= somarDias(hoje, 6) ? diaDaSemana(proxima.dia) : null;

  return (
    <div className="faculdade-corpo">
      {comHorario.length === 0 ? (
        <div className="faculdade-cartao">
          <Vazio texto="Nenhuma aula com horário ainda. Cadastre os horários de uma disciplina para montar a grade." acao="Nova disciplina" onAcao={() => setNova(true)} />
        </div>
      ) : (
        <section aria-label="Grade da semana" className="fac-grade">
          {dias.map((dia) => {
            const aulas = comHorario
              .flatMap((d) => d.horarios.filter((h) => h.diaSemana === dia).map((h) => ({ d, h })))
              .sort((a, b) => a.h.inicio.localeCompare(b.h.inicio));
            return (
              <div key={dia} className={`fac-grade-dia${dia === semanaHoje ? ' fac-grade-hoje' : ''}${aulas.length ? '' : ' fac-grade-vazio'}`}>
                <h2 className="fac-grade-titulo">{DIAS_DA_SEMANA[dia]}{dia === semanaHoje && <> <span className="fac-selo">Hoje</span></>}</h2>
                {aulas.length ? (
                  <ul>
                    {aulas.map(({ d, h }) => {
                      const eProxima = semanaDaProxima === dia && proxima!.disciplina.id === d.id && proxima!.horario.inicio === h.inicio;
                      return (
                        <li key={d.id + h.inicio} className={`fac-bloco${eProxima ? ' fac-bloco-proximo' : ''}`} style={{ borderLeftColor: corDaDisciplina(d) }}>
                          {eProxima && <span className="fac-selo">Próxima aula</span>}
                          <span className="fac-bloco-hora">{h.inicio}–{h.fim}</span>
                          <Link to={`/faculdade/${d.id}`} className="fac-bloco-nome">{d.nome}</Link>
                          {(h.sala || d.link) && (
                            <span className="faculdade-sub">
                              {h.sala}{h.sala && d.link ? ' · ' : ''}
                              {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer">Entrar</a>}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="nota">Sem aulas.</p>}
              </div>
            );
          })}
        </section>
      )}

      {semHorario.length > 0 && (
        <section className="faculdade-cartao" aria-label="Sem horário fixo">
          <h2 className="titulo titulo-secao">Sem horário fixo</h2>
          <ul className="fac-sem-horario">
            {semHorario.map((d) => (
              <li key={d.id}>
                <PontoCor disciplina={d} />
                <Link to={`/faculdade/${d.id}`}>{d.nome}</Link>
                {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer" className="fac-link">Abrir plataforma</a>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <BotaoFlutuante texto="Nova disciplina" onClick={() => setNova(true)} />
      {nova && <FolhaDisciplina disciplinas={dados.disciplinas} onFechar={() => setNova(false)} />}
    </div>
  );
}
