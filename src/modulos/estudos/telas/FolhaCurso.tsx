import { type FormEvent, useId, useState } from 'react';
import { Link } from 'react-router';
import { useApp } from '../../../estado';
import { formatarReais, paraCentavos } from '../../../nucleo/dinheiro';
import { hojeISO } from '../../../nucleo/datas';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { lancarCurso } from '../financeiro';
import { type Certificado, type Curso, type ModalidadeCurso, NOME_DA_MODALIDADE, NOME_DO_CERTIFICADO, NOME_DO_STATUS_CURSO, type StatusCurso } from '../modelo';
import { repositorioEstudos } from '../repositorios';
import type { DadosEstudos } from './usoEstudos';

/** Criar ou editar um curso. Com valor, já pode lançar nas Finanças ao criar. */
export function FolhaCurso({ dados, curso, onFechar }: { dados: DadosEstudos; curso?: Curso; onFechar: () => void }) {
  const { db } = useApp();
  const b = useId();
  const [hoje] = useState(hojeISO);
  const [titulo, setTitulo] = useState(curso?.titulo ?? '');
  const [plataforma, setPlataforma] = useState(curso?.plataforma ?? '');
  const [areaId, setAreaId] = useState(curso?.areaId ?? '');
  const [modalidade, setModalidade] = useState<ModalidadeCurso | undefined>(curso?.modalidade);
  const [carga, setCarga] = useState(curso?.cargaHoras ? String(curso.cargaHoras) : '');
  const [certificado, setCertificado] = useState<Certificado>(curso?.certificado ?? 'gratuito');
  const [valor, setValor] = useState(curso?.valor ? formatarReais(curso.valor).replace('R$', '').trim() : '');
  const [status, setStatus] = useState<StatusCurso>(curso?.status ?? (dados.cursos.filter((c) => c.status === 'ativo').length >= 2 ? 'quero' : 'ativo'));
  const [progresso, setProgresso] = useState(curso?.progresso ?? 0);
  const [link, setLink] = useState(curso?.link ?? '');
  const [notas, setNotas] = useState(curso?.notas ?? '');
  const [lancar, setLancar] = useState(!curso && dados.contas.length > 0);
  const [contaId, setContaId] = useState(dados.contas[0]?.id ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const ativosOutros = dados.cursos.filter((c) => c.status === 'ativo' && c.id !== curso?.id).length;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) { setErro('Dê um nome ao curso.'); return; }
    let centavos: number | undefined;
    if (valor.trim()) {
      try { centavos = paraCentavos(valor); if (centavos <= 0) throw new Error(); } catch { setErro('Valor inválido. Use, por exemplo, 89,90.'); return; }
    }
    const horas = carga.trim() ? Number(carga.replace(',', '.')) : undefined;
    if (horas !== undefined && !(horas > 0 && horas < 10000)) { setErro('Confira a carga horária.'); return; }
    const dadosCurso = {
      tipo: 'curso' as const, titulo: titulo.trim(), plataforma: plataforma.trim() || undefined, areaId: areaId || undefined, modalidade,
      cargaHoras: horas, certificado, valor: centavos, progresso, status: progresso >= 100 ? 'concluido' as const : status,
      link: link.trim() || undefined, notas: notas.trim() || undefined,
    };
    const repo = repositorioEstudos(db);
    if (curso) await repo.atualizar(curso.id, dadosCurso);
    else {
      const novo = (await repo.criar(dadosCurso)) as Curso;
      if (lancar && centavos && contaId) await lancarCurso(db, novo, contaId, hoje, hoje);
    }
    onFechar();
  };

  return (
    <Folha titulo={curso ? 'Editar curso' : 'Novo curso'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${b}-t`}>Nome do curso</label>
          <input id={`${b}-t`} type="text" maxLength={160} autoComplete="off" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-p`}>Plataforma (opcional)</label>
            <input id={`${b}-p`} type="text" maxLength={80} autoComplete="off" placeholder="Ex.: Udemy, Coursera, Escola Virtual" value={plataforma} onChange={(e) => setPlataforma(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-a`}>Área</label>
            <select id={`${b}-a`} value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Sem área</option>
              {dados.areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </div>
        </div>
        <fieldset className="campo">
          <legend>Certificado</legend>
          <div className="est-opcoes">
            {(Object.keys(NOME_DO_CERTIFICADO) as Certificado[]).map((c) => (
              <label key={c} className="pilula-opcao"><input type="radio" name={`${b}-cert`} checked={certificado === c} onChange={() => setCertificado(c)} />{NOME_DO_CERTIFICADO[c]}</label>
            ))}
          </div>
        </fieldset>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-v`}>Valor (opcional)</label>
            <input id={`${b}-v`} type="text" inputMode="decimal" placeholder="R$ 0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-c`}>Carga horária (opcional)</label>
            <input id={`${b}-c`} type="text" inputMode="decimal" placeholder="Ex.: 40" value={carga} onChange={(e) => setCarga(e.target.value)} />
          </div>
        </div>
        {!curso && valor.trim() && (dados.contas.length ? (
          <div className="folha-linha est-linha-lancar">
            <label className="pilula-opcao est-caixa"><input type="checkbox" checked={lancar} onChange={(e) => setLancar(e.target.checked)} />Lançar nas Finanças (hoje)</label>
            {lancar && (
              <select aria-label="Conta que vai pagar" value={contaId} onChange={(e) => setContaId(e.target.value)}>
                {dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            )}
          </div>
        ) : <p className="nota">Para lançar nas Finanças, crie uma conta lá primeiro.</p>)}
        <fieldset className="campo">
          <legend>Modalidade (opcional)</legend>
          <div className="est-opcoes">
            {(Object.keys(NOME_DA_MODALIDADE) as ModalidadeCurso[]).map((m) => (
              <label key={m} className="pilula-opcao"><input type="checkbox" checked={modalidade === m} onChange={(e) => setModalidade(e.target.checked ? m : undefined)} />{NOME_DA_MODALIDADE[m]}</label>
            ))}
          </div>
        </fieldset>
        <fieldset className="campo">
          <legend>Situação</legend>
          <div className="est-opcoes">
            {(Object.keys(NOME_DO_STATUS_CURSO) as StatusCurso[]).map((s) => (
              <label key={s} className="pilula-opcao"><input type="radio" name={`${b}-st`} checked={status === s} onChange={() => setStatus(s)} />{NOME_DO_STATUS_CURSO[s]}</label>
            ))}
          </div>
          {status === 'ativo' && ativosOutros >= 2 && <p className="nota">Você já tem {ativosOutros} cursos em andamento. Que tal deixar este em “Quero fazer”?</p>}
        </fieldset>
        <div className="campo">
          <label htmlFor={`${b}-prog`}>Progresso: {progresso}%</label>
          <input id={`${b}-prog`} type="range" min={0} max={100} step={5} value={progresso} onChange={(e) => setProgresso(Number(e.target.value))} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-l`}>Link do curso (opcional)</label>
          <input id={`${b}-l`} type="url" inputMode="url" maxLength={500} autoComplete="off" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-n`}>Anotações (opcional)</label>
          <textarea id={`${b}-n`} rows={2} maxLength={4000} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {curso?.movimentacaoId && <p className="nota">Este curso tem um lançamento nas Finanças. Mudanças de valor precisam ser feitas lá também.</p>}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir o curso? Os registros de estudo continuam.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioEstudos(db).excluir(curso!.id).then(onFechar)}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {curso && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}

/** Lançar nas Finanças o valor de um curso já cadastrado. */
export function FolhaLancarCurso({ dados, curso, onFechar }: { dados: DadosEstudos; curso: Curso; onFechar: () => void }) {
  const { db } = useApp();
  const b = useId();
  const [hoje] = useState(hojeISO);
  const [data, setData] = useState(hoje);
  const [contaId, setContaId] = useState(dados.contas[0]?.id ?? '');
  return (
    <Folha titulo="Lançar nas Finanças" onFechar={onFechar}>
      <div className="folha-form">
        <p><strong>{curso.titulo}</strong>: {formatarReais(curso.valor ?? 0)} vira uma despesa na categoria Educação.</p>
        {dados.contas.length ? (
          <>
            <div className="folha-linha">
              <div className="campo">
                <label htmlFor={`${b}-c`}>Conta que vai pagar</label>
                <select id={`${b}-c`} value={contaId} onChange={(e) => setContaId(e.target.value)}>{dados.contas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
              </div>
              <div className="campo">
                <label htmlFor={`${b}-d`}>Data do pagamento</label>
                <input id={`${b}-d`} type="date" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
            </div>
            <div className="acoes folha-acoes">
              <Botao onClick={() => void lancarCurso(db, curso, contaId, data || hoje, hoje).then(onFechar)}>Lançar</Botao>
              <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
            </div>
          </>
        ) : (
          <div className="acoes folha-acoes">
            <Link to="/financas/contas" className="botao botao-principal">Criar uma conta</Link>
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </div>
    </Folha>
  );
}
