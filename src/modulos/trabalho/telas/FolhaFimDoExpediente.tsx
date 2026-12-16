import { useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { fimDoExpediente } from '../regras';
import { alternarDemanda, alternarLembrete } from './acoes';
import { ItemDemanda, ItemLembrete } from './pecas';
import { RegistroRapido } from './RegistroRapido';
import type { DadosTrabalho } from './usoTrabalho';

/** "Antes de sair": o que comunicar, o que vence e o registro do dia, num lugar só. */
export function FolhaFimDoExpediente({ dados, onFechar }: { dados: DadosTrabalho; onFechar: () => void }) {
  const { db } = useApp();
  const [hoje] = useState(hojeISO);
  // A lista é tirada na abertura: o que for marcado continua visível (riscado) até fechar.
  const [inicial] = useState(() => fimDoExpediente(dados.itens, hoje));
  const atual = (id: string) => dados.itens.find((i) => i.id === id);
  const registro = fimDoExpediente(dados.itens, hoje).registroDeHoje;

  return (
    <Folha titulo="Antes de sair" onFechar={onFechar}>
      <div className="trab-fim">
        {inicial.lembretes.length > 0 && (
          <section aria-label="Comunicar aos pais">
            <h3 className="trab-fim-titulo">Comunicar aos pais</h3>
            <ul className="trab-lista">
              {inicial.lembretes.map((l0) => {
                const l = atual(l0.id);
                return l?.tipo === 'lembrete' ? <ItemLembrete key={l.id} l={l} hoje={hoje} onAbrir={() => void alternarLembrete(db, l)} onAlternar={() => void alternarLembrete(db, l)} /> : null;
              })}
            </ul>
          </section>
        )}
        {inicial.demandas.length > 0 && (
          <section aria-label="Vence hoje">
            <h3 className="trab-fim-titulo">Vence hoje ou já passou</h3>
            <ul className="trab-lista">
              {inicial.demandas.map((d0) => {
                const d = atual(d0.id);
                return d?.tipo === 'tarefa' ? <ItemDemanda key={d.id} d={d} hoje={hoje} onAbrir={() => void alternarDemanda(db, d)} onAlternar={() => void alternarDemanda(db, d)} /> : null;
              })}
            </ul>
          </section>
        )}
        {!inicial.lembretes.length && !inicial.demandas.length && <p className="trab-fim-ok">Nada para comunicar nem entregar hoje.</p>}
        <section aria-label="Registro do dia">
          <h3 className="trab-fim-titulo">Registro do dia</h3>
          <RegistroRapido dia={hoje} existente={registro} rotulo="O que aconteceu no turno?" />
        </section>
        <div className="acoes folha-acoes">
          <Botao onClick={onFechar}>Pronto, até amanhã</Botao>
        </div>
      </div>
    </Folha>
  );
}
