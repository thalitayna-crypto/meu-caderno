# Fundação do aplicativo: documento de design

Data: 12/12/2026. Status: rascunho para aprovação.

Este documento descreve a **primeira etapa** de um organizador pessoal de vida. A Fundação ainda não inclui
nenhum módulo de conteúdo (finanças, faculdade etc.). Ela entrega a estrutura onde todos eles vão morar:
o aplicativo instalável, o visual, o armazenamento, a sincronização entre aparelhos, o backup e a publicação.

## 1. Intenção e porquê

O objetivo é reunir num único lugar confiável oito áreas da vida que hoje ficam espalhadas: finanças, faculdade,
trabalho, vida acadêmica, estudos pessoais, saúde, calendário e relatórios. O app será aberto todos os dias
no iPad, no celular e no computador.

Requisitos do briefing que guiam tudo:

- **Um projeto de verdade**, com código num repositório GitHub, que funcione e evolua sem depender do Claude.
- **Custo zero**: sem APIs pagas, sem mensalidades, sem servidor próprio pago, sem IA paga e sem integração bancária paga.
- **Construção por etapas**: cada módulo funcionando antes do próximo.
- **Visual**: moderno, elegante, feminino, calmo e organizado. Nada de interface genérica ou poluída.
- **Funcionalidade real**: nenhum botão decorativo, dados que sobrevivem ao fechar o app, testes nas regras de negócio.

Ordem das etapas (aprovada): **Fundação** → Financeiro → Calendário → Faculdade → Trabalho → Vida acadêmica →
Estudos pessoais → Saúde → Relatórios.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos da Fundação**

1. App web instalável (PWA) que funciona offline no iPad/iPhone (Safari), no Android e no computador (Chrome/Edge).
2. Publicação gratuita no GitHub Pages, atualizada automaticamente a cada mudança no repositório.
3. Banco de dados local no aparelho, com uma camada de dados reutilizável por todos os módulos futuros.
4. Sincronização automática entre aparelhos por um arquivo privado no Dropbox pessoal de quem usa o app.
5. Backup manual: exportar e importar todos os dados num arquivo.
6. Sistema visual completo (cores, fontes, componentes, mascote) já aplicado ao "casco" do app.
7. Navegação para as nove áreas, a tela **Hoje** e a tela **Configurações**.
8. Contrato de "itens com data", para que qualquer módulo futuro apareça no calendário sem duplicar registros.
9. Testes automáticos rodando no GitHub a cada envio de código.

**Não-objetivos (ficam para as próximas etapas)**

- Qualquer funcionalidade dos módulos: lançamentos, cartões, disciplinas, eventos etc.
- Integração com o Google Agenda (lembretes) e o login Google que ela exige: entram na etapa do Calendário.
- Importação de RSS/iCalendar (etapa Vida acadêmica).
- Várias pessoas usando o mesmo app. É um app de uso pessoal, para uma pessoa só.

**Anti-objetivos (fariam a etapa fracassar mesmo funcionando)**

- Telas vazias com botões que não fazem nada. Nas áreas ainda não construídas, a tela deve dizer com honestidade que a área chega numa próxima etapa, sem botões falsos.
- Depender de qualquer serviço que cobre ou que possa começar a cobrar para o app continuar funcionando.
- Perder dados: uma sincronização que sobrescreve silenciosamente o trabalho feito em outro aparelho.
- Visual genérico de "painel SaaS". A identidade aprovada (seção 6) é obrigatória.
- Código que só o Claude consegue compilar ou publicar.

## 3. Restrições

- **Hospedagem**: GitHub Pages (gratuito). No plano gratuito do GitHub, o repositório precisa ser **público** para usar o Pages. O código fica visível; **os dados nunca vão para o repositório**.
- **App Store descartada**: um app nativo para iOS exige a conta de desenvolvedor Apple (US$ 99/ano).
- **Sem servidor**: toda a lógica roda no navegador. Por isso, um PWA não consegue disparar lembretes com o app fechado (os lembretes virão pelo Google Agenda, na etapa do Calendário).
- **Dropbox**: a sincronização usa a API do Dropbox, gratuita, com uma conta gratuita (2 GB). Exige criar um app no Dropbox App Console, uma única vez. Ele pode ficar no modo de desenvolvimento, que basta para uso pessoal.
- **Por que não o Google Drive**: sem servidor, o Google só libera o acesso por cerca de 1 hora. Renovar exige um toque na tela, e no iPad e no iPhone, com o app instalado, a janela de login é pouco confiável. O Dropbox permite que um app sem servidor fique conectado de forma permanente (fluxo PKCE com renovação), então a sincronização é automática. Decisão tomada em 12/12/2026.
- **Safari/iOS**: dados de sites não instalados podem ser apagados pelo sistema depois de dias sem uso. O app deve pedir armazenamento persistente (`navigator.storage.persist()`) e orientar a instalação na tela de início. A cópia no Dropbox é a rede de segurança.
- **Idioma**: interface toda em português do Brasil; datas e valores no formato brasileiro (`12/12/2026`, `R$ 1.234,56`).

## 4. Abordagens consideradas

### 4.1 Plataforma

| Abordagem | Prós | Contras | Decisão |
|---|---|---|---|
| App nativo (App Store / Play Store) | Notificações nativas, integração total | US$ 99/ano na Apple; dois códigos ou framework híbrido | Descartada (custo) |
| **PWA instalável** | Um código só para iPad, celular e computador; gratuito; instala pela tela de início; funciona offline | Sem lembretes com o app fechado; limitações do Safari | **Escolhida** |
| Programa de computador (Electron/Tauri) | Arquivo local robusto | Não roda no iPad nem no celular | Descartada |

### 4.2 Sincronização

| Abordagem | Prós | Contras | Decisão |
|---|---|---|---|
| A. Arquivo privado no Google Drive pessoal | Custo zero, dados privados | Sem servidor, o acesso expira a cada hora e exige um toque para renovar | Escolhida no início; trocada pela A2 |
| **A2. Arquivo privado no Dropbox pessoal** | Custo zero, dados privados, funciona offline, conexão permanente sem servidor | Uma conta Dropbox a mais; configuração única no App Console | **Escolhida** |
| B. Banco online gratuito (Supabase/Firebase) | Sincronização mais simples | Depende do plano grátis de terceiros (o Supabase pausa projetos parados há uma semana); regras podem mudar | Descartada |
| C. Sem sincronização, só exportar/importar | Muito simples | Bases diferentes em cada aparelho | Descartada (mas exportar/importar fica como backup) |

## 5. Decisões técnicas

Escolhas feitas pelo Claude e apresentadas na conversa de design, sem objeção:

- **Linguagem e base**: TypeScript + React, empacotados com Vite. PWA com service worker (ex.: `vite-plugin-pwa`) para funcionar offline e se atualizar sozinho.
- **Banco local**: IndexedDB por meio da biblioteca Dexie.
- **Testes**: Vitest para regras e camada de dados. Os testes de banco usam um IndexedDB simulado (ex.: `fake-indexeddb`).
- **GitHub Actions**: a cada envio, o GitHub instala, roda os testes, compila e, se tudo passar na branch principal, publica no Pages. Nenhuma etapa depende do Claude.
- **Dinheiro**: sempre em **centavos inteiros** (`number` inteiro), nunca em ponto flutuante. Formatação só na exibição. A Fundação já entrega os utilitários de dinheiro, com testes.
- **Identificadores**: todo registro tem um `id` UUID v4 gerado no aparelho (`crypto.randomUUID()`).
- **Datas**: armazenadas em ISO 8601. Datas sem horário (prazos, vencimentos) ficam como `AAAA-MM-DD`, para não "pularem" de dia por fuso horário. Momentos com horário ficam em UTC com fuso local na exibição (America/Sao_Paulo por padrão).

### 5.1 Modelo base de dados

Todos os registros de todos os módulos estendem um formato comum:

```ts
interface RegistroBase {
  id: string;            // UUID v4
  criadoEm: string;      // ISO 8601
  atualizadoEm: string;  // ISO 8601, muda a cada edição
  excluidoEm?: string;   // exclusão "suave": o registro vira lápide para sincronizar a exclusão
  aparelho: string;      // id do aparelho que fez a última edição
}
```

- **Exclusão suave**: excluir marca `excluidoEm`, para a exclusão chegar aos outros aparelhos. As telas nunca mostram registros excluídos. Lápides com mais de 90 dias podem ser removidas de vez depois que todos os aparelhos sincronizaram (detalhe para o construtor).
- **Repositório genérico**: uma camada que oferece criar, ler, listar, atualizar e excluir para qualquer tabela, preenchendo esses campos sozinha. Os módulos usam essa camada, nunca o Dexie diretamente.
- **Versionamento do banco**: cada etapa adiciona tabelas por migração numerada do Dexie. Nenhuma etapa apaga dados das anteriores.
- **Relações**: por `id` (ex.: uma despesa planejada guarda `eventoId`). Nunca copiar dados de outro registro.

### 5.2 Contrato de "itens com data" (para o calendário)

Para cumprir "um registro criado em qualquer módulo aparece no calendário sem duplicar", cada módulo registra
uma **fonte de agenda**: uma função que, dado um intervalo de datas, devolve itens derivados dos seus próprios registros:

```ts
interface ItemDeAgenda {
  chave: string;        // ex.: "faculdade:trabalho:<id>:prazo", estável
  modulo: Modulo;       // define cor e filtro
  titulo: string;
  inicio: string;       // data ou data-hora
  fim?: string;
  diaInteiro: boolean;
  origem: { tabela: string; id: string }; // para abrir o registro original
}
```

O calendário apenas **lê** essas fontes. Não existe cópia dos prazos numa tabela própria, então editar um prazo na faculdade
muda o calendário na hora. Os compromissos avulsos criados no próprio calendário terão tabela própria, na etapa do Calendário.
Na Fundação, o contrato e o registro de fontes existem e são testados com uma fonte de exemplo usada só nos testes.

### 5.3 Sincronização com o Dropbox

- **App no Dropbox**: tipo "Scoped access" com acesso **App folder**. O app só enxerga a própria pasta (`Aplicativos/<nome do app>`) e mais nada do Dropbox. Permissões: `files.content.read` e `files.content.write`.
- **Login**: OAuth 2 com **PKCE** no navegador, com `token_access_type=offline`. A autorização é feita uma vez por aparelho e gera um token de renovação, guardado no banco local daquele aparelho. A renovação acontece em silêncio, sem servidor e **sem segredo do app**. A chave do app (*app key*) não é segredo e fica numa variável de configuração do build. Nenhum segredo vai para o repositório.
- **Arquivo**: um único arquivo JSON na pasta do app (ex.: `/dados.json`) com todos os registros de todas as tabelas, incluindo lápides, mais a versão do esquema.
- **Ciclo de sincronização**: baixar o arquivo, mesclar com o banco local, salvar o resultado localmente e enviar o arquivo mesclado de volta.
- **Regra de mesclagem**: por registro (`id`), vence o maior `atualizadoEm`. Em empate, vence o maior id de `aparelho`, para o resultado ser determinístico. Uma lápide mais nova vence uma edição mais antiga.
- **Quando sincroniza**: ao abrir o app, ao voltar a ficar online, alguns segundos depois de uma edição e no botão "Sincronizar agora". Sem internet, o app segue normal e acumula as mudanças.
- **Relógios**: se o relógio de um aparelho estiver adiantado, ele "ganharia" sempre. O construtor deve proteger contra isso. Por exemplo, ao editar, `atualizadoEm` nunca é menor que o maior `atualizadoEm` já visto naquele registro mais 1 ms.
- **Concorrência**: o envio usa a revisão do arquivo (`rev`) baixado, no modo "atualizar somente se ainda for esta revisão". Se outro aparelho enviou no meio do caminho, o Dropbox recusa. O app então baixa de novo, mescla e tenta outra vez. Um envio nunca apaga registros que só existiam no arquivo remoto.
- **Estado visível**: discreto no rodapé do menu ("Sincronizado às 09:12", "Sem internet, as mudanças ficam guardadas", "Conecte o Dropbox para sincronizar"). Erros dizem o que aconteceu e o que fazer.
- **Sem Dropbox**: o app funciona 100% sem ele, só não sincroniza. Se o acesso for revogado, o app avisa e pede para conectar de novo, sem perder as mudanças locais.
- **Testes obrigatórios**: mesclagem (edição × edição, edição × exclusão, registro novo dos dois lados, empate), proteção de relógio e ida e volta exportar → importar sem perda.

### 5.4 Backup

- **Exportar** gera um arquivo `.json` com tudo (mesmo formato do arquivo do Dropbox) e baixa no aparelho.
- **Importar** oferece dois modos. *(Escolha do Claude após a revisão.)* Nos dois, o app mostra antes quantos registros vão ser adicionados, atualizados e excluídos e pede confirmação.
  - **Juntar**: mescla com as mesmas regras da sincronização. Serve para trazer dados de outro aparelho. Não desfaz exclusões feitas depois do backup, e a tela diz isso.
  - **Voltar para esta cópia**: deixa os dados exatamente como estavam no backup. Cada registro do backup é regravado com `atualizadoEm` = agora (inclusive os que tinham sido excluídos depois, que voltam a existir). Registros que não existem no backup viram lápide com a data de agora. Assim a restauração vence na próxima sincronização e chega aos outros aparelhos em vez de ser desfeita. Antes de restaurar, o app exporta automaticamente uma cópia do estado atual.

### 5.5 Dados reais da Fundação

Para que a Fundação tenha dados de verdade para salvar, sincronizar e restaurar, sem nenhum botão falso, ela entrega a
tabela **Preferências**, sincronizada como qualquer outra. *(Escolha do Claude após a revisão.)* Os campos são:

- **Nome para a saudação** (opcional): "Bom dia, Ana!". Sem nome, fica só "Bom dia!".
- **Primeiro dia da semana**: segunda ou domingo. Define a faixa da semana com o rastro.
- **Áreas visíveis no menu**: esconder ou mostrar cada uma das nove áreas.

Os critérios de pronto (seção 9) são verificados com essas preferências no app publicado.

## 6. Identidade visual (aprovada)

Mockups de referência no repositório: `docs/design/mockups/painel-h-referencia.html` (painel completo, variação H) e
`docs/design/mockups/saudacao-cartao-final.html` (cabeçalho final, versão "Depois"). A análise das inspirações e o histórico
das decisões estão em `docs/design/inspiracoes.md`.

### 6.1 Paleta "morango com chocolate"

| Nome | Hex | Uso |
|---|---|---|
| Vinho | `#7A1F3D` | Ações principais, item ativo do menu, dia de hoje, títulos de destaque, horários |
| Cacau | `#5B3A33` | Texto principal (substitui o preto) |
| Cacau claro | `#8A6870` | Texto secundário |
| Morango | `#F2A3B8` | Molduras, rastro futuro, xadrez do cartão |
| Rosinha | `#FCE6EC` | Menu lateral, botões secundários, realces |
| Leite de morango | `#FFF6F7` | Fundo das telas |
| Manteiga | `#FFE2A0` | Corpo do caracol e toques quentes pontuais |

Cada área tem **uma** cor, usada só em marcadores pequenos (bolinha do menu, etiqueta, bolinha do dia, prazo):
Finanças `#E46F8E`, Calendário `#7A1F3D`, Faculdade `#F2A3B8`, Trabalho `#E8B64C`, Vida acadêmica `#A88BD0`,
Estudos `#8DB38A`, Saúde `#EE9873`, Relatórios `#BFA79B`. As etiquetas usam versões bem claras dessas cores com texto cacau.
Texto sobre fundo deve atender ao contraste WCAG AA.

### 6.2 Tipografia (Google Fonts)

- **Fraunces** com eixo `SOFT` 100 (serifa macia e arredondada) para a saudação e os títulos de seção.
  `WONK` 1 em tamanhos grandes, 0 em títulos de cartão.
- **Nunito** para todo o resto: texto, números, botões, valores em dinheiro (números tabulares).
- Sem letra cursiva. Sem caixa alta em rótulos.
- As fontes devem ser **incluídas no próprio app** (arquivos locais, ex.: via Fontsource), para funcionarem offline e não dependerem do Google em tempo de execução.

### 6.3 Formas e componentes

- Cantos arredondados de 26px em cartões; formato pílula em tudo que é clicável (botões, filtros, etiquetas, itens do menu).
- **Cartão de saudação**: etiqueta pequena com borda xadrez rosa fina (cerca de 6px), levemente inclinada (cerca de −1,2°), com um laço vinho no canto superior esquerdo, envolvendo só a saudação ("Bom dia!", "Boa tarde!", "Boa noite!", conforme o horário). Logo abaixo vem uma frase: data em negrito vinho seguida do resumo do dia.
- **Semana como rastro do caracol**: sete dias em pílulas. O dia de hoje fica preenchido em vinho, e os dias passados ficam esmaecidos. Bolinhas nas cores das áreas mostram quantos compromissos há em cada dia. Abaixo, uma linha ondulada: contínua em vinho até hoje, pontilhada em rosa depois, com o caracol parado no dia de hoje. Na Fundação ainda não há compromissos, então as bolinhas ficam vazias, mas o componente já lê o contrato da seção 5.2.
- **Cartão "Agenda de hoje"**: moldura dupla rosa com cantos arredondados, levemente inclinada. Na Fundação, mostra o estado vazio com o caracol.
- **Menu**: lateral rosinha no computador e no iPad deitado; no celular, uma barra inferior com Hoje, Calendário, Finanças e Faculdade, mais um botão "Mais" para as outras áreas e as Configurações (escolha do Claude, pode ser ajustada).

### 6.4 Mascote: o caracol

Um caracol com concha rosa em espiral, corpo manteiga, contorno vinho e bochecha rosada. Ele leva a casa nas costas,
como o app leva a vida inteira num lugar só. Aparece **só** na marca, nas telas vazias, na tela de boas-vindas e no rastro
da semana. Nunca no meio dos dados.

### 6.5 Movimento

Um único movimento automático: ao abrir a tela Hoje, o caracol desliza até o dia de hoje. Movimentos em resposta a toques
(abrir, confirmar) são permitidos. Tudo respeita a opção "reduzir movimento" do aparelho.

### 6.6 Princípios obrigatórios

Os fundamentos de design definidos no briefing valem para todas as telas de todas as etapas: hierarquia clara, alinhamento a uma margem
comum, proximidade (agrupar o que é do mesmo assunto), contraste e ênfase em um ponto por vez, equilíbrio, repetição e
unidade, espaço em branco generoso e cor acessível.

## 7. O que a Fundação entrega na tela

1. **Boas-vindas** (primeira abertura): o caracol, uma frase curta, o pedido para instalar na tela de início (com instruções para Safari e Chrome) e um botão para conectar o Dropbox, que pode ser pulado.
2. **Hoje**: cartão de saudação, semana com rastro e "Agenda de hoje" em estado vazio. Os cartões dos módulos (ex.: "Disponível até o fim do mês") só aparecem quando o módulo existir.
3. **Áreas ainda não construídas**: cada item do menu abre uma página com o caracol e o texto "Esta área chega numa próxima etapa", sem botões falsos.
4. **Configurações**:
   - Sincronização (Dropbox): conectar, desconectar, sincronizar agora e ver o estado.
   - Backup: exportar e importar.
   - Armazenamento: mostra se o armazenamento persistente foi concedido.
   - Sobre: versão do app.
5. **Atualização**: quando houver versão nova publicada, um aviso discreto oferece "Atualizar agora".

## 8. Repositório e documentação

- Repositório Git com `README.md` em português explicando:
  - o que é o app;
  - como rodar localmente (`npm install`, `npm run dev`);
  - como rodar os testes;
  - como publicar;
  - **passo a passo para criar o app gratuito no Dropbox App Console**: onde clicar, que tipo de acesso escolher (Scoped, App folder), quais permissões marcar, quais endereços de retorno cadastrar (o do GitHub Pages e o `localhost`) e onde colocar a chave do app.
- `.gitignore` incluindo `.superpowers/`, `node_modules/`, arquivos de ambiente e o build.
- A chave do app Dropbox entra como variável do repositório no GitHub (Settings → Secrets and variables → Actions → Variables), lida pelo build.
- Estrutura de pastas por módulo (ex.: `src/modulos/<nome>/`), com núcleo compartilhado (`src/nucleo/`: banco, sincronização, agenda, dinheiro, datas) e sistema visual (`src/visual/`: tokens, componentes, mascote).

## 9. Critérios de pronto

- O app abre pelo endereço do GitHub Pages, instala no iPad e no celular e abre offline depois de instalado.
- As preferências (seção 5.5) persistem depois de fechar e reabrir o app.
- Com o Dropbox conectado em dois aparelhos, uma preferência alterada num aparece no outro após sincronizar.
- A exclusão é testada nos testes automáticos de mesclagem, porque preferências não se excluem.
- Exportar e depois importar num aparelho vazio restaura tudo, e "Voltar para esta cópia" desfaz uma alteração feita depois do backup.
- Todos os testes passam no GitHub Actions, e a publicação acontece sem intervenção manual.
- As telas seguem a identidade da seção 6, comparadas com os mockups.

## 10. Deixado para o construtor

- Bibliotecas específicas de roteamento, estado e componentes, desde que leves e gratuitas.
- Estratégia exata de cache do service worker.
- Detalhes de reenvio, tempo de espera e tratamento de limite de requisições da API do Dropbox.
- Limpeza de lápides antigas.
- Pequenos ajustes de espaçamento e de tamanho de fonte para telas pequenas, mantendo a hierarquia dos mockups.
