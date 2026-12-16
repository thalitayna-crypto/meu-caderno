import { useState } from 'react';
import { Link } from 'react-router';
import { usePreferencias } from '../../../estado';
import { type DiaISO, diaDaSemanaCurto, formatarDiaLongo, formatarMes, hojeISO, mesDe, numeroDoDia, somarMeses } from '../../../nucleo/datas';
import { gradeDoMes } from '../../calendario/regras';
import { COR_DO_GRUPO, type GrupoPrazo, NOME_DO_GRUPO } from '../modelo';
import { marcasDoMes } from '../regras';
import { Etiqueta } from './pecas';
import type { DadosAcademica } from './usoAcademica';

const GRUPOS: GrupoPrazo[] = ['submissao', 'pagamento', 'evento', 'outro'];

/** O mês só com o que é acadêmico: submissões, pagamentos e eventos. */
export function AbaCalendario({ dados }: { dados: DadosAcademica }) {
  const prefs = usePreferencias();
  const [hoje] = useState(hojeISO);
  const [mes, setMes] = useState(() => mesDe(hoje));
  const [dia, setDia] = useState<DiaISO>(hoje);
  const grade = gradeDoMes(mes, prefs?.primeiroDia ?? 'segunda');
  const marcas = marcasDoMes(dados.producoes, grade[0], grade[grade.length - 1]);
  const doDia = marcas.get(dia) ?? [];
  const irPara = (novo: string) => { setMes(novo); setDia(novo === mesDe(hoje) ? hoje : `${novo}-01`); };
  const nomeDoMes = (d: DiaISO) => formatarMes(mesDe(d)).split(' de ')[0];

  return (
    <div className="aca-corpo">
      <div className="calendario-corpo aca-calendario">
        <section className="calendario-mes" aria-label="Mês acadêmico">
          <div className="calendario-nav">
            <button type="button" className="calendario-seta" aria-label="Mês anterior" onClick={() => irPara(somarMeses(mes, -1))}>‹</button>
            <h2 className="titulo titulo-secao calendario-mes-nome">{formatarMes(mes)}</h2>
            <button type="button" className="calendario-seta" aria-label="Próximo mês" onClick={() => irPara(somarMeses(mes, 1))}>›</button>
          </div>
          <div className="calendario-grade">
            {grade.slice(0, 7).map((d) => <span key={`s${d}`} className="calendario-semana" aria-hidden="true">{diaDaSemanaCurto(d)}</span>)}
            {grade.map((d) => {
              const lista = (marcas.get(d) ?? []).filter((m) => !m.feito);
              const grupos = [...new Set(lista.map((m) => m.grupo))];
              const n = lista.length;
              return (
                <button key={d} type="button" className={`calendario-dia${mesDe(d) !== mes ? ' calendario-dia-fora' : ''}`}
                  aria-pressed={d === dia} aria-current={d === hoje ? 'date' : undefined}
                  aria-label={`${numeroDoDia(d)} de ${nomeDoMes(d)}, ${n === 0 ? 'nada acadêmico' : n === 1 ? '1 item' : `${n} itens`}`}
                  onClick={() => { setDia(d); if (mesDe(d) !== mes) setMes(mesDe(d)); }}>
                  <span className="calendario-numero">{numeroDoDia(d)}</span>
                  <span className="calendario-marcas" aria-hidden="true">{grupos.map((g) => <span key={g} className="calendario-marca" style={{ background: COR_DO_GRUPO[g] }} />)}</span>
                </button>
              );
            })}
          </div>
          <ul className="aca-legenda" aria-label="Legenda">
            {GRUPOS.map((g) => <li key={g}><span style={{ background: COR_DO_GRUPO[g] }} aria-hidden="true" />{NOME_DO_GRUPO[g]}</li>)}
          </ul>
        </section>
        <section className="calendario-dia-painel" aria-label={`Acadêmico em ${formatarDiaLongo(dia)}`}>
          <h2 className="titulo titulo-secao">{formatarDiaLongo(dia)}</h2>
          {doDia.length ? (
            <ul className="aca-lista">
              {doDia.map((m, i) => (
                <li key={i} className={`aca-item${m.feito ? ' aca-item-feito' : ''}`}>
                  <span className="aca-faixa-cor" style={{ background: COR_DO_GRUPO[m.grupo] }} aria-hidden="true" />
                  <Link to={`/academica/producao/${m.producao.id}`} className="aca-item-corpo aca-item-botao">
                    <span className="aca-item-titulo">{m.titulo}</span>
                    <span className="aca-item-linha"><span className="aca-item-sub">{m.producao.titulo}</span></span>
                    <span className="aca-item-linha"><Etiqueta>{NOME_DO_GRUPO[m.grupo]}</Etiqueta>{m.feito && <Etiqueta tom="verde">Cumprido</Etiqueta>}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="nota">Nada acadêmico neste dia.</p>}
          <p className="nota aca-dica">Os prazos são cadastrados dentro de cada produção e aparecem também no Calendário geral.</p>
        </section>
      </div>
    </div>
  );
}
