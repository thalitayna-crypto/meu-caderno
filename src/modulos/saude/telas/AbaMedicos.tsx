import { useState } from 'react';
import { BotaoFlutuante } from '../../../visual/componentes/BotaoFlutuante';
import { avaliacaoDoMedico } from '../regras';
import { CartaoMedico } from './CartaoMedico';
import { FolhaMedico } from './FolhaMedico';
import { Vazio } from './pecas';
import type { DadosSaude } from './usoSaude';

/** Meus médicos: busca, filtros e cartões. */
export function AbaMedicos({ dados }: { dados: DadosSaude }) {
  const [novo, setNovo] = useState(false);
  const [busca, setBusca] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [unidade, setUnidade] = useState('');
  const [soConfianca, setSoConfianca] = useState(false);
  const [melhores, setMelhores] = useState(false);
  const especialidades = [...new Set(dados.medicos.map((m) => m.especialidade))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const unidades = [...new Set(dados.medicos.map((m) => m.unidade).filter((u): u is string => Boolean(u)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const termo = busca.trim().toLowerCase();
  let lista = dados.medicos.filter((m) => (!termo || `${m.nome} ${m.especialidade} ${m.unidade ?? ''} ${m.referencias ?? ''}`.toLowerCase().includes(termo))
    && (!especialidade || m.especialidade === especialidade) && (!unidade || m.unidade === unidade) && (!soConfianca || m.confianca));
  if (melhores) lista = [...lista].sort((a, b) => (avaliacaoDoMedico(dados.eventos, b.id).media ?? 0) - (avaliacaoDoMedico(dados.eventos, a.id).media ?? 0));

  return (
    <>
      {dados.medicos.length === 0 ? (
        <Vazio texto="Vamos montar sua rede de confiança? Adicione o primeiro médico." acao="Adicionar o primeiro médico" onAcao={() => setNovo(true)} />
      ) : (
        <>
          <div className="sau-filtros">
            <input type="search" className="sau-busca" aria-label="Buscar médico" placeholder="Buscar por nome ou especialidade" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <select aria-label="Especialidade" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)}>
              <option value="">Todas as especialidades</option>
              {especialidades.map((x) => <option key={x}>{x}</option>)}
            </select>
            {unidades.length > 0 && (
              <select aria-label="Unidade" value={unidade} onChange={(e) => setUnidade(e.target.value)}>
                <option value="">Todas as unidades</option>
                {unidades.map((x) => <option key={x}>{x}</option>)}
              </select>
            )}
            <button type="button" className="sau-chip" aria-pressed={soConfianca} onClick={() => setSoConfianca((v) => !v)}>Só os de confiança</button>
            <button type="button" className="sau-chip" aria-pressed={melhores} onClick={() => setMelhores((v) => !v)}>Melhor avaliados</button>
          </div>
          {lista.length === 0 ? <p className="nota">Nenhum médico com esse filtro.</p> : (
            <div className="sau-grade">{lista.map((m) => <CartaoMedico key={m.id} medico={m} dados={dados} />)}</div>
          )}
        </>
      )}
      <BotaoFlutuante texto="Novo médico" onClick={() => setNovo(true)} />
      {novo && <FolhaMedico onFechar={() => setNovo(false)} />}
    </>
  );
}
