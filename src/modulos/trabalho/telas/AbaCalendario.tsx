import { useState } from 'react';
import { usePreferencias } from '../../../estado';
import { type DiaISO, diaDaSemanaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, somarMeses } from '../../../nucleo/datas';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { gradeDoMes } from '../../calendario/regras';
import { COR_DO_TIPO, type ItemTrabalho } from '../modelo';
import { type ItemDoCalendario, marcasDoMes } from '../regras';
import { FolhaItem, type TipoEditavel } from './FolhaItem';
import { Etiqueta } from './pecas';
import type { DadosTrabalho } from './usoTrabalho';

const NOME = { evento: 'Evento da escola', tarefa: 'Demanda', lembrete: 'Lembrete para os pais' } as const;
const TOM = { evento: 'azul', tarefa: 'amarelo', lembrete: 'lilas' } as const;
const tituloDe = (i: ItemDoCalendario) => (i.tipo === 'lembrete' ? i.texto : i.titulo);

function rotuloDoDia(dia: DiaISO, n: number): string {
  const [ano] = dia.split('-');
  const mes = formatarMes(mesDe(dia)).split(' de ')[0];
  return `${numeroDoDia(dia)} de ${mes} de ${ano}, ${n === 0 ? 'nada do trabalho' : n === 1 ? '1 item' : `${n} itens`}`;
}

/** O mês só com o que é do trabalho: eventos da escola, demandas com prazo e lembretes para os pais. */
export function AbaCalendario({ dados }: { dados: DadosTrabalho }) {
  const prefs = usePreferencias();
  const [hoje] = useState(hojeISO);
  const [mes, setMes] = useState(() => mesDe(hoje));
  const [dia, setDia] = useState<DiaISO>(hoje);
  const [folha, setFolha] = useState<{ tipo: TipoEditavel; item?: ItemTrabalho; vez: number } | null>(null);
  const grade = gradeDoMes(mes, prefs?.primeiroDia ?? 'segunda');
  const marcas = marcasDoMes(dados.itens, grade[0], grade[grade.length - 1]);
  const doDia = marcas.get(dia) ?? [];
  const irPara = (novo: string) => { setMes(novo); setDia(novo === mesDe(hoje) ? hoje : `${novo}-01`); };
  const escolher = (d: DiaISO) => { setDia(d); if (mesDe(d) !== mes) setMes(mesDe(d)); };
  const nova = (tipo: TipoEditavel) => setFolha({ tipo, vez: Date.now() });

  return (
    <div className="trab-corpo">
      <div className="calendario-corpo trab-calendario">
        <section className="calendario-mes" aria-label="Mês do trabalho">
          <div className="calendario-nav">
            <button type="button" className="calendario-seta" aria-label="Mês anterior" onClick={() => irPara(somarMeses(mes, -1))}>‹</button>
            <h2 className="titulo titulo-secao calendario-mes-nome">{formatarMes(mes)}</h2>
            <button type="button" className="calendario-seta" aria-label="Próximo mês" onClick={() => irPara(somarMeses(mes, 1))}>›</button>
          </div>
          <div className="calendario-grade">
            {grade.slice(0, 7).map((d) => <span key={`s${d}`} className="calendario-semana" aria-hidden="true">{diaDaSemanaCurto(d)}</span>)}
            {grade.map((d) => {
              const lista = marcas.get(d) ?? [];
              const tipos = [...new Set(lista.map((i) => i.tipo))];
              return (
                <button
                  key={d} type="button" className={`calendario-dia${mesDe(d) !== mes ? ' calendario-dia-fora' : ''}`}
                  aria-pressed={d === dia} aria-current={d === hoje ? 'date' : undefined} aria-label={rotuloDoDia(d, lista.length)}
                  onClick={() => escolher(d)}
                >
                  <span className="calendario-numero">{numeroDoDia(d)}</span>
                  <span className="calendario-marcas" aria-hidden="true">
                    {tipos.map((t) => <span key={t} className="calendario-marca" style={{ background: COR_DO_TIPO[t] }} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="trab-legenda" aria-label="Legenda">
            {(['evento', 'tarefa', 'lembrete'] as const).map((t) => <li key={t}><span style={{ background: COR_DO_TIPO[t] }} aria-hidden="true" />{NOME[t]}</li>)}
          </ul>
        </section>

        <section className="calendario-dia-painel" aria-label={`Trabalho em ${formatarDiaLongo(dia)}`}>
          <h2 className="titulo titulo-secao">{formatarDiaLongo(dia)}</h2>
          {doDia.length ? (
            <ul className="trab-lista">
              {doDia.map((i) => (
                <li key={i.id} className={`trab-item${(i.tipo === 'tarefa' && i.status === 'feito') || (i.tipo === 'lembrete' && i.comunicado) ? ' trab-item-feito' : ''}`}>
                  <span className="trab-faixa" style={{ background: COR_DO_TIPO[i.tipo] }} aria-hidden="true" />
                  <button type="button" className="trab-item-corpo" onClick={() => setFolha({ tipo: i.tipo, item: i, vez: Date.now() })}>
                    {i.tipo === 'evento' && i.hora && <span className="trab-item-quando">{i.hora}{i.horaFim ? `–${i.horaFim}` : ''}</span>}
                    <span className="trab-item-titulo">{tituloDe(i)}</span>
                    <span className="trab-etiquetas"><Etiqueta tom={TOM[i.tipo]}>{NOME[i.tipo]}</Etiqueta></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="nota">Nada do trabalho neste dia.</p>}
          <div className="trab-dia-acoes">
            <button type="button" className="trab-link" onClick={() => nova('evento')}>+ Evento da escola</button>
            <button type="button" className="trab-link" onClick={() => nova('tarefa')}>+ Demanda</button>
            {dados.perfil?.cargo === 'apoio' && <button type="button" className="trab-link" onClick={() => nova('lembrete')}>+ Lembrete para os pais</button>}
          </div>
        </section>
      </div>

      <BotaoFlutuante texto="Novo evento da escola" onClick={() => nova('evento')} />
      {folha && (
        <FolhaItem key={folha.vez} tipo={folha.tipo} item={folha.item} predefinido={{ dia }} repetir={folha.tipo === 'evento'} onFechar={() => setFolha(null)} />
      )}
    </div>
  );
}
