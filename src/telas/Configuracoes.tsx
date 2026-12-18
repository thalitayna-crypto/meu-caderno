import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useApp, useEstadoSync, usePreferencias } from '../estado';
import { textoDoEstado } from '../casco/textoDoEstado';
import { salvarPreferencias } from '../nucleo/banco/preferencias';
import { iniciarConexao } from '../nucleo/sincronizacao/conexao';
import {
  aplicarImportacao, baixarArquivo, ErroDeArquivo, gerarInstantaneo, lerArquivo, nomeDoArquivoDeBackup, prepararImportacao,
  type ModoImportacao,
} from '../nucleo/sincronizacao/instantaneo';
import type { Instantaneo } from '../nucleo/banco/tipos';
import { APP_KEY, COPIA_DE_TESTE, ENDERECO_DO_APP } from '../servicos';
import { AREAS, type AreaId } from '../visual/areas';
import { Botao } from '../visual/componentes/Botao';

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="cartao config-secao" aria-labelledby={id}>
      <h2 id={id} className="titulo titulo-secao">{titulo}</h2>
      {children}
    </section>
  );
}

function SecaoVoce() {
  const { db } = useApp();
  const prefs = usePreferencias();
  const [nome, setNome] = useState('');
  const idNome = useId();
  useEffect(() => { if (prefs) setNome(prefs.nome ?? ''); }, [prefs?.nome]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!prefs) return null;

  const salvarNome = () => {
    const limpo = nome.trim();
    if (limpo !== (prefs.nome ?? '')) void salvarPreferencias(db, { nome: limpo || undefined });
  };
  const alternarArea = (id: AreaId) => {
    const ocultas = prefs.areasOcultas.includes(id) ? prefs.areasOcultas.filter((a) => a !== id) : [...prefs.areasOcultas, id];
    void salvarPreferencias(db, { areasOcultas: ocultas });
  };

  return (
    <Secao titulo="Você">
      <div className="campo">
        <label htmlFor={idNome}>Seu nome</label>
        <input id={idNome} value={nome} autoComplete="given-name" placeholder="Para a saudação da tela Hoje"
          onChange={(e) => setNome(e.target.value)} onBlur={salvarNome} onKeyDown={(e) => e.key === 'Enter' && salvarNome()} />
      </div>
      <fieldset className="campo">
        <legend>A semana começa na</legend>
        <div className="pilulas">
          {(['segunda', 'domingo'] as const).map((d) => (
            <label key={d} className="pilula-opcao">
              <input type="radio" name="primeiroDia" checked={prefs.primeiroDia === d} onChange={() => void salvarPreferencias(db, { primeiroDia: d })} />
              {d === 'segunda' ? 'Segunda' : 'Domingo'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="campo">
        <legend>Áreas no menu</legend>
        <div className="pilulas">
          {AREAS.filter((a) => a.pronta && a.id !== 'hoje').map((a) => (
            <label key={a.id} className="pilula-opcao">
              <input type="checkbox" checked={!prefs.areasOcultas.includes(a.id)} onChange={() => alternarArea(a.id)} />
              <span className="menu-ponto" style={{ background: a.cor }} aria-hidden="true" />
              {a.nome}
            </label>
          ))}
        </div>
        {AREAS.some((a) => !a.pronta) && <p className="nota">Em breve: {AREAS.filter((a) => !a.pronta).map((a) => a.nome).join(', ')}.</p>}
      </fieldset>
    </Secao>
  );
}

function SecaoSincronizacao() {
  const { motor } = useApp();
  const estado = useEstadoSync();
  if (!motor) {
    return (
      <Secao titulo="Sincronização">
        {COPIA_DE_TESTE ? (
          <p className="aviso">Esta é a cópia de teste que o Claude abre no computador para conferir as mudanças. Ela não tem Dropbox e os dados daqui ficam separados dos seus. O seu app de verdade, sincronizado, está em <a href={ENDERECO_DO_APP}>{ENDERECO_DO_APP.replace('https://', '')}</a>.</p>
        ) : (
          <p className="nota">O Dropbox não está ligado nesta versão do app. Seus dados ficam salvos neste aparelho; para levá-los a outro, use o backup abaixo.</p>
        )}
      </Secao>
    );
  }
  const conectado = estado.tipo !== 'desconectado' && estado.tipo !== 'reconectar';
  return (
    <Secao titulo="Sincronização">
      <p className="nota">{conectado ? textoDoEstado(estado) : 'Seus dados ficam num arquivo na sua conta do Dropbox, e cada aparelho conectado se atualiza sozinho.'}</p>
      {estado.tipo === 'reconectar' && <p className="aviso">O Dropbox parou de aceitar este aparelho. Conecte de novo; nada do que está aqui se perde.</p>}
      <div className="acoes">
        {conectado ? (
          <>
            <Botao onClick={() => void motor.sincronizar()} disabled={estado.tipo === 'sincronizando'}>Sincronizar agora</Botao>
            <Botao variante="perigo" onClick={() => void motor.desconectar()}>Desconectar</Botao>
          </>
        ) : (
          <Botao onClick={() => void iniciarConexao(APP_KEY)}>Conectar Dropbox</Botao>
        )}
      </div>
    </Secao>
  );
}

interface Pendente { copia: Instantaneo; resumos: Record<ModoImportacao, { adicionar: number; atualizar: number; excluir: number }> }

function SecaoBackup() {
  const { db } = useApp();
  const idArquivo = useId();
  const idDialogo = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const exportar = async () => {
    baixarArquivo(nomeDoArquivoDeBackup(new Date()), JSON.stringify(await gerarInstantaneo(db), null, 2));
  };

  const escolherArquivo = async (arquivo: File | undefined) => {
    setMensagem(null);
    if (!arquivo) return;
    try {
      const copia = lerArquivo(await arquivo.text());
      const [juntar, restaurar] = await Promise.all([prepararImportacao(db, copia, 'juntar'), prepararImportacao(db, copia, 'restaurar')]);
      setPendente({ copia, resumos: { juntar: juntar.resumo, restaurar: restaurar.resumo } });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e instanceof ErroDeArquivo ? e.message : 'Não foi possível ler este arquivo.' });
    } finally {
      if (entrada.current) entrada.current.value = '';
    }
  };

  const confirmar = async (modo: ModoImportacao) => {
    if (!pendente) return;
    if (modo === 'restaurar') await exportar();
    const { resultado } = await prepararImportacao(db, pendente.copia, modo);
    await aplicarImportacao(db, resultado);
    setPendente(null);
    setMensagem({ tipo: 'ok', texto: modo === 'restaurar' ? 'Guardamos uma cópia dos dados atuais antes de restaurar.' : 'Backup importado.' });
  };

  const r = pendente?.resumos.juntar;
  return (
    <Secao titulo="Backup">
      <p className="nota">Um arquivo com todos os seus dados, para guardar onde quiser ou levar para outro aparelho.</p>
      <div className="acoes">
        <Botao onClick={() => void exportar()}>Exportar dados</Botao>
        <label htmlFor={idArquivo} className="botao botao-secundario">Importar backup</label>
        <input ref={entrada} id={idArquivo} type="file" accept="application/json,.json" className="visualmente-oculto"
          onChange={(e) => void escolherArquivo(e.target.files?.[0])} />
      </div>
      {mensagem && <p className={mensagem.tipo === 'erro' ? 'aviso' : 'nota nota-ok'} role={mensagem.tipo === 'erro' ? 'alert' : 'status'}>{mensagem.texto}</p>}
      {pendente && r && (
        <div className="confirmacao" role="dialog" aria-modal="true" aria-labelledby={idDialogo}>
          <h3 id={idDialogo} className="titulo titulo-secao">Importar este backup?</h3>
          <p><b>Juntar com meus dados</b> mantém o que está aqui e traz o que falta, mas não desfaz exclusões feitas depois do backup.</p>
          <p className="nota">Vai adicionar {r.adicionar}, atualizar {r.atualizar} e excluir {r.excluir} registros.</p>
          <p><b>Voltar para esta cópia</b> deixa tudo exatamente como estava no backup, inclusive nos outros aparelhos.</p>
          <p className="nota">Vai adicionar {pendente.resumos.restaurar.adicionar}, atualizar {pendente.resumos.restaurar.atualizar} e excluir {pendente.resumos.restaurar.excluir} registros.</p>
          <div className="acoes">
            <Botao onClick={() => void confirmar('juntar')}>Juntar com meus dados</Botao>
            <Botao variante="secundario" onClick={() => void confirmar('restaurar')}>Voltar para esta cópia</Botao>
            <Botao variante="perigo" onClick={() => setPendente(null)}>Cancelar</Botao>
          </div>
        </div>
      )}
    </Secao>
  );
}

function SecaoArmazenamento() {
  const [protegido, setProtegido] = useState<boolean | null>(null);
  useEffect(() => {
    void (navigator.storage?.persisted?.() ?? Promise.resolve(false)).then(setProtegido);
  }, []);
  if (protegido === null) return null;
  return (
    <Secao titulo="Armazenamento">
      <p className="nota">{protegido
        ? 'Armazenamento protegido.'
        : 'O aparelho pode apagar os dados se ficar sem espaço. Instale o app na tela de início para proteger.'}</p>
    </Secao>
  );
}

export function Configuracoes() {
  return (
    <div className="pagina">
      <header className="pagina-cabecalho">
        <h1 className="titulo titulo-pagina">Configurações</h1>
      </header>
      <div className="pagina-corpo config">
        <SecaoVoce />
        <SecaoSincronizacao />
        <SecaoBackup />
        <SecaoArmazenamento />
        <Secao titulo="Sobre">
          <p className="nota">Thali's Life, versão {__VERSAO__}.</p>
        </Secao>
      </div>
    </div>
  );
}
