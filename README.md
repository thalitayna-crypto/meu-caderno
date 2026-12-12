# Meu Caderno

Organizador pessoal para finanças, faculdade, trabalho, vida acadêmica, estudos, saúde e calendário, num lugar só.

- **App web instalável (PWA):** funciona no computador, no celular e no iPad, inclusive sem internet.
- **Seus dados ficam com você:** guardados no próprio aparelho e, se você quiser, sincronizados por um arquivo na **sua** conta do Dropbox.
- **Custo zero:** não usa servidor próprio, API paga nem inteligência artificial paga. Hospedado de graça no GitHub Pages.

> **Etapa atual: Fundação.** Já funcionam a tela Hoje, as Configurações, o backup e a sincronização. As áreas Finanças, Calendário, Faculdade, Trabalho, Vida acadêmica, Estudos, Saúde e Relatórios chegam nas próximas etapas, nessa ordem.

---

## Rodar no computador

Você precisa do [Node.js](https://nodejs.org/) 24 ou mais novo.

```bash
npm install       # baixa as dependências (só na primeira vez)
npm run dev       # abre em http://localhost:5173/
npm test          # roda todos os testes
npm run lint      # confere os tipos do TypeScript
npm run build     # gera a versão de publicação na pasta dist/
npm run preview   # serve a pasta dist/ para testar como no site publicado
```

## Publicar no GitHub Pages

1. Crie um repositório **público** no GitHub (o Pages gratuito exige repositório público) e envie este código para a branch `main`.
2. No repositório, abra **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
3. A cada envio para `main`, o workflow `.github/workflows/publicar.yml` roda os testes e, se tudo passar, publica o app em `https://<seu-usuario>.github.io/<nome-do-repositorio>/`.
4. Acompanhe na aba **Actions**. Se algum teste falhar, nada é publicado e a versão anterior continua no ar.

## Ligar a sincronização com o Dropbox

Sem esta parte o app funciona normalmente, só que cada aparelho guarda os próprios dados. Para ligar a sincronização, você cria um "app" gratuito no Dropbox. Ele dá ao Meu Caderno acesso a **uma única pasta** da sua conta, e nada mais.

1. Entre em <https://www.dropbox.com/developers/apps> com a sua conta do Dropbox e clique em **Create app**.
2. Em *Choose an API*, escolha **Scoped access**.
3. Em *Choose the type of access you need*, escolha **App folder**.
4. Dê um nome, por exemplo `meu-caderno-<seu-nome>` (precisa ser único no Dropbox), e clique em **Create app**.
5. Abra a aba **Permissions**, marque **files.content.read** e **files.content.write** e clique em **Submit** no fim da página.
6. Volte para a aba **Settings**. Em **OAuth 2 → Redirect URIs**, adicione os dois endereços, um de cada vez, clicando em **Add**:
   - `http://localhost:5173/` (para usar no computador com `npm run dev`)
   - `https://<seu-usuario>.github.io/<nome-do-repositorio>/` (o endereço publicado, **com a barra no fim**)
7. Ainda em **Settings**, copie a **App key**. Ela é pública e pode aparecer no site; **não** use o *App secret*, que o Meu Caderno não precisa.
8. Coloque a App key em dois lugares:
   - **No computador:** copie `.env.example` para `.env.local` e preencha `VITE_DROPBOX_APP_KEY=<sua App key>`. Esse arquivo não vai para o GitHub.
   - **No GitHub:** abra **Settings → Secrets and variables → Actions → aba Variables → New repository variable**, com o nome `DROPBOX_APP_KEY` e o valor da App key. Depois, rode o workflow de novo (aba **Actions → Testar e publicar → Run workflow**) ou envie qualquer mudança.
9. No app, abra **Configurações → Sincronização → Conectar Dropbox** e autorize. Repita em cada aparelho.

Os dados ficam no arquivo `Aplicativos/<nome do app>/dados.json` do seu Dropbox.

O app nasce em *development mode* no Dropbox, o que permite até 500 contas conectadas. Para uso pessoal, isso basta e não é preciso pedir *production*.

**Se as permissões foram marcadas depois de conectar:** o acesso antigo não as recebe. Desconecte e conecte de novo em Configurações.

**Se aparecer "Conecte o Dropbox de novo":** o acesso foi revogado (por exemplo, pela página de apps conectados do Dropbox). Nada do que está no aparelho se perde. Basta conectar de novo em Configurações.

## Instalar no celular e no iPad

- **iPhone e iPad (Safari):** abra o endereço do app, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o endereço e toque em **Instalar app**, no aviso ou no menu ⋮.
- **Computador (Chrome ou Edge):** use o ícone de instalar na barra de endereço.

Instalado, o app abre sem internet. No iPhone e no iPad, instalar também protege os dados contra a limpeza automática do Safari.

Quando houver uma versão nova publicada, o app mostra **"Há uma versão nova do app."** com o botão **Atualizar agora**.

## Backup e restauração

Em **Configurações → Backup**:

- **Exportar dados** baixa um arquivo `meu-caderno-AAAA-MM-DD-HHMM.json` com tudo.
- **Importar backup** lê um desses arquivos, mostra quantos registros vão ser adicionados, atualizados e excluídos, e oferece dois caminhos:
  - **Juntar com meus dados:** mantém o que está no aparelho e traz o que falta do backup. Se o mesmo registro existe nos dois, fica a versão editada por último.
  - **Voltar para esta cópia:** deixa tudo exatamente como estava no backup, inclusive nos outros aparelhos sincronizados. Antes disso, o app baixa automaticamente uma cópia dos dados atuais, para você poder desfazer.

## Como o código está organizado

```
src/
  nucleo/              lógica sem interface, toda testada
    dinheiro.ts        valores em centavos inteiros e formato R$ 1.234,56
    datas.ts           dia de hoje (fuso de São Paulo), semana, saudação, formatos
    agenda.ts          contrato ItemDeAgenda: como cada área mostra itens no calendário
    banco/             banco local (IndexedDB via Dexie), repositório genérico, preferências
    sincronizacao/     mesclagem, backup, cliente Dropbox, motor de sincronização
  visual/              cores, fontes e componentes da identidade (caracol, cartão, semana)
  casco/               menu lateral, barra do celular, aviso de atualização
  telas/               Hoje, Configurações, Boas-vindas e áreas futuras
  modulos/<nome>/      (próximas etapas) cada área do app
tests/                 espelha src/
docs/                  briefing, design aprovado, mockups e planos de cada etapa
```

### Regras que todo módulo segue

- **Dinheiro sempre em centavos inteiros.** Use `paraCentavos` e `formatarReais`; nunca guarde 12.5.
- **Datas sem horário em `AAAA-MM-DD`**, tratadas pelas funções de `datas.ts`.
- **Todo registro estende `RegistroBase`** (`id`, `criadoEm`, `atualizadoEm`, `excluidoEm?`, `aparelho`) e é lido e gravado só pelo `criarRepositorio`. Excluir marca uma lápide; é assim que a exclusão chega aos outros aparelhos.

### Como adicionar um módulo (exemplo: Finanças)

1. **Tabela nova:** em `src/nucleo/banco/banco.ts`, adicione um `this.version(2).stores({...})` com **todas** as tabelas anteriores mais as novas (por exemplo `transacoes: 'id, atualizadoEm, data'`). Nunca altere uma `version` que já foi publicada.
2. **Sincronização:** acrescente o nome da tabela em `TABELAS_SINCRONIZAVEIS`. Com isso ela entra no Dropbox e no backup.
3. **Calendário:** se a área tem datas, chame `registrarFonte({ modulo: 'financas', itens: (inicio, fim) => ... })` devolvendo `ItemDeAgenda`. A tela Hoje e o Calendário passam a mostrar esses itens.
4. **Telas** em `src/modulos/financas/`, ligadas à rota da área em `src/App.tsx` (no lugar de `AreaEmBreve`).
5. **Testes** em `tests/modulos/financas/`. O `npm test` precisa passar antes de publicar.
