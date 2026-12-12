import { useRegisterSW } from 'virtual:pwa-register/react';
import { Botao } from '../visual/componentes/Botao';

/** Quando há uma versão nova publicada, oferece trocar na hora (o app nunca recarrega sozinho). */
export function AvisoAtualizacao() {
  const { needRefresh: [precisaAtualizar], updateServiceWorker } = useRegisterSW();
  if (!precisaAtualizar) return null;
  return (
    <div className="aviso-atualizacao" role="status">
      <span>Há uma versão nova do app.</span>
      <Botao onClick={() => void updateServiceWorker(true)}>Atualizar agora</Botao>
    </div>
  );
}
