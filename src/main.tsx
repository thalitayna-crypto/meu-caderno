import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/nunito';
import './visual/tokens.css';
import './visual/componentes.css';
import './visual/graficos/graficos.css';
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

montar();
// Na volta do login do Dropbox, termina a conexão; erros aparecem no estado da sincronização.
void concluirConexaoSeHouver(motor, APP_KEY);
