import type { EstadoSync } from '../nucleo/sincronizacao/motor';

/** Frase curta sobre a sincronização, mostrada no rodapé e em Configurações. */
export function textoDoEstado(e: EstadoSync): string {
  switch (e.tipo) {
    case 'desconectado': return 'Conecte o Dropbox para sincronizar';
    case 'sincronizando': return 'Sincronizando…';
    case 'sincronizado': {
      const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(e.em));
      return `Sincronizado às ${hora}`;
    }
    case 'offline': return 'Sem internet, as mudanças ficam guardadas';
    case 'reconectar': return 'Conecte o Dropbox de novo para continuar sincronizando';
    case 'erro': return e.mensagem;
  }
}
