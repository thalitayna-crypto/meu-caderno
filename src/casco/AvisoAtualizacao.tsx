import { useRegisterSW } from 'virtual:pwa-register/react';
import { Botao } from '../visual/componentes/Botao';

const UMA_HORA = 60 * 60 * 1000;

/** Quando há uma versão nova publicada, oferece trocar na hora (o app nunca recarrega sozinho). */
export function AvisoAtualizacao() {
  const { needRefresh: [precisaAtualizar], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (!registro) return;
      // Apps instalados ficam abertos por dias: procura versão nova ao voltar para a tela e a cada hora.
      const procurar = () => void registro.update().catch(() => undefined);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') procurar(); });
      setInterval(procurar, UMA_HORA);
    },
  });
  if (!precisaAtualizar) return null;
  return (
    <div className="aviso-atualizacao" role="status">
      <span>Há uma versão nova do app.</span>
      <Botao onClick={() => void updateServiceWorker(true)}>Atualizar agora</Botao>
    </div>
  );
}
