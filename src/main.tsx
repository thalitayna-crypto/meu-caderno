import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/nunito';
import './visual/tokens.css';
import './visual/componentes.css';
import './casco/casco.css';
import './telas/telas.css';
import App from './App';
import { AvisoAtualizacao } from './casco/AvisoAtualizacao';
import { concluirConexaoSeHouver } from './nucleo/sincronizacao/conexao';
import { APP_KEY, motor } from './servicos';

function montar() {
  createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
      <App />
      <AvisoAtualizacao />
    </StrictMode>,
  );
}

// Na volta do login do Dropbox, termina a conexão antes de mostrar o app.
concluirConexaoSeHouver(motor, APP_KEY)
  .catch((e) => console.error('Falha ao concluir a conexão com o Dropbox', e))
  .finally(montar);
