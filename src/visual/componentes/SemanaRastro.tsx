import { type DiaISO, diaDaSemanaCurto, formatarDiaLongo, numeroDoDia } from '../../nucleo/datas';
import { type AreaId, areaPorId } from '../areas';
import { Droide } from './Droide';

interface Props {
  dias: DiaISO[];
  hoje: DiaISO;
  marcas: Record<DiaISO, AreaId[]>;
  /** Dia aberto na agenda; com `onEscolher`, cada dia vira um botão. */
  selecionado?: DiaISO;
  onEscolher?: (dia: DiaISO) => void;
}

const MAX_MARCAS = 4;

function total(m?: AreaId[]): string {
  const n = m?.length ?? 0;
  return n === 0 ? '' : n === 1 ? ', 1 item' : `, ${n} itens`;
}

/** Onda de x0 até x1 (múltiplos de 50) no espaço 0..700 do desenho. */
function onda(x0: number, x1: number, sobe: boolean): string {
  let d = `M${x0} 11`;
  for (let x = x0; x < x1; x += 50) d += x === x0 ? ` q25 ${sobe ? -8 : 8} 50 0` : ' t50 0';
  return d;
}

/** A semana como rastro do droide: linha contínua até hoje, pontilhada depois. */
export function SemanaRastro({ dias, hoje, marcas, selecionado, onEscolher }: Props) {
  const indiceHoje = dias.indexOf(hoje);
  const xHoje = indiceHoje >= 0 ? indiceHoje * 100 + 50 : dias[0] > hoje ? 0 : 700;
  return (
    <div className="semana">
      <ol className="semana-dias">
        {dias.map((dia) => {
          const estado = dia === hoje ? 'hoje' : dia < hoje ? 'passado' : 'futuro';
          const doDia = (marcas[dia] ?? []).slice(0, MAX_MARCAS);
          const conteudo = (
            <>
              <small>{diaDaSemanaCurto(dia)}</small>
              <b>{numeroDoDia(dia)}</b>
              <span className="semana-marcas" aria-label={doDia.length ? `${(marcas[dia] ?? []).length} itens` : undefined}>
                {doDia.map((area, i) => (
                  <i key={i} className="semana-marca" style={{ background: areaPorId(area).cor }} />
                ))}
              </span>
            </>
          );
          return (
            <li key={dia} className="semana-dia" data-dia={dia} data-estado={estado} data-aberto={dia === selecionado || undefined}
              aria-current={estado === 'hoje' ? 'date' : undefined}>
              {onEscolher
                ? <button type="button" className="semana-dia-botao" aria-pressed={dia === selecionado} onClick={() => onEscolher(dia)}
                  aria-label={`${formatarDiaLongo(dia)}${total(marcas[dia])}`}>{conteudo}</button>
                : conteudo}
            </li>
          );
        })}
      </ol>
      <svg className="rastro" viewBox="0 0 700 22" preserveAspectRatio="none" aria-hidden="true">
        {xHoje > 0 && <path d={onda(0, xHoje, true)} fill="none" stroke="var(--cereja)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        {xHoje < 700 && <path d={onda(xHoje, 700, true)} fill="none" stroke="var(--lilas)" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      </svg>
      {indiceHoje >= 0 && (
        <div className="droide-no-rastro" style={{ left: `calc(${((indiceHoje + 0.5) / 7) * 100}% - 19px)` }}>
          <Droide tamanho={38} />
        </div>
      )}
    </div>
  );
}
