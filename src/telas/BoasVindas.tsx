import { useEffect } from 'react';
import { useApp } from '../estado';
import { gravarMeta } from '../nucleo/banco/banco';
import { iniciarConexao } from '../nucleo/sincronizacao/conexao';
import { APP_KEY } from '../servicos';
import { Botao } from '../visual/componentes/Botao';
import { Droide } from '../visual/componentes/Droide';

/** Primeira abertura: como instalar e, se quiser, conectar o Dropbox. */
export function BoasVindas() {
  const { db, motor } = useApp();

  useEffect(() => {
    // Pede ao navegador para não apagar os dados quando faltar espaço.
    void navigator.storage?.persist?.();
  }, []);

  const concluir = () => gravarMeta(db, 'boasVindasVista', true);
  const conectar = async () => {
    await concluir();
    await iniciarConexao(APP_KEY);
  };

  return (
    <main className="boas-vindas">
      <div className="boas-vindas-cartao">
        <Droide tamanho={104} humor="feliz" />
        <h1 className="titulo titulo-solto">Thali's Life</h1>
        <p className="boas-vindas-lema">Sua vida inteira, num lugar só.</p>

        <div className="boas-vindas-passos">
          <h2 className="titulo titulo-secao">Instale na tela de início</h2>
          <p><b>iPhone e iPad (Safari):</b> toque em Compartilhar e depois em Adicionar à Tela de Início.</p>
          <p><b>Android e computador (Chrome ou Edge):</b> abra o menu do navegador e escolha Instalar app.</p>
          <p className="nota">Instalado, o app abre sem internet e seus dados ficam protegidos.</p>
        </div>

        {motor && (
          <div className="boas-vindas-passos">
            <h2 className="titulo titulo-secao">Use em mais de um aparelho</h2>
            <p>Conecte sua conta do Dropbox e tudo o que você registrar aparece nos outros aparelhos conectados.</p>
          </div>
        )}

        <div className="acoes">
          {motor && <Botao onClick={() => void conectar()}>Conectar Dropbox</Botao>}
          <Botao variante={motor ? 'secundario' : 'principal'} onClick={() => void concluir()}>{motor ? 'Agora não' : 'Começar'}</Botao>
        </div>
      </div>
    </main>
  );
}
