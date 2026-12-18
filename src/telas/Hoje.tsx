import { useEffect, useMemo, useState } from 'react';
import { contarPorDia, diaDoItem, itensNoIntervalo, type ItemDeAgenda } from '../nucleo/agenda';
import { type DiaISO, diasEntre, formatarDiaCurto, hojeISO, horaLocal, saudacaoPara, semanaDe, somarDias } from '../nucleo/datas';
import { formatarReais } from '../nucleo/dinheiro';
import { useApp, useConsulta, usePreferencias } from '../estado';
import { CartaoDisponivel } from '../modulos/financas/telas/CartaoDisponivel';
import { previsaoFimDoMes } from '../modulos/financas/nucleo/calculos';
import { useDadosFinancas } from '../modulos/financas/telas/usoFinancas';
import { areaPorId } from '../visual/areas';
import { CartaoSaudacao } from '../visual/componentes/CartaoSaudacao';
import { Droide } from '../visual/componentes/Droide';
import { MolduraAgenda } from '../visual/componentes/MolduraAgenda';
import { SemanaRastro } from '../visual/componentes/SemanaRastro';

function resumoDoDia(n: number, sobra?: number): string {
  const agenda = n === 0 ? 'Nenhum compromisso hoje.' : n === 1 ? '1 compromisso hoje.' : `${n} compromissos hoje.`;
  if (sobra === undefined) return agenda;
  return `${agenda} ${sobra >= 0 ? `Sobram ${formatarReais(sobra)}` : `Faltam ${formatarReais(-sobra)}`} até o fim do mês.`;
}

const DIAS_A_FRENTE = 14;

/** O droide narra o próximo item da agenda nas duas semanas seguintes, com a contagem em dias. */
function NarradorDoDia({ hoje, proximo }: { hoje: DiaISO; proximo?: ItemDeAgenda }) {
  if (!proximo) {
    return (
      <aside className="narrador-hoje" aria-label="Recado do droide">
        <Droide tamanho={76} humor="feliz" />
        <div>
          <p className="narrador-hoje-bip">Bip-bup!</p>
          <p>Nada marcado nas próximas duas semanas. Bom momento para adiantar algo.</p>
        </div>
      </aside>
    );
  }
  const faltam = diasEntre(hoje, diaDoItem(proximo));
  const area = areaPorId(proximo.modulo);
  return (
    <aside className="narrador-hoje" aria-label="Recado do droide">
      <Droide tamanho={76} humor={faltam <= 2 ? 'surpreso' : 'tranquilo'} />
      <div>
        <p className="narrador-hoje-bip">{faltam <= 2 ? 'Bip… bup?' : 'Bip-bup!'}</p>
        <p>Vem aí: <b>{proximo.titulo}</b>, {formatarDiaCurto(diaDoItem(proximo))} · {area.nome}.</p>
        <p className="narrador-hoje-conta"><strong>{faltam}</strong> {faltam === 1 ? 'dia' : 'dias'}</p>
      </div>
    </aside>
  );
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

function Compromisso({ item }: { item: ItemDeAgenda }) {
  const area = areaPorId(item.modulo);
  const quando = item.diaInteiro || item.inicio.length === 10 ? 'dia todo' : formatoHora.format(new Date(item.inicio));
  return (
    <li className="compromisso">
      <time dateTime={item.inicio}>{quando}</time>
      <span>{item.titulo}</span>
      <span className="etiqueta" style={{ background: area.tom }}>{area.nome}</span>
    </li>
  );
}

/** Atualiza o "agora" a cada minuto, para a saudação e o dia virarem sozinhos. */
function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return agora;
}

export function Hoje() {
  const { db } = useApp();
  const agora = useAgora();
  const hoje = hojeISO(agora);
  const prefs = usePreferencias();
  const semana = semanaDe(hoje, prefs?.primeiroDia ?? 'segunda');
  const itens = useConsulta(() => itensNoIntervalo(semana[0], semana[6], db), [semana[0], semana[6], db]);
  const amanha = somarDias(hoje, 1);
  const adiante = useConsulta(() => itensNoIntervalo(amanha, somarDias(hoje, DIAS_A_FRENTE), db), [amanha, db]);
  const financas = useDadosFinancas();
  const comFinancas = !!prefs && !prefs.areasOcultas.includes('financas');
  const sobra = useMemo(
    () => (comFinancas && financas && financas.contas.length > 0 ? previsaoFimDoMes(financas, hoje).disponivel : undefined),
    [comFinancas, financas, hoje],
  );

  if (!prefs || !itens) return null;
  const deHoje = itens.filter((i) => diaDoItem(i) === hoje);

  return (
    <div className="pagina pagina-hoje">
      <div className="hoje-topo">
        <CartaoSaudacao saudacao={saudacaoPara(horaLocal(agora))} nome={prefs.nome} dia={hoje} resumo={resumoDoDia(deHoje.length, sobra)} />
        {adiante && <NarradorDoDia hoje={hoje} proximo={adiante[0]} />}
      </div>
      <SemanaRastro dias={semana} hoje={hoje} marcas={contarPorDia(itens)} />
      <div className="hoje-corpo">
        {comFinancas && <CartaoDisponivel hoje={hoje} />}
        <MolduraAgenda titulo="Agenda de hoje">
          {deHoje.length ? (
            <ul>{deHoje.map((i) => <Compromisso key={i.chave} item={i} />)}</ul>
          ) : (
            <p className="agenda-livre">Um dia livre também faz parte da agenda.</p>
          )}
        </MolduraAgenda>
      </div>
    </div>
  );
}
