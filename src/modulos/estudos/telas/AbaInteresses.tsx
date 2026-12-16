import { type DragEvent, useState } from 'react';
import { useApp } from '../../../estado';
import { type Area, COR_DO_NIVEL, DICA_DO_NIVEL, NIVEIS, NOME_DO_NIVEL, type Nivel } from '../modelo';
import { formatarMinutos, minutosPorArea } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { useAcoesEstudos } from './contexto';
import { FolhaArea } from './FolhaArea';
import { type DadosEstudos, usePeriodos } from './usoEstudos';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';

const EMOJI: Record<Nivel, string> = { hiperfoco: '🔥', aprendendo: '🎯', medio: '📌', 'um-dia': '🌱', dominado: '✅', baixo: '💤' };

/** Tier list de interesses: arrastar entre prateleiras no computador; tocar abre a área (com a prateleira) no celular. */
export function AbaInteresses({ dados }: { dados: DadosEstudos }) {
  const { db } = useApp();
  const per = usePeriodos();
  const { escolherFoco } = useAcoesEstudos();
  const [folha, setFolha] = useState<{ area?: Area; nivel?: Nivel } | null>(null);
  const [sobre, setSobre] = useState<Nivel | null>(null);
  const porMes = minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.mes, per.fimMes);

  const soltar = (e: DragEvent, nivel: Nivel) => {
    e.preventDefault();
    setSobre(null);
    const id = e.dataTransfer.getData('text/plain');
    const a = dados.areas.find((x) => x.id === id);
    if (a && a.nivel !== nivel) void repositorioEstudos(db).atualizar(a.id, { nivel });
  };

  return (
    <>
      <p className="est-intro">Seus interesses em prateleiras. Mude à vontade: hiperfoco é para mudar mesmo. No computador, arraste; no celular, toque na área.</p>
      <div className="est-prateleiras">
        {NIVEIS.map((n) => {
          const areas = dados.areas.filter((a) => a.nivel === n);
          return (
            <section key={n} className={`est-prateleira${sobre === n ? ' est-prateleira-sobre' : ''}`} style={{ ['--cor' as string]: COR_DO_NIVEL[n] }}
              aria-label={NOME_DO_NIVEL[n]}
              onDragOver={(e) => { e.preventDefault(); setSobre(n); }} onDragLeave={() => setSobre((s) => (s === n ? null : s))} onDrop={(e) => soltar(e, n)}>
              <header className="est-prateleira-cabeca">
                <span className="est-prateleira-emoji" aria-hidden="true">{EMOJI[n]}</span>
                <div>
                  <h2>{NOME_DO_NIVEL[n]}</h2>
                  <p>{DICA_DO_NIVEL[n]}</p>
                </div>
                <button type="button" className="est-icone est-prateleira-mais" aria-label={`Adicionar em ${NOME_DO_NIVEL[n]}`} onClick={() => setFolha({ nivel: n })}>+</button>
              </header>
              <ul className="est-prateleira-itens">
                {areas.map((a) => (
                  <li key={a.id}>
                    <button type="button" draggable className="est-area" style={{ ['--cor' as string]: a.cor }}
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; }}
                      onClick={() => setFolha({ area: a })}>
                      <span className="est-area-ponto" aria-hidden="true" />
                      {a.nome}
                      {(porMes.get(a.id) ?? 0) > 0 && <span className="est-area-tempo">{formatarMinutos(porMes.get(a.id)!)}</span>}
                    </button>
                  </li>
                ))}
                {areas.length === 0 && <li className="est-prateleira-vazia">Vazia</li>}
              </ul>
            </section>
          );
        })}
      </div>
      <BotaoFlutuante texto="Nova área" onClick={() => setFolha({})} />
      {folha && <FolhaArea dados={dados} area={folha.area} nivelInicial={folha.nivel} onFechar={() => setFolha(null)} onFocar={(a) => escolherFoco('semana', a.id)} />}
    </>
  );
}
