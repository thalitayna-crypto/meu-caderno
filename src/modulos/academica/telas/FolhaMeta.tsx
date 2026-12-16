import { type FormEvent, useId, useState } from 'react';
import { useApp } from '../../../estado';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type CriterioMeta, type Meta, NOME_DO_CRITERIO } from '../modelo';
import { repositorioAcademico } from '../repositorios';

export function FolhaMeta({ meta, onFechar }: { meta?: Meta; onFechar: () => void }) {
  const { db } = useApp();
  const base = useId();
  const [criterio, setCriterio] = useState<CriterioMeta>(meta?.criterio ?? 'submetidos');
  const [alvo, setAlvo] = useState(String(meta?.alvo ?? 3));
  const [ano] = useState(meta?.ano ?? Number(hojeISO().slice(0, 4)));
  const [erro, setErro] = useState(false);
  const n = Number(alvo);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(n) || n < 1 || n > 99) { setErro(true); return; }
    const repo = repositorioAcademico(db);
    if (meta) await repo.atualizar(meta.id, { criterio, alvo: n });
    else await repo.criar({ tipo: 'meta', criterio, alvo: n, ano });
    onFechar();
  };
  return (
    <Folha titulo={meta ? 'Editar meta' : `Meta para ${ano}`} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${base}-n`}>Quantos</label>
          <input id={`${base}-n`} type="text" inputMode="numeric" maxLength={2} value={alvo} aria-invalid={erro || undefined} onChange={(e) => setAlvo(e.target.value)} />
        </div>
        <fieldset className="campo">
          <legend>Meta</legend>
          <div className="aca-opcoes aca-opcoes-coluna">
            {(Object.keys(NOME_DO_CRITERIO) as CriterioMeta[]).map((c) => (
              <label key={c} className="pilula-opcao"><input type="radio" name={`${base}-c`} checked={criterio === c} onChange={() => setCriterio(c)} />{NOME_DO_CRITERIO[c](Number.isInteger(n) && n > 0 ? n : 1)}</label>
            ))}
          </div>
        </fieldset>
        {erro && <p className="aviso" role="alert">Escolha um número de 1 a 99.</p>}
        <div className="acoes folha-acoes">
          <Botao type="submit">Salvar</Botao>
          {meta && <Botao variante="perigo" onClick={() => void repositorioAcademico(db).excluir(meta.id).then(onFechar)}>Excluir</Botao>}
          <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
        </div>
      </form>
    </Folha>
  );
}
