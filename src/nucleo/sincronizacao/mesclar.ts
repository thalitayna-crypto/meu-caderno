import type { Instantaneo, RegistroBase } from '../banco/tipos';

/** Decide qual versão de um registro fica: a mais nova; em empate, a do maior id de aparelho. */
export function vence<T extends RegistroBase>(a: T, b: T): T {
  if (a.atualizadoEm !== b.atualizadoEm) return a.atualizadoEm > b.atualizadoEm ? a : b;
  return a.aparelho >= b.aparelho ? a : b;
}

function porId(regs: RegistroBase[]): Map<string, RegistroBase> {
  return new Map(regs.map((r) => [r.id, r]));
}

/** Junta dois instantâneos registro a registro. Resultado igual em qualquer ordem dos argumentos. */
export function mesclar(local: Instantaneo, remoto: Instantaneo): Instantaneo {
  const nomes = new Set([...Object.keys(local.tabelas), ...Object.keys(remoto.tabelas)]);
  const tabelas: Record<string, RegistroBase[]> = {};
  for (const nome of nomes) {
    const juntos = porId(local.tabelas[nome] ?? []);
    for (const reg of remoto.tabelas[nome] ?? []) {
      const atual = juntos.get(reg.id);
      juntos.set(reg.id, atual ? vence(atual, reg) : reg);
    }
    tabelas[nome] = [...juntos.values()];
  }
  return {
    formato: 'meu-caderno',
    versaoEsquema: Math.max(local.versaoEsquema, remoto.versaoEsquema),
    geradoEm: new Date().toISOString(),
    tabelas,
  };
}

/**
 * Deixa os dados exatamente como na cópia. Tudo é regravado com `agora`, para que a
 * restauração vença na próxima sincronização em vez de ser desfeita pelos outros aparelhos.
 */
export function restaurar(atual: Instantaneo, copia: Instantaneo, agora: string, aparelho: string): Instantaneo {
  const nomes = new Set([...Object.keys(atual.tabelas), ...Object.keys(copia.tabelas)]);
  const tabelas: Record<string, RegistroBase[]> = {};
  for (const nome of nomes) {
    const daCopia = porId(copia.tabelas[nome] ?? []);
    const resultado: RegistroBase[] = [];
    for (const reg of daCopia.values()) {
      const { excluidoEm, ...resto } = reg;
      resultado.push(excluidoEm ? { ...resto, excluidoEm: agora, atualizadoEm: agora, aparelho } : { ...resto, atualizadoEm: agora, aparelho });
    }
    for (const reg of atual.tabelas[nome] ?? []) {
      if (!daCopia.has(reg.id)) resultado.push({ ...reg, excluidoEm: agora, atualizadoEm: agora, aparelho });
    }
    tabelas[nome] = resultado;
  }
  return { formato: 'meu-caderno', versaoEsquema: Math.max(atual.versaoEsquema, copia.versaoEsquema), geradoEm: agora, tabelas };
}
