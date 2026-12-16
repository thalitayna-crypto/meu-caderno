import { type FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type CategoriaEvento, type Evento, NOME_DA_CATEGORIA } from '../modelo';
import { repositorioSaude } from '../repositorios';
import { type DadosSaude, medicoDe } from './usoSaude';

/** Agendar (ou editar) uma consulta, exame ou retorno. O checklist começa com o padrão do plano. */
export function FolhaEvento({ dados, evento, predefinido, onFechar, onCriado }: {
  dados: DadosSaude; evento?: Evento; predefinido?: Partial<Evento>; onFechar: () => void; onCriado?: () => void;
}) {
  const { db } = useApp();
  const navegar = useNavigate();
  const b = useId();
  const ini = { ...predefinido, ...evento };
  const [categoria, setCategoria] = useState<CategoriaEvento>(ini.categoria ?? 'consulta');
  const [medicoId, setMedicoId] = useState(ini.medicoId ?? '');
  const [especialidade, setEspecialidade] = useState(ini.especialidade ?? '');
  const [titulo, setTitulo] = useState(ini.titulo ?? '');
  const [dia, setDia] = useState(ini.dia ?? '');
  const [hora, setHora] = useState(ini.hora ?? '');
  const [local, setLocal] = useState(ini.local ?? '');
  const [preparo, setPreparo] = useState(ini.preparo ?? '');
  const [rotinaId, setRotinaId] = useState(ini.rotinaId ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const escolherMedico = (id: string) => {
    setMedicoId(id);
    const m = medicoDe(dados, id);
    if (m?.unidade && !local.trim()) setLocal(m.unidade);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!dia) { setErro('Escolha o dia.'); return; }
    if (categoria === 'exame' && !titulo.trim()) { setErro('Escreva qual é o exame.'); return; }
    const d = {
      categoria, medicoId: medicoId || undefined, especialidade: especialidade.trim() || undefined, titulo: titulo.trim() || undefined,
      dia, hora: hora || undefined, local: local.trim() || undefined, preparo: preparo.trim() || undefined, rotinaId: rotinaId || undefined,
    };
    const repo = repositorioSaude(db);
    if (evento) { await repo.atualizar(evento.id, d); onFechar(); return; }
    const checklist = (categoria === 'exame' ? ['Levar o pedido médico', 'Carteirinha e documento'] : dados.plano.checklistPadrao)
      .map((texto) => ({ id: crypto.randomUUID(), texto, feito: false }));
    const novo = await repo.criar({ tipo: 'evento', ...d, status: 'agendado', checklist });
    onFechar();
    onCriado?.();
    navegar(`/saude/consulta/${novo.id}`);
  };

  return (
    <Folha titulo={evento ? 'Editar' : 'Nova consulta ou exame'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <fieldset className="campo">
          <legend>O que é</legend>
          <div className="sau-opcoes">
            {(Object.keys(NOME_DA_CATEGORIA) as CategoriaEvento[]).map((c) => (
              <label key={c} className="pilula-opcao"><input type="radio" name={`${b}-c`} checked={categoria === c} onChange={() => setCategoria(c)} />{NOME_DA_CATEGORIA[c]}</label>
            ))}
          </div>
        </fieldset>
        {categoria === 'exame' && (
          <div className="campo">
            <label htmlFor={`${b}-t`}>Qual exame</label>
            <input id={`${b}-t`} type="text" maxLength={120} autoComplete="off" placeholder="Ex.: Hemograma, ultrassom" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </div>
        )}
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-m`}>{categoria === 'exame' ? 'Médico que pediu (opcional)' : 'Médico'}</label>
            <select id={`${b}-m`} value={medicoId} onChange={(e) => escolherMedico(e.target.value)}>
              <option value="">{dados.medicos.length ? 'Nenhum / ainda não sei' : 'Nenhum médico cadastrado'}</option>
              {dados.medicos.map((m) => <option key={m.id} value={m.id}>{m.nome} · {m.especialidade}</option>)}
            </select>
          </div>
          {!medicoId && categoria !== 'exame' && (
            <div className="campo">
              <label htmlFor={`${b}-esp`}>Especialidade (opcional)</label>
              <input id={`${b}-esp`} type="text" maxLength={80} autoComplete="off" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)} />
            </div>
          )}
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-d`}>Dia</label>
            <input id={`${b}-d`} type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-h`}>Hora (opcional)</label>
            <input id={`${b}-h`} type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>
        <div className="campo">
          <label htmlFor={`${b}-l`}>Onde (opcional)</label>
          <input id={`${b}-l`} type="text" maxLength={160} autoComplete="off" placeholder="Unidade ou endereço" value={local} onChange={(e) => setLocal(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-p`}>Preparo (opcional)</label>
          <input id={`${b}-p`} type="text" maxLength={300} autoComplete="off" placeholder="Ex.: jejum de 8h; levar exames antigos" value={preparo} onChange={(e) => setPreparo(e.target.value)} />
        </div>
        {dados.rotinas.length > 0 && (
          <div className="campo">
            <label htmlFor={`${b}-r`}>Faz parte de uma rotina? (opcional)</label>
            <select id={`${b}-r`} value={rotinaId} onChange={(e) => setRotinaId(e.target.value)}>
              <option value="">Não</option>
              {dados.rotinas.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
            </select>
          </div>
        )}
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir este agendamento?</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioSaude(db).excluir(evento!.id).then(() => { onFechar(); navegar('/saude/agenda'); })}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">{evento ? 'Salvar' : 'Agendar'}</Botao>
            {evento && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
