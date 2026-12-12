# Finanças, etapa 2a: contas, movimentações e painel

Data: 2026-12-12. Situação: aprovado em 2026-12-12.
Base: Fundação publicada em https://thalitayna-crypto.github.io/meu-caderno/ (spec `2026-12-12-fundacao-design.md`).

## 1. Intenção

O briefing pede um gerenciador financeiro completo. Ele é grande demais para uma entrega só, então foi dividido em quatro etapas, com aprovação em 2026-12-12. Cada etapa fica funcional e publicada antes da próxima:

- **2a. Contas e movimentações (este documento):** contas, receitas, despesas, transferências, categorias, recorrentes, histórico com filtros e o painel básico.
- **2b. Cartões de crédito:** cartões, faturas e compras parceladas distribuídas nas faturas.
- **2c. Planejamento:** orçamento mensal, limites por categoria, metas, reserva, assinaturas e planejado × realizado.
- **2d. Simulador** de compra à vista × parcelada.

Não existe integração bancária, porque é regra do projeto não usar serviços pagos. Tudo é digitado pela pessoa. Por isso, **lançar um gasto precisa ser rápido**, cerca de 5 segundos no celular. Essa proposta foi aceita junto com a divisão. Se lançar for trabalhoso, o módulo vira abandono, mesmo funcionando.

## 2. Objetivos, não objetivos e antiobjetivos

**Objetivos da 2a**
- Cadastrar contas (corrente, poupança, carteira, investimento, outra) com saldo inicial.
- Registrar receitas, despesas e transferências entre contas. Todas podem ser editadas e excluídas.
- Categorias e subcategorias editáveis, separadas por receita e despesa, com um conjunto inicial em português.
- Movimentações recorrentes (fixas): o app mostra cada ocorrência no dia certo, como "a confirmar".
- Histórico com filtros por período, categoria, conta, tipo (receita, despesa ou transferência), situação (efetivada ou prevista), fixa ou variável, e busca por texto.
- Painel com:
  - saldo total;
  - receitas e despesas do mês;
  - saldo disponível;
  - comparação com o mês anterior;
  - gráfico de receitas × despesas;
  - gastos por categoria;
  - evolução do saldo;
  - previsão até o fim do mês.
- Integração com a tela Hoje e com a agenda:
  - cartão "Disponível até o fim do mês" em Hoje;
  - recorrentes a confirmar aparecem como itens de agenda da área Finanças.

**Não objetivos (ficam para depois)**
- Cartões, faturas e parcelas: etapa 2b.
- Orçamento, metas, reserva, assinaturas e planejado × realizado: etapa 2c. A barra "gastos de R$ 3.000" do mockup depende do orçamento e chega na 2c.
- Simulador: etapa 2d.
- Importar extrato (OFX ou CSV) e usar várias moedas. Só real (R$).

**Antiobjetivos**
- Gráficos com dados de exemplo ou números inventados. Sem dados, o gráfico mostra o estado vazio com o caracol.
- Um formulário longo para lançar um gasto.
- Recorrentes que criam lançamentos duplicados quando dois aparelhos sincronizam.
- Saldos guardados que podem divergir das movimentações. Todo saldo é calculado.

## 3. Restrições herdadas

- Valores sempre em centavos inteiros (`nucleo/dinheiro`).
- Datas das movimentações em `DiaISO` (`AAAA-MM-DD`). "Hoje" e o mês seguem o fuso de São Paulo (`nucleo/datas`).
- Todo registro estende `RegistroBase` e passa pelo `criarRepositorio`. Exclusão é por lápide.
- As tabelas novas entram em `TABELAS_SINCRONIZAVEIS` e numa nova `version(2)` do Dexie.
- Identidade visual da Fundação: cor da área Finanças `#E46F8E`, tom `#FCE1E9`, pílulas, raio de 26px, caracol nos estados vazios.
- Nenhum botão decorativo. Todo formulário cria, edita e exclui.

## 4. Abordagens consideradas

**Recorrentes: ocorrências calculadas × geradas antecipadamente**
- **(A) Calculadas (escolhida):** a regra de recorrência fica guardada. As ocorrências de um período são calculadas na hora. Ao confirmar, nasce uma movimentação com id determinístico `rec:<idDaRecorrencia>:<AAAA-MM-DD>`. Se dois aparelhos confirmarem a mesma ocorrência, o id é o mesmo e a sincronização junta os dois em vez de duplicar. Editar a regra afeta só as ocorrências ainda não confirmadas.
- (B) Gerar as movimentações dos próximos 12 meses de uma vez: é mais simples de listar, mas duplica quando dois aparelhos geram antes de sincronizar, e editar a regra exige apagar e recriar. Descartada.

**Saldos: calculados × guardados**
- **Calculados (escolhida):** saldo da conta = saldo inicial + movimentações efetivadas até a data. O volume pessoal (milhares de lançamentos por ano) é pequeno para o IndexedDB.
- Guardar o saldo por conta foi descartado: ele diverge depois de mesclar dados de dois aparelhos.

**Gráficos: componentes SVG próprios × biblioteca**
- **SVG próprio (escolhida, decisão minha):** são poucos tipos (barras, barras horizontais, linha). Ficam leves, iguais à identidade visual, sem dependência nova e fáceis de testar.
- Uma biblioteca (Recharts, Chart.js) acrescentaria de 100 a 200 KB e um visual que precisaria ser todo sobrescrito.

## 5. Modelo de dados (decisões minhas)

```
contas        { nome, tipo: 'corrente'|'poupanca'|'carteira'|'investimento'|'outra',
                saldoInicial: centavos, dataSaldoInicial: DiaISO, noDisponivel: boolean, arquivada: boolean, ordem }
categorias    { nome, natureza: 'despesa'|'receita', paiId?: id, cor: hex, ordem, arquivada }
movimentacoes { tipo: 'receita'|'despesa'|'transferencia', valor: centavos (> 0), data: DiaISO,
                descricao, contaId, contaDestinoId? (só transferência), categoriaId? (não em transferência),
                situacao: 'efetivada'|'prevista'|'ignorada', recorrenciaId?, observacao? }
recorrencias  { tipo, valor, descricao, contaId, contaDestinoId?, categoriaId?,
                frequencia: 'mensal'|'semanal'|'anual', inicio: DiaISO, fim?: DiaISO, ativa: boolean }
```

- **Conta no disponível (escolha da pessoa, 2026-12-12):** cada conta tem `noDisponivel`. O valor padrão é ligado para corrente, carteira e outra, e desligado para poupança e investimento. A pessoa pode mudar em cada conta.
- **Categorias:** só dois níveis (categoria e subcategoria). Uma subcategoria herda a natureza da categoria-mãe.
- **Categorias iniciais:** são criadas com **ids fixos** (por exemplo `cat:alimentacao`). Assim, dois aparelhos novos não duplicam as categorias.
  - Despesas: Moradia, Alimentação (com Mercado e Restaurante), Transporte, Saúde, Educação, Lazer, Compras, Contas e serviços, Assinaturas, Outros.
  - Receitas: Salário, Bolsa, Freelance, Outros.
- **Movimentação "prevista":** um lançamento futuro registrado à mão, por exemplo "vou receber R$ 500 dia 20". Ela entra na previsão, mas não no saldo atual, até ser efetivada.
- **Movimentação "ignorada":** é o registro de uma ocorrência recorrente que a pessoa pulou. Ela não entra em nenhum saldo, mas impede que a ocorrência apareça de novo.
- **Fixa ou variável:** fixa é a movimentação ligada a uma recorrência; o resto é variável. Não há campo separado.
- **Até onde as recorrentes voltam (decisão minha):** nenhuma ocorrência é gerada antes do dia em que a regra foi cadastrada (`criadoEm`). Cadastrar hoje um aluguel com início em janeiro não cria 11 aluguéis atrasados. A data de `inicio` serve só para definir o dia do mês.
- **Editar uma regra (decisão minha):** a regra é dividida. A antiga termina na véspera e uma nova começa na próxima ocorrência não confirmada. As ocorrências já confirmadas, puladas ou passadas não mudam.
- **Pausar (decisão minha):** a pausa é registrada em `pausadaDesde`. Ao reativar, a regra é dividida do mesmo jeito, e nenhuma ocorrência do período pausado volta.
- **Excluir uma recorrente confirmada (decisão minha):** a movimentação vira `ignorada`, sem lápide, e a ocorrência não volta como "a confirmar". Excluir a regra inteira mantém as movimentações já confirmadas como lançamentos comuns.
- **Datas de recorrência:**
  - Mensal: usa o dia de `inicio`. Quando o mês não tem esse dia (31 em abril, 29 a 31 em fevereiro), usa o último dia do mês.
  - Anual: em 29/02, usa 28/02 nos anos que não são bissextos.
  - Semanal: repete a cada 7 dias desde `inicio`.

## 6. Regras de cálculo

- **Saldo de uma conta numa data D:** saldo inicial + receitas efetivadas − despesas efetivadas ± transferências efetivadas, com data entre `dataSaldoInicial` e D, inclusive.
- **Saldo total:** soma das contas não arquivadas. Transferências entre contas não mudam o total.
- **Receitas e despesas do mês:** só as efetivadas do mês civil, sem transferências.
- **Previsão até o fim do mês:** saldo total hoje + receitas ainda por vir − despesas ainda por vir até o último dia do mês. "Ainda por vir" conta:
  - movimentações previstas;
  - ocorrências recorrentes não confirmadas nem ignoradas.

  Ocorrências recorrentes de dias que já passaram e não foram confirmadas também entram, porque ainda vão acontecer ou foram esquecidas. O painel mostra essas atrasadas em destaque.
- **Saldo disponível** (o "Disponível até o fim do mês" de Hoje): é a previsão até o fim do mês calculada **só com as contas no disponível**.
  - Receitas e despesas previstas entram quando a conta delas está no disponível.
  - Uma transferência de uma conta no disponível para uma conta fora dele (por exemplo, para a poupança) reduz o disponível. Se for prevista ou recorrente, entra na previsão como saída.
  - Na 2c, o disponível passa a descontar também o orçamento restante.
- **Comparação com o mês anterior:** receitas e despesas deste mês até hoje × o mesmo intervalo de dias do mês anterior, para ser justa. Mostra a diferença em R$ e em %.
- **Mês do Resumo (decisão minha):** um seletor de mês muda o Resumo inteiro. A previsão até o fim do mês só aparece no mês atual.
- **Gráficos do painel:**
  - receitas × despesas dos últimos 6 meses, em barras agrupadas;
  - gastos por categoria do mês selecionado, em barras horizontais com subcategorias somadas na categoria-mãe;
  - evolução do saldo total no fim de cada um dos últimos 12 meses, em linha.

## 7. Telas

- **Finanças** (rota `/financas`), com abas em pílula: **Resumo**, **Movimentações**, **Contas**, **Categorias**, **Recorrentes**.
- **Lançar** é um botão sempre visível nas páginas de Finanças. No celular, ele fica acima da barra inferior. A tela Hoje também tem um botão "Lançar gasto" no cartão de saldo. O lançamento abre numa folha que sobe de baixo:
  1. o valor em destaque, com teclado numérico (`inputmode="decimal"`);
  2. o tipo em pílulas (Despesa, Receita ou Transferência), com Despesa já marcada;
  3. as categorias em pílulas, primeiro as 6 mais usadas nos últimos 90 dias e depois "Mais categorias";
  4. a conta, já preenchida com a última usada;
  5. a data, já preenchida com hoje;
  6. a descrição, opcional, com sugestões das descrições anteriores;
  7. "Repetir todo mês", que transforma o lançamento em recorrência.

  Botões: **Salvar** e **Salvar e lançar outro**.
- **Movimentações:** mostra também as ocorrências "a confirmar" do período filtrado, com as ações Confirmar e Pular (decisão minha). Lista agrupada por dia, com o total do dia, e filtros em pílulas. Tocar numa movimentação abre a mesma folha para editar ou excluir. A exclusão pede confirmação.
- **Contas:**
  - Cada conta aparece num cartão com o saldo atual.
  - Criar, editar e arquivar contas.
  - Excluir só é possível sem movimentações. Com movimentações, o app oferece arquivar.
- **Categorias:**
  - Lista em árvore, com criar, renomear, mudar a cor, reordenar e arquivar.
  - Excluir uma categoria com movimentações pede para escolher outra categoria e move as movimentações para ela.
- **Recorrentes:** lista das regras com a próxima ocorrência. Ações: editar (só vale para as futuras), pausar, encerrar e excluir.
- **Ocorrências a confirmar:** aparecem no Resumo e em Hoje como "a confirmar". As ações são **Confirmar**, **Confirmar com outro valor** e **Pular**.
- **Hoje:** cartão "Disponível até o fim do mês" com o valor da previsão e o botão "Lançar gasto".
- **Agenda:** a fonte da área Finanças entrega as ocorrências recorrentes e as movimentações previstas como itens de dia inteiro. Elas aparecem na semana do rastro e em "Agenda de hoje".

## 8. Testes exigidos

- **Saldos e previsão:**
  - saldo inicial com a data certa;
  - transferência não muda o saldo total;
  - movimentação prevista e ocorrência ignorada não entram no saldo.
- **Recorrência:**
  - dia 31 em meses curtos;
  - 29/02 em ano que não é bissexto;
  - semanal;
  - fim da recorrência;
  - confirmar a mesma ocorrência em dois aparelhos gera um único registro depois da sincronização.
- **Comparação com o mês anterior:** intervalo equivalente, inclusive quando o mês anterior é mais curto.
- **Filtros:** cada filtro sozinho e combinado com os outros.
- **Formulários:** criar, editar e excluir conta, categoria, movimentação e recorrência. Excluir categoria movendo as movimentações. Conta com movimentações só pode ser arquivada.
- **Gráficos:** recebem dados reais calculados; sem dados, mostram o estado vazio.

## 9. Critérios de pronto

- Um gasto lançado no celular aparece no computador depois da sincronização.
- O saldo da conta bate com uma conta feita à mão num cenário de teste com transferências.
- Uma recorrente do dia 31 aparece no dia 30 de abril e no dia 28 de fevereiro.
- O painel e o cartão de Hoje mostram valores reais, e os gráficos mudam quando os dados mudam.
- O CI fica verde e a versão nova é publicada automaticamente.

## 10. Deixado para quem constrói

- Disposição exata do painel no computador e no celular, dentro da identidade aprovada.
- Ícones das categorias (opcionais; a cor basta).
- Desempenho dos cálculos: índices do Dexie e memoização. O volume esperado é pequeno.
- Texto dos estados vazios, seguindo o tom da Fundação.
