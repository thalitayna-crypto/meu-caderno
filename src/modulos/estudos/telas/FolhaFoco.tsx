import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { CORES_DE_AREA, type Foco, type Topico } from '../modelo';
import { focoAtual } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { type DadosEstudos, usePeriodos } from './usoEstudos';

/**
 * Escolher (ou trocar) o hiperfoco da semana ou do mês. Trocar de área guarda um registro novo,
 * para o histórico mostrar as trocas; a área escolhida sobe para a prateleira Hiperfoco.
 */
export function FolhaFoco({ dados, periodo, areaInicial, onFechar, onTrocado }: {
  dados: DadosEstudos; periodo: Foco['periodo']; areaInicial?: string; onFechar: () => void; onTrocado?: (nome: string) => void;
}) {
  const { db } = useApp();
  const base = useId();
  const per = usePeriodos();
  const inicio = periodo === 'semana' ? per.semana : per.mes;
  const atual = focoAtual(dados.focos, periodo, inicio);
  const [areaId, setAreaId] = useState(areaInicial ?? atual?.areaId ?? '');
  const [nova, setNova] = useState('');
  const [checklist, setChecklist] = useState<Topico[]>(atual?.checklist ?? []);
  const [item, setItem] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  const addItem = () => {
    if (!item.trim()) return;
    setChecklist((l) => [...l, { id: crypto.randomUUID(), texto: item.trim(), feito: false }]);
    setItem('');
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const repo = repositorioEstudos(db);
    let id = areaId;
    let nome = dados.areas.find((a) => a.id === id)?.nome ?? '';
    if (nova.trim()) {
      const existente = dados.areas.find((a) => a.nome.toLowerCase() === nova.trim().toLowerCase());
      if (existente) { id = existente.id; nome = existente.nome; } else {
        const a = await repo.criar({ tipo: 'area', nome: nova.trim(), cor: CORES_DE_AREA[dados.areas.length % CORES_DE_AREA.length], nivel: 'hiperfoco' });
        id = a.id; nome = nova.trim();
      }
    }
    if (!id) { setErro('Escolha uma área ou escreva uma nova.'); return; }
    if (atual && atual.areaId === id) await repo.atualizar(atual.id, { checklist });
    else await repo.criar({ tipo: 'foco', periodo, inicio, areaId: id, checklist: periodo === 'semana' ? checklist : [] });
    const area = dados.areas.find((a) => a.id === id);
    if (area && area.nivel !== 'hiperfoco') await repo.atualizar(id, { nivel: 'hiperfoco' });
    onFechar();
    if (!atual || atual.areaId !== id) onTrocado?.(nome);
  };

  return (
    <Folha titulo={periodo === 'semana' ? 'Hiperfoco da semana' : 'Hiperfoco do mês'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        {dados.areas.length > 0 && (
          <fieldset className="campo">
            <legend>Qual área</legend>
            <div className="est-opcoes">
              {dados.areas.map((a) => (
                <label key={a.id} className="pilula-opcao est-pilula-area" style={{ ['--cor' as string]: a.cor }}>
                  <input type="radio" name={`${base}-area`} checked={areaId === a.id && !nova.trim()} onChange={() => { setAreaId(a.id); setNova(''); }} />{a.nome}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="campo">
          <label htmlFor={`${base}-nova`}>{dados.areas.length ? 'Ou uma área nova' : 'Área'}</label>
          <input id={`${base}-nova`} type="text" maxLength={60} autoComplete="off" placeholder="Ex.: Neurociência, Educação Especial" value={nova} onChange={(e) => setNova(e.target.value)} />
        </div>
        {periodo === 'semana' && (
          <fieldset className="campo">
            <legend>O que pretendo estudar (opcional)</legend>
            {checklist.length > 0 && (
              <ul className="est-checklist-edicao">
                {checklist.map((t, i) => (
                  <li key={t.id}>
                    <span>{t.texto}</span>
                    <button type="button" className="est-icone" aria-label={`Remover ${t.texto}`} onClick={() => setChecklist((l) => l.filter((_, j) => j !== i))}>×</button>
                  </li>
                ))}
              </ul>
            )}
            <div className="est-adicionar-linha">
              <input type="text" aria-label="Novo item" maxLength={140} placeholder="Ex.: ler o capítulo 3" value={item}
                onChange={(e) => setItem(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } }} />
              <Botao variante="secundario" onClick={addItem}>Adicionar</Botao>
            </div>
          </fieldset>
        )}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit">Salvar</Botao>
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
