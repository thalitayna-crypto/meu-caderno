import { useEffect, useState } from 'react';
import { contarPorDia, diaDoItem, itensNoIntervalo, type ItemDeAgenda } from '../nucleo/agenda';
import { hojeISO, horaLocal, saudacaoPara, semanaDe } from '../nucleo/datas';
import { useApp, useConsulta, usePreferencias } from '../estado';
import { CartaoDisponivel } from '../modulos/financas/telas/CartaoDisponivel';
import { areaPorId } from '../visual/areas';
import { CartaoSaudacao } from '../visual/componentes/CartaoSaudacao';
import { EstadoVazio } from '../visual/componentes/EstadoVazio';
import { MolduraAgenda } from '../visual/componentes/MolduraAgenda';
import { SemanaRastro } from '../visual/componentes/SemanaRastro';

function resumoDoDia(n: number): string {
  if (n === 0) return 'Nenhum compromisso hoje.';
  if (n === 1) return '1 compromisso hoje.';
  return `${n} compromissos hoje.`;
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

  if (!prefs || !itens) return null;
  const deHoje = itens.filter((i) => diaDoItem(i) === hoje);

  return (
    <div className="pagina pagina-hoje">
      <CartaoSaudacao saudacao={saudacaoPara(horaLocal(agora))} nome={prefs.nome} dia={hoje} resumo={resumoDoDia(deHoje.length)} />
      <SemanaRastro dias={semana} hoje={hoje} marcas={contarPorDia(itens)} />
      <div className="hoje-corpo">
        {!prefs.areasOcultas.includes('financas') && <CartaoDisponivel hoje={hoje} />}
        <MolduraAgenda titulo="Agenda de hoje">
          {deHoje.length ? (
            <ul>{deHoje.map((i) => <Compromisso key={i.chave} item={i} />)}</ul>
          ) : (
            <EstadoVazio titulo="Nada marcado para hoje" texto="Um dia livre também faz parte da agenda." />
          )}
        </MolduraAgenda>
      </div>
    </div>
  );
}
