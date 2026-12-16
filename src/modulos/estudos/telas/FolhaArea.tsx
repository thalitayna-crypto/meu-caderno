import { type FormEvent, useId, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type Area, COR_DO_NIVEL, CORES_DE_AREA, NIVEIS, NOME_DO_NIVEL, type Nivel } from '../modelo';
import { formatarMinutos, minutosPorArea } from '../regras';
import { repositorioEstudos } from '../repositorios';
import { type DadosEstudos, usePeriodos } from './usoEstudos';

/** Uma área de interesse: nome, cor, prateleira e tudo o que está ligado a ela. */
export function FolhaArea({ dados, area, nivelInicial, onFechar, onFocar }: {
  dados: DadosEstudos; area?: Area; nivelInicial?: Nivel; onFechar: () => void; onFocar?: (area: Area) => void;
}) {
  const { db } = useApp();
  const base = useId();
  const per = usePeriodos();
  const [nome, setNome] = useState(area?.nome ?? '');
  const [cor, setCor] = useState(area?.cor ?? CORES_DE_AREA[dados.areas.length % CORES_DE_AREA.length]);
  const [nivel, setNivel] = useState<Nivel>(area?.nivel ?? nivelInicial ?? 'medio');
  const [erro, setErro] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const cursos = area ? dados.cursos.filter((c) => c.areaId === area.id) : [];
  const projetos = area ? dados.projetos.filter((p) => p.areaId === area.id) : [];
  const recursos = area ? dados.recursos.filter((r) => r.areaId === area.id) : [];
  const noMes = area ? minutosPorArea(dados.sessoes, dados.cursos, dados.projetos, per.mes, per.fimMes).get(area.id) ?? 0 : 0;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro(true); return; }
    const repo = repositorioEstudos(db);
    if (area) await repo.atualizar(area.id, { nome: nome.trim(), cor, nivel });
    else await repo.criar({ tipo: 'area', nome: nome.trim(), cor, nivel });
    onFechar();
  };

  return (
    <Folha titulo={area ? area.nome : 'Nova área de interesse'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${base}-n`}>Nome</label>
          <input id={`${base}-n`} type="text" maxLength={60} autoComplete="off" value={nome} aria-invalid={erro || undefined} onChange={(e) => setNome(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Prateleira</legend>
          <div className="est-opcoes">
            {NIVEIS.map((n) => (
              <label key={n} className="pilula-opcao est-pilula-area" style={{ ['--cor' as string]: COR_DO_NIVEL[n] }}>
                <input type="radio" name={`${base}-nivel`} checked={nivel === n} onChange={() => setNivel(n)} />{NOME_DO_NIVEL[n]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="campo">
          <legend>Cor</legend>
          <div className="est-cores">
            {CORES_DE_AREA.map((c) => (
              <label key={c} className="est-cor" style={{ background: c }}>
                <input type="radio" name={`${base}-cor`} checked={cor === c} onChange={() => setCor(c)} aria-label={`Cor ${c}`} />
              </label>
            ))}
          </div>
        </fieldset>
        {area && (
          <div className="est-area-ligados">
            <p className="nota">Este mês: <strong>{formatarMinutos(noMes)}</strong> de estudo nesta área.</p>
            {cursos.length > 0 && <p><strong>Cursos:</strong> {cursos.map((c) => c.titulo).join(', ')}</p>}
            {projetos.length > 0 && <p><strong>Faculdade particular:</strong> {projetos.map((p) => <Link key={p.id} to={`/estudos/projeto/${p.id}`} className="est-link" onClick={onFechar}>{p.titulo} </Link>)}</p>}
            <p><strong>Recursos:</strong> {recursos.length ? <Link to={`/estudos/biblioteca?area=${area.id}`} className="est-link" onClick={onFechar}>{recursos.length} na biblioteca</Link> : 'nenhum ainda'}</p>
          </div>
        )}
        {erro && <p className="aviso" role="alert">Dê um nome à área.</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir “{area!.nome}”? Cursos, projetos e registros continuam, só ficam sem área.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioEstudos(db).excluir(area!.id).then(onFechar)}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {area && onFocar && <Botao variante="secundario" onClick={() => { onFechar(); onFocar(area); }}>Transformar em hiperfoco da semana</Botao>}
            {area && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
          </div>
        )}
      </form>
    </Folha>
  );
}
