import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { diaDaSemanaCurto, formatarDiaCurto, formatarDiaLongo, hojeISO, numeroDoDia } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { type ItemTrabalho, NOME_DA_MARCA, type PerfilTrabalho, type RegistroDoDia } from '../modelo';
import { avisos, demandasAbertas, ehDiaDeTrabalho, lembretesPendentes } from '../regras';
import { alternarDemanda, alternarLembrete } from './acoes';
import { FolhaFimDoExpediente } from './FolhaFimDoExpediente';
import { FolhaItem, type TipoEditavel } from './FolhaItem';
import { ItemDemanda, ItemLembrete, Vazio } from './pecas';
import { type DadosTrabalho, doTipo } from './usoTrabalho';

/** Hora de São Paulo agora, "HH:MM". */
function horaAgora(agora = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(agora);
}

const emMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));

/** "40 min", "2 h", "1 h 15 min" */
function duracao(minutos: number): string {
  if (minutos < 60) return `${Math.max(1, minutos)} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${h} h${m ? ` ${m} min` : ''}`;
}

/** Onde o turno está agora: antes, durante (com quanto já foi) ou depois. */
function momentoDoTurno(entrada: string, saida: string, agora: string) {
  const [e, s, a] = [emMinutos(entrada), emMinutos(saida), emMinutos(agora)];
  if (a < e) return { fase: 'antes' as const, texto: `Começa daqui a ${duracao(e - a)}`, fracao: 0 };
  if (a >= s) return { fase: 'depois' as const, texto: 'Expediente encerrado. Bom descanso!', fracao: 1 };
  return { fase: 'durante' as const, texto: `Faltam ${duracao(s - a)} para sair`, fracao: (a - e) / Math.max(1, s - e) };
}

const TOM_DA_MARCA = { positivo: 'verde', atencao: 'amarelo', comunicar: 'lilas' } as const;

/** Início: o turno de hoje, avisos, lembretes para os pais (apoio), demandas, a criança, eventos da escola e o registro do dia. */
export function AbaInicio({ dados, perfil }: { dados: DadosTrabalho; perfil: PerfilTrabalho }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  const [agora, setAgora] = useState(() => horaAgora());
  // O relógio anda: a barra do turno e a contagem se atualizam a cada meio minuto.
  useEffect(() => {
    const id = window.setInterval(() => setAgora(horaAgora()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const [fim, setFim] = useState(false);
  const [folha, setFolha] = useState<{ tipo: TipoEditavel; item?: ItemTrabalho } | null>(null);
  const apoio = perfil.cargo === 'apoio';
  const trabalha = ehDiaDeTrabalho(perfil, hoje);
  const lista = avisos(dados.itens, hoje);
  const lembretes = lembretesPendentes(dados.itens).slice(0, 5);
  const todasDemandas = demandasAbertas(dados.itens);
  const demandas = todasDemandas.slice(0, 5);
  const atrasadas = todasDemandas.filter((d) => d.dia && d.dia < hoje).length;
  const eventos = doTipo(dados.itens, 'evento').filter((e) => e.dia >= hoje).sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? '').localeCompare(b.hora ?? '')).slice(0, 4);
  const registro = dados.itens.find((i): i is RegistroDoDia => i.tipo === 'registro' && i.dia === hoje);
  const turno = trabalha && perfil.entrada && perfil.saida ? momentoDoTurno(perfil.entrada, perfil.saida, agora) : null;
  const c = dados.crianca;

  return (
    <div className="trab-corpo trab-inicio">
      <section className="trab-turno" aria-label="Hoje" data-fase={turno?.fase ?? (trabalha ? 'dia' : 'folga')}>
        <div className="trab-turno-dia" aria-hidden="true">
          <small>{diaDaSemanaCurto(hoje)}</small>
          <b>{numeroDoDia(hoje)}</b>
        </div>
        <div className="trab-turno-texto">
          <h2 className="titulo trab-turno-titulo">{formatarDiaLongo(hoje)}</h2>
          <p className="trab-turno-linha">
            {trabalha ? `Dia de trabalho${perfil.entrada && perfil.saida ? `, das ${perfil.entrada} às ${perfil.saida}` : ''}.` : 'Hoje é folga.'}
          </p>
          {turno && (
            <div className="trab-turno-progresso">
              <div className="trab-turno-barra" role="progressbar" aria-label="Turno de hoje" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(turno.fracao * 100)}>
                <span style={{ width: `${turno.fracao * 100}%` }} />
              </div>
              <span className="trab-turno-conta">{turno.texto}</span>
            </div>
          )}
        </div>
        <button type="button" className="botao trab-turno-botao" onClick={() => setFim(true)}>Final do expediente</button>
      </section>

      <div className="trab-principal">
        {lista.length > 0 && (
          <section className="trab-avisos-cartao" aria-label="Avisos">
            <ul className="trab-avisos">
              {lista.map((a) => (
                <li key={a.texto} className={`trab-aviso trab-aviso-${a.tom}`}>
                  <Link to={`/trabalho/${a.rota}`}>{a.texto}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {apoio && (
          <section className="trab-cartao trab-destaque-pais" aria-label="Lembretes para os pais">
            <div className="trab-cartao-cabeca">
              <h2 className="titulo titulo-secao">Lembretes para os pais</h2>
              <Link to="/trabalho/pais" className="trab-link">Ver todos</Link>
            </div>
            {lembretes.length ? (
              <ul className="trab-lista">
                {lembretes.map((l) => <ItemLembrete key={l.id} l={l} hoje={hoje} onAbrir={() => setFolha({ tipo: 'lembrete', item: l })} onAlternar={() => void alternarLembrete(db, l)} />)}
              </ul>
            ) : <Vazio texto="Nenhum lembrete pendente para os pais." acao="Novo lembrete" onAcao={() => setFolha({ tipo: 'lembrete' })} />}
          </section>
        )}

        <section className="trab-cartao trab-demandas" aria-label="Próximas demandas">
          <div className="trab-cartao-cabeca">
            <div>
              <h2 className="titulo titulo-secao">Demandas</h2>
              {todasDemandas.length > 0 && (
                <p className="trab-contagem">
                  {todasDemandas.length} {todasDemandas.length === 1 ? 'aberta' : 'abertas'}
                  {atrasadas > 0 && <span className="trab-contagem-atraso"> · {atrasadas} {atrasadas === 1 ? 'atrasada' : 'atrasadas'}</span>}
                </p>
              )}
            </div>
            <Link to="/trabalho/demandas" className="trab-link">Ver todas</Link>
          </div>
          {demandas.length ? (
            <ul className="trab-lista">
              {demandas.map((d) => <ItemDemanda key={d.id} d={d} hoje={hoje} onAbrir={() => setFolha({ tipo: 'tarefa', item: d })} onAlternar={() => void alternarDemanda(db, d)} />)}
            </ul>
          ) : <Vazio texto="Nenhuma demanda pendente." acao="Nova demanda" onAcao={() => setFolha({ tipo: 'tarefa' })} />}
        </section>
      </div>

      <div className="trab-lado">
        {apoio && c && (
          <section className="trab-cartao trab-crianca-cartao" aria-label="Criança acompanhada">
            <div className="trab-crianca-topo">
              <span className="trab-crianca-inicial" aria-hidden="true">{c.nome.trim().charAt(0).toUpperCase()}</span>
              <div>
                <h2 className="titulo titulo-secao">{c.nome}</h2>
                {c.turma && <p className="trab-crianca-turma">{c.turma}</p>}
              </div>
            </div>
            {(c.preferencias || c.gatilhos) && (
              <dl className="trab-ficha trab-ficha-curta">
                {c.preferencias && <><dt>Gosta de</dt><dd>{c.preferencias}</dd></>}
                {c.gatilhos && <><dt>Cuidado com</dt><dd>{c.gatilhos}</dd></>}
              </dl>
            )}
            <Link to="/trabalho/crianca" className="trab-link">Ver perfil e estratégias</Link>
          </section>
        )}

        <section className="trab-cartao" aria-label="Eventos da escola">
          <div className="trab-cartao-cabeca">
            <h2 className="titulo titulo-secao">Eventos da escola</h2>
            <Link to="/trabalho/calendario" className="trab-link">Calendário</Link>
          </div>
          {eventos.length ? (
            <ul className="trab-eventos">
              {eventos.map((e) => (
                <li key={e.id}>
                  <button type="button" className="trab-evento" onClick={() => setFolha({ tipo: 'evento', item: e })}>
                    <span className="trab-evento-dia" aria-hidden="true">
                      <small>{diaDaSemanaCurto(e.dia)}</small>
                      <b>{numeroDoDia(e.dia)}</b>
                    </span>
                    <span className="trab-evento-texto">
                      <span className="trab-item-quando visualmente-oculto">{formatarDiaCurto(e.dia)}</span>
                      <span className="trab-item-titulo">{e.titulo}</span>
                      <span className="trab-evento-hora">
                        {e.dia === hoje ? 'Hoje' : formatarDiaCurto(e.dia)}{e.hora ? ` · ${e.hora}${e.horaFim ? `–${e.horaFim}` : ''}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <Vazio texto="Nenhum evento marcado. Passe o calendário do mês da escola para cá." acao="Adicionar evento" onAcao={() => setFolha({ tipo: 'evento' })} />}
        </section>

        {trabalha && (
          <section className="trab-cartao trab-registro-hoje" aria-label="Registro de hoje">
            <div className="trab-cartao-cabeca">
              <h2 className="titulo titulo-secao">Registro de hoje</h2>
              <Link to="/trabalho/diario" className="trab-link">Diário</Link>
            </div>
            {registro ? (
              <>
                <p className="trab-registro-trecho">{registro.texto}</p>
                {registro.marcas.length > 0 && (
                  <span className="trab-etiquetas">
                    {registro.marcas.map((m) => <span key={m} className={`trab-etiqueta trab-etiqueta-${TOM_DA_MARCA[m]}`}>{NOME_DA_MARCA[m]}</span>)}
                  </span>
                )}
              </>
            ) : (
              <Vazio texto="Ainda sem registro do turno. Dá para escrever na saída." acao="Escrever agora" onAcao={() => setFim(true)} />
            )}
          </section>
        )}
      </div>

      <BotaoFlutuante texto="Nova demanda" onClick={() => setFolha({ tipo: 'tarefa' })} />
      {folha && <FolhaItem tipo={folha.tipo} item={folha.item} repetir={folha.tipo === 'evento'} onFechar={() => setFolha(null)} />}
      {fim && <FolhaFimDoExpediente dados={dados} onFechar={() => setFim(false)} />}
    </div>
  );
}
