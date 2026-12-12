import { type Banco, EVENTO_ALTERADO, TABELAS_SINCRONIZAVEIS, apagarMeta, gravarMeta, lerMeta } from '../banco/banco';
import type { Instantaneo, RegistroBase } from '../banco/tipos';
import { type CredencialDropbox, ErroDropbox } from './dropbox';
import { gerarInstantaneo, lerArquivo } from './instantaneo';
import { mesclar, vence } from './mesclar';

export type EstadoSync =
  | { tipo: 'desconectado' }
  | { tipo: 'sincronizando' }
  | { tipo: 'sincronizado'; em: string }
  | { tipo: 'offline' }
  | { tipo: 'reconectar' }
  | { tipo: 'erro'; mensagem: string };

/** As funções de dropbox.ts, recebidas por parâmetro para os testes usarem um Dropbox falso. */
export interface PortaDropbox {
  baixar(token: string): Promise<{ texto: string; rev: string } | null>;
  enviar(token: string, texto: string, rev: string | null): Promise<{ rev: string }>;
  renovarAcesso(appKey: string, cred: CredencialDropbox): Promise<CredencialDropbox>;
  /** Cancela o acesso no próprio Dropbox (opcional). */
  revogar?(token: string): Promise<void>;
}

export interface Motor {
  estado(): EstadoSync;
  assinar(fn: (e: EstadoSync) => void): () => void;
  sincronizar(): Promise<void>;
  conectar(cred: CredencialDropbox): Promise<void>;
  desconectar(): Promise<void>;
  iniciarGatilhos(): () => void;
  /** Mostra um erro vindo de fora do ciclo (por exemplo, na volta do login do Dropbox). */
  informarErro(mensagem: string): void;
}

const ESPERA_APOS_EDICAO = 5000;
const ESPERA_APOS_ERRO = 30_000;
/** Ciclos seguidos no máximo quando chegam edições durante a sincronização. */
const MAX_CICLOS_SEGUIDOS = 3;
const MAX_TENTATIVAS = 3;
const MSG_CONFLITO = 'Outro aparelho está sincronizando agora. Tentaremos de novo em instantes.';
export const MSG_PERMISSAO = 'O app no Dropbox está sem as permissões files.content.read e files.content.write. Marque as duas na aba Permissions do App Console, clique em Submit e depois desconecte e conecte de novo aqui.';
const MSG_GENERICA = 'Não foi possível sincronizar agora. Tentaremos de novo em instantes.';

/** O local tem algo que o remoto ainda não tem? */
function temNovidades(local: Instantaneo, remoto: Instantaneo): boolean {
  for (const [nome, regs] of Object.entries(local.tabelas)) {
    const doRemoto = new Map((remoto.tabelas[nome] ?? []).map((r) => [r.id, r]));
    for (const reg of regs) {
      const r = doRemoto.get(reg.id);
      if (!r || (r.atualizadoEm !== reg.atualizadoEm && vence(reg, r) === reg)) return true;
    }
  }
  return false;
}

/**
 * Grava no banco local só os registros do resultado que vencem a versão local de agora.
 * Assim uma edição feita durante a sincronização nunca é apagada.
 */
async function incorporar(db: Banco, inst: Instantaneo): Promise<void> {
  const nomes = TABELAS_SINCRONIZAVEIS.filter((n) => n in inst.tabelas);
  await db.transaction('rw', nomes.map((n) => db.table(n)), async () => {
    for (const nome of nomes) {
      const tabela = db.table<RegistroBase, string>(nome);
      for (const reg of inst.tabelas[nome]) {
        const atual = await tabela.get(reg.id);
        if (!atual || (atual.atualizadoEm !== reg.atualizadoEm && vence(atual, reg) === reg)) await tabela.put(reg);
      }
    }
  });
}

export function criarMotor(db: Banco, dropbox: PortaDropbox, appKey: string): Motor {
  let estadoAtual: EstadoSync = { tipo: 'desconectado' };
  const ouvintes = new Set<(e: EstadoSync) => void>();
  let emAndamento: Promise<void> | null = null;

  function mudar(e: EstadoSync) {
    estadoAtual = e;
    for (const fn of ouvintes) fn(e);
  }

  async function tokenValido(forcar = false): Promise<string> {
    const cred = await lerMeta<CredencialDropbox>(db, 'dropbox');
    if (!cred) throw new ErroDropbox('desconectado', 'Sem credencial.');
    if (!forcar && cred.accessToken && (cred.expiraEm ?? 0) - Date.now() > 60_000) return cred.accessToken;
    const nova = await dropbox.renovarAcesso(appKey, cred);
    await gravarMeta(db, 'dropbox', nova);
    return nova.accessToken!;
  }

  async function ciclo(): Promise<void> {
    if (!(await lerMeta(db, 'dropbox'))) return mudar({ tipo: 'desconectado' });
    if (await lerMeta(db, 'reconectar')) return mudar({ tipo: 'reconectar' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return mudar({ tipo: 'offline' });

    mudar({ tipo: 'sincronizando' });
    const tinhaPendente = (await lerMeta<boolean>(db, 'pendente')) ?? false;
    // Desmarca já: uma edição feita durante o ciclo volta a marcar e gera outro ciclo.
    await gravarMeta(db, 'pendente', false);
    try {
      let token = await tokenValido();
      let renovou = false;
      for (let tentativa = 1; ; tentativa++) {
        try {
          const baixado = await dropbox.baixar(token);
          const remoto = baixado ? lerArquivo(baixado.texto) : null;
          const local = await gerarInstantaneo(db);
          const resultado = remoto ? mesclar(local, remoto) : local;
          if (remoto) await incorporar(db, resultado);
          if (!remoto || temNovidades(local, remoto)) {
            await dropbox.enviar(token, JSON.stringify(resultado), baixado ? baixado.rev : null);
          }
          break;
        } catch (e) {
          if (e instanceof ErroDropbox && e.tipo === 'autorizacao' && !renovou) {
            renovou = true;
            token = await tokenValido(true);
            tentativa--;
            continue;
          }
          if (e instanceof ErroDropbox && e.tipo === 'conflito' && tentativa < MAX_TENTATIVAS) continue;
          throw e;
        }
      }
      const agora = new Date().toISOString();
      await gravarMeta(db, 'ultimaSincronizacao', agora);
      mudar({ tipo: 'sincronizado', em: agora });
    } catch (e) {
      if (tinhaPendente) await gravarMeta(db, 'pendente', true);
      if (e instanceof ErroDropbox) {
        // 'autorizacao' aqui = recusado mesmo depois de renovar o token (por exemplo, permissões faltando).
        if (e.tipo === 'desconectado' || e.tipo === 'autorizacao') {
          await gravarMeta(db, 'reconectar', true);
          return mudar({ tipo: 'reconectar' });
        }
        if (e.tipo === 'rede') return mudar({ tipo: 'offline' });
        if (e.tipo === 'conflito') return mudar({ tipo: 'erro', mensagem: MSG_CONFLITO });
        if (e.tipo === 'permissao') return mudar({ tipo: 'erro', mensagem: MSG_PERMISSAO });
      }
      if (e instanceof Error && e.name === 'ErroDeArquivo') return mudar({ tipo: 'erro', mensagem: `O arquivo no Dropbox não pôde ser lido. ${e.message}` });
      console.error('Falha na sincronização', e);
      // O detalhe técnico vai junto, para dar para descobrir a causa pela própria tela.
      const detalhe = e instanceof Error && e.message ? ` (${e.message.slice(0, 160)})` : '';
      mudar({ tipo: 'erro', mensagem: `${MSG_GENERICA}${detalhe}` });
    }
  }

  /** Roda o ciclo e repete enquanto houver edições feitas durante ele. */
  async function cicloComRepeticao(): Promise<void> {
    for (let i = 0; i < MAX_CICLOS_SEGUIDOS; i++) {
      await ciclo();
      if (estadoAtual.tipo !== 'sincronizado' || !(await lerMeta<boolean>(db, 'pendente'))) return;
    }
  }

  function sincronizar(): Promise<void> {
    if (!emAndamento) emAndamento = cicloComRepeticao().finally(() => { emAndamento = null; });
    return emAndamento;
  }

  return {
    estado: () => estadoAtual,
    assinar(fn) {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },
    sincronizar,
    informarErro(mensagem) {
      mudar({ tipo: 'erro', mensagem });
    },
    async conectar(cred) {
      await gravarMeta(db, 'dropbox', cred);
      await apagarMeta(db, 'reconectar');
      await sincronizar();
    },
    async desconectar() {
      await emAndamento?.catch(() => undefined);
      // Cancela a autorização no Dropbox, para a próxima conexão receber as permissões atuais.
      const cred = await lerMeta<CredencialDropbox>(db, 'dropbox');
      if (cred?.accessToken && dropbox.revogar) await dropbox.revogar(cred.accessToken).catch(() => undefined);
      await apagarMeta(db, 'dropbox');
      await apagarMeta(db, 'reconectar');
      mudar({ tipo: 'desconectado' });
    },
    iniciarGatilhos() {
      let espera: ReturnType<typeof setTimeout> | undefined;
      let novaTentativa: ReturnType<typeof setTimeout> | undefined;
      const aoMudarEstado = (e: EstadoSync) => {
        clearTimeout(novaTentativa);
        if (e.tipo === 'erro') novaTentativa = setTimeout(() => void sincronizar(), ESPERA_APOS_ERRO);
      };
      ouvintes.add(aoMudarEstado);
      const aoAlterar = () => {
        clearTimeout(espera);
        espera = setTimeout(() => void sincronizar(), ESPERA_APOS_EDICAO);
      };
      const aoVoltarInternet = () => void sincronizar();
      const aoVoltarAoApp = () => { if (document.visibilityState === 'visible') void sincronizar(); };
      window.addEventListener(EVENTO_ALTERADO, aoAlterar);
      window.addEventListener('online', aoVoltarInternet);
      document.addEventListener('visibilitychange', aoVoltarAoApp);
      void sincronizar();
      return () => {
        clearTimeout(espera);
        clearTimeout(novaTentativa);
        ouvintes.delete(aoMudarEstado);
        window.removeEventListener(EVENTO_ALTERADO, aoAlterar);
        window.removeEventListener('online', aoVoltarInternet);
        document.removeEventListener('visibilitychange', aoVoltarAoApp);
      };
    },
  };
}
