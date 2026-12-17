# Meu Caderno

Organizador pessoal para finanças, faculdade, trabalho, vida acadêmica, estudos, saúde e calendário, num lugar só.

- **App web instalável (PWA):** funciona no computador, no celular e no iPad, inclusive sem internet.
- **Seus dados ficam com você:** guardados no próprio aparelho e, se você quiser, sincronizados por um arquivo na **sua** conta do Dropbox.
- **Custo zero:** não usa servidor próprio, API paga nem inteligência artificial paga. Hospedado de graça no GitHub Pages.

> **Etapa atual: Estágio.** Já funcionam a tela Hoje, as Configurações, o backup, a sincronização e as áreas Finanças, Calendário, Faculdade, Trabalho, Vida acadêmica, Estudos, Saúde e Estágio. A área Relatórios saiu do plano: no lugar dela entrou o Estágio.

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
  - **Voltar para esta cópia:** deixa tudo exatamente como estava no backup, inclusive nos outros aparelhos sincronizados. Antes disso, o app baixa automaticamente uma cópia dos dados atuais, para você poder desfazer. Atenção: voltar para uma cópia feita antes de Finanças existir apaga os dados de Finanças (contas, categorias, movimentações e recorrentes), porque eles não estavam no backup.

## Finanças

Tudo em Finanças é digitado por você: o app **não se conecta a nenhum banco** e não lê extratos. Os dados ficam no aparelho e seguem o mesmo backup e a mesma sincronização do resto do app. O botão **Lançar** (e **Lançar gasto**, na tela Hoje) abre a folha para registrar uma despesa, uma receita ou uma transferência.

As abas da área:

- **Resumo:** o painel do mês, com saldo total, disponível, comparação com o mês anterior, o **Disponível até o fim do mês** (só no mês atual) e gráficos de receitas e despesas dos últimos 6 meses, gastos por categoria e evolução do saldo.
- **Movimentações:** o histórico, com filtros. Cada lançamento pode ser editado ou excluído. Lançamentos com data depois de hoje ficam como previstos, e a ação **Efetivar** os confirma mantendo a data.
- **Contas:** corrente, poupança, carteira e outras. Cada conta tem um saldo inicial e a data dele. Gastos com data anterior a essa data não alteram o saldo. Uma conta com movimentações ou recorrências (como origem ou destino) não pode ser excluída, só arquivada.
- **Categorias:** categorias e subcategorias que você cria, edita e exclui. Ao excluir uma, você escolhe para qual categoria vão as movimentações dela.
- **Recorrentes:** contas que se repetem (aluguel, assinaturas, salário). A frequência é mensal por padrão, e também pode ser semanal ou anual. Para criar uma, marque **Repetir todo mês** na folha de lançamento ou use **Nova recorrente** nesta aba.

### Recorrentes

Cada recorrente gera uma ocorrência a cada repetição (por mês, semana ou ano), que aparece na tela Hoje e na área Finanças como **a confirmar**:

- **Confirmar** registra a movimentação com o valor previsto.
- **Confirmar com outro valor** registra com o valor real do mês.
- **Pular** ignora só aquele mês.
- **Editar** muda a regra a partir de agora: vale para as próximas ocorrências, e o que já foi confirmado fica como está.
- Também dá para pausar, reativar e encerrar. Uma recorrente do dia 31 cai no último dia dos meses mais curtos.

### Conta no disponível

Cada conta tem a opção **Conta no disponível**. O **Disponível até o fim do mês** (cartão na tela Hoje e no Resumo) soma o saldo das contas marcadas e aplica o que ainda vai acontecer neste mês nessas contas: soma as receitas pendentes e desconta as despesas pendentes (lançamentos previstos e recorrentes ainda a confirmar). No Resumo, ele aparece só no mês atual. Contas como poupança ou investimento já nascem desmarcadas; o saldo total continua somando todas as contas.

## Calendário

- **O mês em grade:** cada dia mostra bolinhas com a cor das áreas que têm algo marcado. Hoje fica em cereja; o dia escolhido, contornado. As setas trocam de mês e o botão **Hoje** volta para o dia de hoje.
- **O dia escolhido:** a lista ao lado (embaixo, no celular) junta os compromissos do Calendário e o que vem das outras áreas, como as contas previstas de Finanças. Tocar num item de outra área abre essa área.
- **Novo compromisso:** nome, dia, dia todo ou horário (com fim opcional), repetição (toda semana, todo mês ou todo ano, com data para terminar), local e notas. Dia 31 que se repete todo mês cai no último dia dos meses mais curtos; 29 de fevereiro, no dia 28 dos anos não bissextos.
- **Editar e excluir:** tocar num compromisso abre a mesma folha. Num compromisso que se repete, a edição e a exclusão valem para todas as repetições.
- **Lembretes no celular:** na folha de um compromisso salvo, **Adicionar ao Google Agenda** abre o Google Agenda já preenchido (com a repetição). Salvando lá, os lembretes do Google avisam no celular. Não precisa conectar conta nenhuma ao app.
- Os horários são sempre os de São Paulo.

## Faculdade

Abas: **Resumo · Horário · Disciplinas · Tarefas · Provas · Ideias**.

- **Resumo:** barra do semestre (% do período e dias que faltam), carga horária cumprida, anel da média geral com quanto falta em cada disciplina, aulas de hoje (com a próxima em destaque e os botões Presente/Faltei), próximas provas e tarefas pendentes.
- **Horário:** a grade da semana, com o dia de hoje e a próxima aula marcados; disciplinas online aparecem à parte, com o link da plataforma.
- **Disciplinas:** cartões com a cor de cada uma, modalidade (presencial, híbrida ou online/DOL), área, situação (em dia, atenção, atrasada), média, progresso de conteúdo e faltas. As do semestre passado ficam em "Concluídas".
- **Tarefas:** trabalhos, listas, projetos, atividades e questionários de todas as disciplinas, com filtros (pendentes, hoje, esta semana, atrasadas, entregues; por disciplina e prioridade), situação (não iniciado, em andamento, entregue), lembretes ("faltam 3 dias") e o círculo para marcar como entregue.
- **Provas:** as próximas, com o que estudar e os pontos já garantidos por trabalhos, e as já feitas, com nota e um comentário rápido.
- **Ideias:** anotações de TCC e de projetos futuros.
- **Página da disciplina:** média com a calculadora ("precisa de 4,5 em cada avaliação que falta"), faltas com alerta perto do limite, conteúdo (8 de 12), horários, link da sala virtual e todas as provas e entregas.
- **AVA:** disciplinas híbridas têm 2 questionários de 1 ponto que somam direto na média; as online (DOL) têm 4 questionários e a AV2. A página da disciplina mostra cada um com o botão para definir o prazo, e os prazos entram no Calendário e na tela Hoje.
- **Média:** ponderada pelos pesos, só com as notas lançadas, de 0 a 10 (um 18 de 20 conta como 9), mais os pontos extras, até 10.
- **Semestre:** com as datas do semestre, disciplinas sem período próprio usam essas datas para as aulas no Calendário.

## Trabalho

Na primeira vez, a área pergunta como é o trabalho: escola (opcional), setor (Educação Infantil ou Ensino Fundamental), cargo (auxiliar de apoio ou de sala), turno, horário e dias. O cargo escolhe as abas; dá para mudar em **Editar perfil de trabalho** sem perder nada.

- **Início**: o dia (trabalho ou folga), avisos (lembrete para os pais hoje, demanda atrasada, prazo de relatório, evento da escola chegando), lembretes para os pais (apoio), demandas e próximos eventos. O botão **Final do expediente** junta o que comunicar, o que vence e o registro do dia.
- **Calendário**: o mês só com o que é do trabalho (azul: evento da escola; mostarda: demanda; lilás: lembrete para os pais). **Salvar e adicionar outro** serve para passar o calendário mensal da escola de uma vez. Tudo isso também aparece no Calendário geral.
- **Demandas**: com prazo, prioridade, situação e marca de relatório; filtros Abertas, Esta semana, Atrasadas, Relatórios e Feitas.
- **Apoio**: **Pais** (lembretes a comunicar, já comunicados e os contatos dos responsáveis) e **Criança** (perfil, estratégias que funcionam e ideias de atividades). Use só o primeiro nome ou um apelido.
- **Sala**: **Projetos** com etapas e barra de progresso, **Brincadeiras e atividades** (ou **Atividades e dinâmicas** no Fundamental) e **Materiais** para separar ou repor.
- **Diário** (registro do dia com marcas Positivo, Atenção e Comunicar aos pais), **Anotações** (reuniões e formações, recados, observações) e **Contatos** (ligar e WhatsApp).

O Trabalho mudou o formato dos dados para a versão 5: atualize o app em todos os aparelhos antes de sincronizar.

## Vida acadêmica

Cada **produção** (resumo simples ou expandido, artigo de anais ou de periódico, capítulo, e-book, pôster, relato) guarda:

- evento ou periódico, onde vai sair, modalidade, ano e link do edital;
- autoria: sozinha ou em coautoria, com a ordem dos autores, o correspondente e quem ainda não confirmou;
- prazos (inscrição, resumo, trabalho completo, versão final, apresentação, data do evento, publicação), que vão para o Calendário geral;
- a etapa: Ideia → Em escrita → Revisando → Submetido → Em avaliação → Aceito → Publicado (ou Rejeitado, Desisti);
- valores (inscrição, passagem, hospedagem…). **Lançar nas Finanças** cria a despesa na categoria Educação, prevista para o vencimento; **Registrar pagamento** efetiva o lançamento;
- link da publicação ou certificado, parecer dos avaliadores, anotações e uma referência simples para copiar.

Abas: **Resumo** (prazos dos próximos 14 dias, andamento, valores, o ano e metas que contam sozinhas), **Produções** (filtros por etapa, tipo, ano e prazo aberto; duplicar para outro formato no mesmo evento), **Calendário** (só o que é acadêmico), **Portfólio** (aceitos e publicados por ano, com as referências), **Ideias de pesquisa** (viram produção com um toque) e **Onde achar eventos**.

Não há busca automática de eventos: o app não tem servidor próprio e não existe um catálogo público gratuito de eventos de Pedagogia. Em vez disso, **Onde achar eventos** tem buscas prontas que abrem o Google já filtrado (sempre atualizadas), fontes recomendadas e os sites que você salvar.

A Vida acadêmica mudou o formato dos dados para a versão 6: atualize o app em todos os aparelhos antes de sincronizar.

## Estudos

Os estudos livres, separados da Faculdade e da Vida acadêmica. O robô fica no centro: num balão de pensamento ele diz o que importa agora (o hiperfoco da semana, as horas, a sequência de dias, o próximo tópico). Tocar no robô passa para a próxima mensagem; tocar no balão abre atalhos.

- **Painel**: hiperfoco da semana (com uma lista do que pretende estudar) e do mês, anel da meta semanal, horas do mês, tópicos concluídos e sequência de dias, e os cursos e mini-projetos em andamento.
- **Registrar estudo** (botão +): tempo, em quê (área, curso ou mini-projeto), o que estudou, o que aprendeu, dúvidas e energia. É o diário e a contagem de horas ao mesmo tempo. Num mini-projeto dá para marcar o tópico como concluído; num curso, atualizar o progresso.
- **Cursos**: plataforma, certificado (sem, gratuito ou pago), valor, carga horária, progresso e situação. O valor pode virar uma despesa nas Finanças (categoria Educação). Com mais de 2 cursos ao mesmo tempo, aparece um aviso.
- **Faculdade particular**: mini-projetos a partir de uma ementa colada (um tópico por linha). No modo sequencial, os tópicos seguintes ficam travados até concluir o atual; no livre, não.
- **Interesses**: seis prateleiras (Hiperfoco, Aprendendo agora, Interesse médio, Quero um dia, Já dominei o básico, Baixo). No computador, arraste as áreas; no celular, toque nelas. Escolher o hiperfoco da semana sobe a área para a prateleira Hiperfoco.
- **Biblioteca**: vídeos, leituras, livros, autores, podcasts e links do Google Drive. Ao colar um link, o tipo é reconhecido (pasta, documento ou planilha do Drive, vídeo ou playlist do YouTube, PDF). O nome do arquivo do Drive não vem pelo link: ele é digitado.
- **Diário e histórico**: os registros por dia, com insights e dúvidas; as últimas 8 semanas em barras com a linha da meta; o tempo por área no mês; e o histórico de hiperfocos (as trocas aparecem riscadas).

O formato do arquivo de sincronização sobe para a versão 7. Um aparelho com o app antigo recusa o arquivo novo até atualizar.

No celular, a barra de baixo mostra as 4 primeiras áreas; as outras ficam em "Mais".

## Saúde

Médicos de confiança, consultas e exames, rotinas e o histórico, com o robô no papel de cuidador: calmo e objetivo. No topo aparece o plano (com a logo do Hapvida quando o nome do plano tem "Hapvida").

- **Painel**: o robô fala do que importa (consulta de hoje com hora, médico e unidade; preparo de exame amanhã; rotina atrasada; consulta passada sem resposta). Cartões "Hoje" e "Próxima", médicos de confiança e rotinas que pedem atenção.
- **Meus médicos**: nome, especialidade, unidade, endereço (abre no mapa), telefone, WhatsApp, plano ou particular, "de confiança" e referências (quem indicou). A média de estrelas e o número de consultas vêm das consultas avaliadas. Busca e filtros por especialidade, unidade, confiança e melhor avaliados.
- **Consultas e exames**: mini calendário do mês e a lista. Tudo o que está agendado aparece também no Calendário e na tela Hoje. Consultas que já passaram aparecem em "Como foi?" até serem marcadas.
- **Na consulta**: cada consulta tem um checklist (começa com o padrão do plano, e dá para acrescentar perguntas antes). O botão "Estou na consulta" abre uma tela cheia e calma para marcar os itens e anotar. Ao finalizar: estrelas de 1 a 5 e notas finais, que vão para o histórico.
- **Rotinas**: frequência, última vez, próxima data e situação (em dia, próximo, atrasado). "Já realizei" atualiza a data; um exame de rotina finalizado também atualiza.
- **Histórico**: linha do tempo das consultas e exames realizados, com estrelas, notas e checklist, e filtros por médico, especialidade, tipo e ano.
- **Meu plano**: nome, carteirinha (escondida por padrão), unidades, observações e o checklist padrão.

O formato do arquivo de sincronização sobe para a versão 8. Um aparelho com o app antigo recusa o arquivo novo até atualizar.

## Estágio

O estágio supervisionado de Pedagogia, com o robô no papel de organizador: lembra prazos, assinaturas que faltam e documentos pendentes.

- **Configuração inicial**: qual estágio (III – Gestão Escolar, 7º semestre; IV – Ambiente Não Escolar, 8º semestre), os dias da semana, a carga por dia (4 a 6 horas), o horário de chegada, a data de início, a carga total (60h) e a aula obrigatória. Com isso o app calcula a previsão de término e o prazo do relatório (20 dias corridos depois do fim).
- **Ligação com a Faculdade**: o estágio vira uma disciplina do semestre, com o horário da aula obrigatória. Trocar de estágio conclui a disciplina antiga e começa a documentação do outro (os dados de cada estágio ficam guardados).
- **Painel**: o robô fala do mais urgente (dia de estágio sem registro, aula e estágio no mesmo dia, assinaturas pendentes, prazos, horas que faltam). Cartões de documentação (anel), horas cumpridas, próximo prazo e hoje. No dia de estágio aparece o "Modo dia de estágio", com as ações principais.
- **Documentação**: os 9 documentos do estágio, com as regras do guia (feito à mão ou digitado, qual carimbo, como preencher), cada um com status colorido (pendente, em andamento, falta assinatura do aluno, da Unidade Concedente ou da IES, falta carimbo, concluído, não se aplica), checklist, observações, link do arquivo e prazo. "Concluído" só libera com o checklist completo.
- **Agenda**: o mês só com os dias de estágio, o que foi registrado (entrada, saída, atividades, regência, observações) e o aviso quando há aula no mesmo dia. Os dias de estágio, os prazos dos documentos e a entrega do relatório aparecem no Calendário e na tela Hoje.
- **Chamado do portal**: o passo a passo do Portal do Aluno, do guia de estágio: abrir o chamado e gerar o TCE, receber por e-mail, imprimir e coletar assinaturas e carimbos, escanear e enviar, aguardar a liberação e enviar relatório em PDF, Avaliação de Desempenho e Ficha de Frequência. Com a data de geração, o app calcula quando o TCE deve chegar (7 a 10 dias úteis) e o início mínimo do estágio (15 dias úteis). Os passos marcam o checklist do TCE na Documentação, e a data limite de envio vai para o Calendário.
- **Diário de campo**: anotações rápidas do dia a dia no estágio, com tags, busca e a marca "Usar no relatório".
- **Anotações**: orientações da professora, lembretes, dúvidas e contatos, separados do diário de campo.
- **Relatório final**: as partes do relatório com a orientação do guia (ajustável), a ordem dos anexos no impresso, a montagem (espiral, capa transparente, contracapa) e as dicas de escrita, o texto, as informações importantes, as anotações do diário para inserir no texto, a contagem aproximada de páginas e o checklist de formatação.
- **Informações**: Unidade Concedente, supervisão, orientadora, seguro, representante da IES e as regras rápidas.

O formato do arquivo de sincronização sobe para a versão 9. Um aparelho com o app antigo recusa o arquivo novo até atualizar.

## Como o código está organizado

```
src/
  nucleo/              lógica sem interface, toda testada
    dinheiro.ts        valores em centavos inteiros e formato R$ 1.234,56
    datas.ts           dia de hoje (fuso de São Paulo), semana, saudação, formatos
    agenda.ts          contrato ItemDeAgenda: como cada área mostra itens no calendário
    banco/             banco local (IndexedDB via Dexie), repositório genérico, preferências
    sincronizacao/     mesclagem, backup, cliente Dropbox, motor de sincronização
  visual/              cores, fontes e componentes da identidade (droide, cartão, semana)
  casco/               menu lateral, barra do celular, aviso de atualização
  telas/               Hoje, Configurações, Boas-vindas e áreas futuras
  modulos/<nome>/      cada área do app (hoje: financas/, com nucleo/ e telas/)
tests/                 espelha src/
docs/                  briefing, design aprovado, mockups e planos de cada etapa
```

### Regras que todo módulo segue

- **Dinheiro sempre em centavos inteiros.** Use `paraCentavos` e `formatarReais`; nunca guarde 12.5.
- **Datas sem horário em `AAAA-MM-DD`**, tratadas pelas funções de `datas.ts`.
- **Todo registro estende `RegistroBase`** (`id`, `criadoEm`, `atualizadoEm`, `excluidoEm?`, `aparelho`) e é lido e gravado só pelo `criarRepositorio`. Excluir marca uma lápide; é assim que a exclusão chega aos outros aparelhos.

### Como adicionar um módulo (exemplo: Finanças)

1. **Pasta do módulo:** `src/modulos/<area>/`, com `nucleo/` (tipos, repositórios, cálculos puros e ações sobre o banco) e `telas/` (React). Saldos, previsões e ocorrências são **calculados** a partir dos registros; nada disso é guardado.
2. **Tabelas novas:** em `src/nucleo/banco/banco.ts`, adicione um `this.version(n).stores({...})` com **todas** as tabelas anteriores mais as novas (Finanças usa `version(2)`). Nunca altere uma `version` que já foi publicada. Suba também `VERSAO_ESQUEMA` em `src/nucleo/banco/tipos.ts`: assim um aparelho ainda na versão antiga recusa o arquivo sincronizado em vez de apagar os dados novos.
3. **Sincronização:** acrescente o nome de cada tabela em `TABELAS_SINCRONIZAVEIS`. Com isso ela entra no Dropbox e no backup.
4. **Calendário:** se a área tem datas, escreva uma fonte de agenda (`src/modulos/<area>/agenda.ts`) e registre com `registrarFonte(...)` no `index.ts` do módulo, que se registra ao ser importado, uma vez, em `src/App.tsx`. A fonte devolve `ItemDeAgenda` e recebe o `db` como terceiro argumento. A tela Hoje e o Calendário passam a mostrar esses itens.
5. **Telas** em `src/modulos/<area>/telas/`, ligadas à rota da área em `src/App.tsx` (no lugar de `AreaEmBreve`).
6. **Testes** em `tests/modulos/<area>/`. O `npm test` precisa passar antes de publicar.
