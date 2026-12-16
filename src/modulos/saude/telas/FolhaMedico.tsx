import { type FormEvent, useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../../../estado';
import { Botao } from '../../../visual/componentes/Botao';
import { Folha } from '../../../visual/componentes/Folha';
import { type Atendimento, type Medico, NOME_DO_ATENDIMENTO } from '../modelo';
import { repositorioSaude } from '../repositorios';

export const ESPECIALIDADES = ['Clínica geral', 'Cardiologia', 'Dermatologia', 'Endocrinologia', 'Gastroenterologia', 'Ginecologia', 'Neurologia',
  'Odontologia', 'Oftalmologia', 'Ortopedia', 'Otorrinolaringologia', 'Psicologia', 'Psiquiatria', 'Nutrição', 'Fisioterapia', 'Urologia'];

/** Cadastrar ou editar um médico. */
export function FolhaMedico({ medico, onFechar }: { medico?: Medico; onFechar: () => void }) {
  const { db } = useApp();
  const navegar = useNavigate();
  const b = useId();
  const [nome, setNome] = useState(medico?.nome ?? '');
  const [especialidade, setEspecialidade] = useState(medico?.especialidade ?? '');
  const [unidade, setUnidade] = useState(medico?.unidade ?? '');
  const [endereco, setEndereco] = useState(medico?.endereco ?? '');
  const [telefone, setTelefone] = useState(medico?.telefone ?? '');
  const [whatsapp, setWhatsapp] = useState(medico?.whatsapp ?? '');
  const [atendimento, setAtendimento] = useState<Atendimento>(medico?.atendimento ?? 'plano');
  const [confianca, setConfianca] = useState(medico?.confianca ?? true);
  const [referencias, setReferencias] = useState(medico?.referencias ?? '');
  const [notas, setNotas] = useState(medico?.notas ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro('Escreva o nome do médico.'); return; }
    if (!especialidade.trim()) { setErro('Escreva a especialidade.'); return; }
    const d = {
      tipo: 'medico' as const, nome: nome.trim(), especialidade: especialidade.trim(), unidade: unidade.trim() || undefined, endereco: endereco.trim() || undefined,
      telefone: telefone.trim() || undefined, whatsapp: whatsapp.trim() || undefined, atendimento, confianca,
      referencias: referencias.trim() || undefined, notas: notas.trim() || undefined,
    };
    const repo = repositorioSaude(db);
    if (medico) await repo.atualizar(medico.id, d); else await repo.criar(d);
    onFechar();
  };

  return (
    <Folha titulo={medico ? 'Editar médico' : 'Novo médico'} onFechar={onFechar}>
      <form className="folha-form" onSubmit={(e) => void salvar(e)} noValidate>
        <div className="campo">
          <label htmlFor={`${b}-n`}>Nome</label>
          <input id={`${b}-n`} type="text" maxLength={120} autoComplete="off" placeholder="Ex.: Dra. Mariana Lopes" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-e`}>Especialidade</label>
          <input id={`${b}-e`} type="text" maxLength={80} autoComplete="off" list={`${b}-lista`} value={especialidade} onChange={(e) => setEspecialidade(e.target.value)} />
          <datalist id={`${b}-lista`}>{ESPECIALIDADES.map((x) => <option key={x} value={x} />)}</datalist>
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-u`}>Unidade (opcional)</label>
            <input id={`${b}-u`} type="text" maxLength={100} autoComplete="off" placeholder="Ex.: Hapvida Boa Viagem" value={unidade} onChange={(e) => setUnidade(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-end`}>Endereço (opcional)</label>
            <input id={`${b}-end`} type="text" maxLength={200} autoComplete="off" value={endereco} onChange={(e) => setEndereco(e.target.value)} />
          </div>
        </div>
        <div className="folha-linha">
          <div className="campo">
            <label htmlFor={`${b}-t`}>Telefone (opcional)</label>
            <input id={`${b}-t`} type="tel" inputMode="tel" maxLength={30} autoComplete="off" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor={`${b}-w`}>WhatsApp (opcional)</label>
            <input id={`${b}-w`} type="tel" inputMode="tel" maxLength={30} autoComplete="off" placeholder="(81) 99999-0000" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </div>
        </div>
        <fieldset className="campo">
          <legend>Atende por</legend>
          <div className="sau-opcoes">
            {(Object.keys(NOME_DO_ATENDIMENTO) as Atendimento[]).map((a) => (
              <label key={a} className="pilula-opcao"><input type="radio" name={`${b}-a`} checked={atendimento === a} onChange={() => setAtendimento(a)} />{NOME_DO_ATENDIMENTO[a]}</label>
            ))}
          </div>
        </fieldset>
        <label className="pilula-opcao sau-caixa"><input type="checkbox" checked={confianca} onChange={(e) => setConfianca(e.target.checked)} />É da minha confiança</label>
        <div className="campo">
          <label htmlFor={`${b}-r`}>Referências (opcional)</label>
          <textarea id={`${b}-r`} rows={2} maxLength={1000} placeholder="Ex.: indicado pela Ana; foi ótimo no tratamento da alergia" value={referencias} onChange={(e) => setReferencias(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor={`${b}-o`}>Observações (opcional)</label>
          <textarea id={`${b}-o`} rows={2} maxLength={2000} placeholder="Ex.: atende só à tarde; marcar pelo app" value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        {erro && <p className="aviso" role="alert">{erro}</p>}
        {confirmando ? (
          <div className="confirmacao">
            <p>Excluir {medico!.nome}? As consultas continuam no histórico.</p>
            <div className="acoes">
              <Botao variante="perigo" autoFocus onClick={() => void repositorioSaude(db).excluir(medico!.id).then(() => { onFechar(); navegar('/saude/medicos'); })}>Excluir</Botao>
              <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
            </div>
          </div>
        ) : (
          <div className="acoes folha-acoes">
            <Botao type="submit">Salvar</Botao>
            {medico && <Botao variante="perigo" onClick={() => setConfirmando(true)}>Excluir</Botao>}
            <Botao variante="secundario" onClick={onFechar}>Fechar</Botao>
          </div>
        )}
      </form>
    </Folha>
  );
}
