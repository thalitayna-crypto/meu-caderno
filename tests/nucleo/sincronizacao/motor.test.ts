import { criarBanco, lerMeta, type Banco } from '../../../src/nucleo/banco/banco';
import { criarRepositorio } from '../../../src/nucleo/banco/repositorio';
import { lerPreferencias, salvarPreferencias } from '../../../src/nucleo/banco/preferencias';
import type { RegistroBase } from '../../../src/nucleo/banco/tipos';
import { ErroDropbox, type CredencialDropbox, type TipoErroDropbox } from '../../../src/nucleo/sincronizacao/dropbox';
import { criarMotor, type PortaDropbox } from '../../../src/nucleo/sincronizacao/motor';
import { lerArquivo } from '../../../src/nucleo/sincronizacao/instantaneo';

interface Nota extends RegistroBase { texto: string }

/** Dropbox em memória: guarda um arquivo e recusa envios com revisão desatualizada. */
function dropboxFalso() {
  const s = {
    texto: null as string | null,
    rev: 0,
    revogado: false,
    falhasEnvio: [] as TipoErroDropbox[],
    antesDeEnviar: undefined as undefined | (() => Promise<void>),
    chamadas: { baixar: 0, enviar: 0, renovar: 0 },
  };
  const porta: PortaDropbox = {
    async baixar() {
      s.chamadas.baixar++;
      return s.texto === null ? null : { texto: s.texto, rev: String(s.rev) };
    },
    async enviar(_token, texto, rev) {
      s.chamadas.enviar++;
      const antes = s.antesDeEnviar;
      s.antesDeEnviar = undefined;
      await antes?.();
      const falha = s.falhasEnvio.shift();
      if (falha) throw new ErroDropbox(falha, falha);
      const atual = s.texto === null ? null : String(s.rev);
      if (rev !== atual) throw new ErroDropbox('conflito', 'path/conflict');
      s.texto = texto;
      s.rev++;
      return { rev: String(s.rev) };
    },
    async renovarAcesso(_appKey, cred) {
      s.chamadas.renovar++;
      if (s.revogado) throw new ErroDropbox('desconectado', 'invalid_grant');
      return { ...cred, accessToken: 'novo', expiraEm: Date.now() + 4 * 3600_000 };
    },
  };
  return { s, porta };
}

const credValida: CredencialDropbox = { refreshToken: 'r', accessToken: 'a', expiraEm: Date.now() + 3600_000 };
let n = 0;
const novoBanco = (): Banco => criarBanco(`motor-${++n}`);

test('primeira sincronização sem arquivo remoto cria o arquivo', async () => {
  const db = novoBanco();
  const { s, porta } = dropboxFalso();
  await salvarPreferencias(db, { nome: 'Ana' });
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  expect(motor.estado().tipo).toBe('sincronizado');
  expect(lerArquivo(s.texto!).tabelas.preferencias[0]).toMatchObject({ nome: 'Ana' });
  expect(await lerMeta(db, 'pendente')).toBe(false);
});

test('sem credencial fica desconectado', async () => {
  const { porta } = dropboxFalso();
  const motor = criarMotor(novoBanco(), porta, 'chave');
  await motor.sincronizar();
  expect(motor.estado().tipo).toBe('desconectado');
});

test('uma mudança feita no aparelho A chega ao aparelho B', async () => {
  const { porta } = dropboxFalso();
  const a = novoBanco();
  const b = novoBanco();
  const motorA = criarMotor(a, porta, 'chave');
  const motorB = criarMotor(b, porta, 'chave');
  await motorA.conectar(credValida);
  await motorB.conectar(credValida);
  await salvarPreferencias(a, { nome: 'Carla', primeiroDia: 'domingo' });
  await motorA.sincronizar();
  await motorB.sincronizar();
  expect(await lerPreferencias(b)).toMatchObject({ nome: 'Carla', primeiroDia: 'domingo' });
});

test('conflito: baixa de novo e junta os dois lados', async () => {
  const { s, porta } = dropboxFalso();
  const a = novoBanco();
  const outro = novoBanco();
  const motorA = criarMotor(a, porta, 'chave');
  const motorOutro = criarMotor(outro, porta, 'chave');
  await motorA.conectar(credValida);
  await motorOutro.conectar(credValida);
  await criarRepositorio<Nota>(a, 'preferencias').criar({ texto: 'de A' });
  await criarRepositorio<Nota>(outro, 'preferencias').criar({ texto: 'do outro' });
  // Depois que A baixa o arquivo e antes de A enviar, o outro aparelho envia primeiro.
  s.antesDeEnviar = async () => { await motorOutro.sincronizar(); };
  const revAntes = s.rev;
  await motorA.sincronizar();
  expect(s.rev).toBe(revAntes + 2);
  const textos = lerArquivo(s.texto!).tabelas.preferencias.map((r) => (r as Nota).texto).sort();
  expect(textos).toEqual(['de A', 'do outro']);
  expect((await criarRepositorio<Nota>(a, 'preferencias').listar()).map((r) => r.texto).sort()).toEqual(['de A', 'do outro']);
});

test('três conflitos seguidos viram erro com mensagem clara', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  await salvarPreferencias(db, { nome: 'X' });
  s.falhasEnvio = ['conflito', 'conflito', 'conflito'];
  await motor.sincronizar();
  expect(motor.estado()).toEqual({ tipo: 'erro', mensagem: 'Outro aparelho está sincronizando agora. Tentaremos de novo em instantes.' });
  expect(await lerMeta(db, 'pendente')).toBe(true);
});

test('internet cai depois de baixar: nada se perde e a próxima sincronização termina', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  await salvarPreferencias(db, { nome: 'Dani' });
  s.falhasEnvio = ['rede'];
  await motor.sincronizar();
  expect(motor.estado().tipo).toBe('offline');
  expect(await lerMeta(db, 'pendente')).toBe(true);
  expect((await lerPreferencias(db)).nome).toBe('Dani');
  await motor.sincronizar();
  expect(motor.estado().tipo).toBe('sincronizado');
  expect(lerArquivo(s.texto!).tabelas.preferencias[0]).toMatchObject({ nome: 'Dani' });
});

test('acesso revogado: pede para reconectar, não mexe nos dados e não insiste', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await salvarPreferencias(db, { nome: 'Eva' });
  s.revogado = true;
  await motor.conectar({ refreshToken: 'r', accessToken: 'velho', expiraEm: Date.now() - 1000 });
  expect(motor.estado().tipo).toBe('reconectar');
  expect(s.chamadas.baixar).toBe(0);
  await motor.sincronizar();
  expect(s.chamadas.renovar).toBe(1);
  expect((await lerPreferencias(db)).nome).toBe('Eva');
  expect(await lerMeta(db, 'pendente')).toBe(true);
});

test('token expirado no meio é renovado uma vez e a sincronização segue', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  await salvarPreferencias(db, { nome: 'Flor' });
  s.falhasEnvio = ['autorizacao'];
  await motor.sincronizar();
  expect(s.chamadas.renovar).toBe(1);
  expect(motor.estado().tipo).toBe('sincronizado');
});

test('chamadas simultâneas reaproveitam a mesma sincronização', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  const antes = s.chamadas.baixar;
  await Promise.all([motor.sincronizar(), motor.sincronizar()]);
  expect(s.chamadas.baixar).toBe(antes + 1);
});

test('sem mudanças locais não envia nada', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  await salvarPreferencias(db, { nome: 'G' });
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  const envios = s.chamadas.enviar;
  await motor.sincronizar();
  expect(s.chamadas.enviar).toBe(envios);
});

test('várias edições em sequência geram uma única sincronização 5 s depois da última', async () => {
  const { s, porta } = dropboxFalso();
  const db = novoBanco();
  const motor = criarMotor(db, porta, 'chave');
  await motor.conectar(credValida);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const parar = motor.iniciarGatilhos();
    await motor.sincronizar(); // espera a sincronização imediata dos gatilhos
    const base = s.chamadas.baixar;
    for (let i = 0; i < 3; i++) {
      window.dispatchEvent(new Event('meu-caderno:alterado'));
      await vi.advanceTimersByTimeAsync(300);
    }
    await vi.advanceTimersByTimeAsync(4000);
    expect(s.chamadas.baixar).toBe(base);
    await vi.advanceTimersByTimeAsync(1100);
    await vi.waitUntil(() => s.chamadas.baixar === base + 1);
    parar();
  } finally {
    vi.useRealTimers();
  }
});
