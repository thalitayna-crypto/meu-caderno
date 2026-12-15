# Paleta Puff, droide mascote e narrador de Finanças

Data: 2026-12-15. Situação: rascunho para aprovação.
Base: app publicado em https://thalitayna-crypto.github.io/meu-caderno/ (specs `2026-12-12-fundacao-design.md` e `2026-12-12-financas-2a-design.md`).
Mockups de referência (não versionados): `.superpowers/brainstorm/1148-1797337342/content/` — `droide-v2.html` (droide 1, "Cúpula"), `paleta-puff-gelo.html` (paleta aprovada), `narrador-layout-v3.html` (modelo A).

## 1. Intenção

A dona do app quer Finanças mais **lúdica e interativa**, inspirada num "recap" de outro app em que uma estrelinha com rosto conta o mês num balão ("Em dezembro vão sobrar R$ X. Mandou bem!") e uma frase interpreta os números antes de mostrá-los ("Outubro fechou no azul… o que mais pesou foi Cartão").

Ao longo da conversa, três decisões dela mudaram o app inteiro:

1. **O caracol sai.** Ela o achou esquisito. No lugar entra um **droide nosso, no espírito Star Wars**: um astromecânico com cúpula, olho grande e antena, com um "bip" como charme. Ele substitui o caracol **em todo o app**.
2. **A paleta rosa sai.** "Tem muito rosa, fica exagerado." Ela quer algo "mais cool e moderno". Escolheu a **Puff** (cereja, azul-columbia, manteiga e chocolate, com listras cereja e azul), **com fundo azul-gelo** e **texto branco no botão principal**.
3. **O narrador mora no Resumo de Finanças**, no **modelo A**: droide pequeno à esquerda, balão à direita, acima do saldo.

Por que um droide **original** e não R2-D2, Grogu ou Leia: o app é publicado no GitHub Pages, endereço público. Os personagens oficiais são da Disney/Lucasfilm. A dona escolheu o "droide nosso" depois de ouvir isso.

## 2. Objetivos, não objetivos e antiobjetivos

**Objetivos**
- Paleta Puff com fundo azul-gelo em todas as telas, nas cores das áreas, no ícone do app e na barra do navegador do celular.
- Um único desenho de droide com três humores (feliz, tranquilo, preocupadinho), usado onde hoje há caracol.
- Uma frase do mês no topo do Resumo, dita pelo droide, que muda de humor e de "bip" conforme o mês.

**Não objetivos**
- A tela "recap" completa da referência (cartões Entrou/Saiu/Investiu/Sobrou, "Pra onde foi o dinheiro"). Fica para depois.
- Carrossel de várias falas (era do modelo B, recusado).
- Esconder valores (R$ •••). Fica para depois.
- Narrador na tela Hoje (opção B da conversa, recusada).

**Antiobjetivos** (seria fracasso mesmo funcionando)
- Voltar a ter rosa como cor dominante.
- Tela agitada: animação em loop, muitas cores competindo ("doendo no olho" foi crítica anterior dela).
- Droide parecido demais com o R2-D2 (cúpula azul listrada sobre corpo branco com painéis azuis é o limite: as faixas são **cereja**, não azuis).
- Frase que dá bronca num mês ruim.
- Ler a frase depender de cor ou de seta (acessibilidade).

## 3. Abordagens consideradas

- **A. Em três etapas, uma de cada vez (escolhida):** 1) paleta; 2) droide no lugar do caracol; 3) narrador. Cada etapa é publicada e vista antes da próxima. O droide já nasce pintado na paleta final.
- **B. Tudo de uma vez:** uma entrega só, mas um ajuste de cor no fim obrigaria a refazer droide e narrador.
- **Descartada:** narrador primeiro. Ele apareceria com o rosa que ela já recusou.

## 4. Etapa 1 — Paleta Puff (fundo azul-gelo)

### 4.1 Tokens

Os nomes atuais (`--vinho`, `--morango`, `--rosinha`, `--leite`…) descrevem o rosa. Eles são **substituídos por nomes da Puff** em `src/visual/tokens.css`. Todos os usos são atualizados, e cores fixas espalhadas no CSS e nos componentes (`#FCE1E9`, `#F2A3B8`, `#7A1F3D`, `#fff`…) passam a usar tokens.

| Token | Valor | Uso |
|---|---|---|
| `--gelo` | `#EEF3F9` | fundo do app |
| `--branco` | `#FFFFFF` | cartões, balão, campos |
| `--columbia` | `#C8D9EC` | cúpula do droide, listras, tracejados |
| `--columbia-claro` | `#DCE7F3` | blocos em destaque (cartão do saldo), hover |
| `--borda` | `#DCE5EF` | contorno de cartões e setas |
| `--cereja` | `#8E1825` | títulos, valores, botão principal, item ativo do menu |
| `--cereja-2` | `#A8283A` | hover/pressionado da cereja |
| `--chocolate` | `#3D2722` | texto |
| `--chocolate-2` | `#6E5A55` | texto de apoio, notas |
| `--manteiga` | `#FFEDAD` | luzinha do droide, pequenos detalhes. **Nunca** texto sobre cereja |
| `--erro` | a definir pelo construtor | precisa se distinguir da cereja; ver 4.4 |

O botão principal é **cereja com texto branco** (ela recusou o texto manteiga).

### 4.2 Listras

As listras cereja e azul-columbia da Puff aparecem como **uma faixa fina no topo da área de conteúdo** (cerca de 10 a 14px, cantos arredondados), como no mockup. É o único uso das listras.

### 4.3 Elementos de papelaria que ficam

- **Etiqueta vichy da saudação** (`CartaoSaudacao`): o xadrez passa de rosa para azul-columbia, e o laço (`Laco`) passa de vinho para cereja. *Decisão minha; ela verá na revisão da etapa.*
- **Moldura dupla da agenda** (`MolduraAgenda`): segue a nova paleta pelos tokens.

### 4.4 Cores das áreas e das categorias

`src/visual/areas.ts` tem uma cor forte e um tom claro por área. As cores atuais foram pensadas para o rosa. Proposta inicial, *decisão minha*, para ela aprovar na revisão:

| Área | `cor` | `tom` |
|---|---|---|
| Hoje, Calendário | `#8E1825` | `#F3DADD` |
| Finanças | `#3F6E9E` | `#DCE7F3` |
| Faculdade | `#C98A9A` | `#F4E3E7` |
| Trabalho | `#D9A62E` | `#FFF3CC` |
| Vida acadêmica | `#7D6BB0` | `#E7E3F3` |
| Estudos | `#5E9A86` | `#DDEFE8` |
| Saúde | `#D9825B` | `#F8E2D7` |
| Relatórios | `#8C7B74` | `#ECE6E3` |

O construtor confere o contraste das bolinhas sobre o fundo gelo e sobre o branco. Ele pode ajustar tons e registrar o ajuste.

**Categorias de Finanças:** as cores ficam salvas nos dados de cada categoria (`categoriasIniciais.ts` só vale para instalações novas). Para não ficar um gráfico rosa num app azul, uma **migração única** troca a cor das categorias que ainda têm **exatamente uma cor padrão antiga** pela cor nova equivalente. Cores que ela escolheu à mão ficam como estão. A migração passa pelo repositório, para sincronizar como qualquer edição. `COR_SEM_CATEGORIA` e `COR_FINANCAS` (em `Categorias.tsx`) seguem a nova tabela.

Os gráficos do Resumo usam `areaPorId('estudos').cor` para receitas e `areaPorId('financas').cor` para despesas. Com a tabela nova, receitas ficam verde-sálvia e despesas, azul. O construtor confirma se a leitura continua clara. Se não continuar, usa cereja para despesas.

### 4.5 Fora das telas

- `index.html`: `theme-color` = `#8E1825`.
- `vite.config.ts`: `background_color` = `#EEF3F9`. `theme_color` também, se existir.

## 5. Etapa 2 — Droide no lugar do caracol

### 5.1 O desenho

É o **droide 1 "Cúpula"** de `droide-v2.html`, com viewBox `0 0 60 64`:
- duas pernas laterais com pés trapezoidais;
- corpo arredondado com uma faixa, um painel escuro e uma luz redonda;
- cúpula em meia-lua com uma faixa curva e um painel pequeno;
- antena com bolinha de luz no topo;
- contorno grosso (cerca de 2,2) em chocolate, no estilo chibi das referências.

Cores fixas da Puff: corpo branco, cúpula `--columbia`, faixas, pés e painel pequeno em `--cereja`, painel escuro e olho em `--chocolate`, luzes em `--manteiga`, bochecha `#F2C9CD`.

| Humor | Olho | Antena | Extra |
|---|---|---|---|
| feliz | fechado de alegria (arco "^") | luz manteiga | estrelinha manteiga ao lado da cúpula |
| tranquilo | redondo com brilho branco | luz columbia | — |
| preocupadinho | menor, sobrancelha inclinada | luz cereja piscando | gotinha azul de suor |

Vira o componente `Droide({ tamanho, humor = 'tranquilo', titulo? })` em `src/visual/componentes/Droide.tsx`. Ele segue o padrão acessível do `Caracol`: com `titulo` vira `role="img"`; sem `titulo`, fica `aria-hidden`. O `Caracol.tsx` é removido.

### 5.2 Onde entra

| Lugar | Hoje | Depois |
|---|---|---|
| Menu (`Casco`) | caracol 40 | droide tranquilo, mesmo espaço |
| Boas-vindas | caracol 112 | droide feliz |
| Estado vazio | caracol 88 | droide tranquilo |
| Semana (`SemanaRastro`) | caracol desliza até hoje no rastro | droide anda até hoje; o rastro (linha contínua até hoje, pontilhada depois) fica, nas cores novas |
| Ícones (`public/icones`) | `caracol.svg`, PNGs 192/512, apple-touch | `droide.svg` e os PNGs refeitos com o droide sobre fundo gelo. O ícone *maskable* precisa de margem segura |

Classes e comentários que falam de "caracol" passam a dizer "droide" (`.caracol-no-rastro` → `.droide-no-rastro` etc.).

### 5.3 Movimento

O app tem a regra de que **o único movimento automático é o mascote chegando no rastro**. A regra continua, com exceções pequenas e que acabam sozinhas:
- **feliz:** um pulinho ao aparecer (uma vez, sem loop);
- **preocupadinho:** a luz da antena pisca três vezes e para.

Com `prefers-reduced-motion: reduce`, não há movimento nenhum. *Decisão minha:* no mockup o pulinho era em loop, mas um loop iria contra o antiobjetivo de tela agitada.

## 6. Etapa 3 — Narrador no Resumo

### 6.1 Onde e como

No `Resumo.tsx`, logo abaixo da navegação de mês e **acima do bloco "Saldo total"**, entra uma linha com o droide (cerca de 66px de largura) à esquerda e um balão à direita. O balão é branco, com borda `--borda`, cantos de cerca de 22px e uma ponta apontando para o droide.

O balão tem:
- **um "bip"** numa linha curta em cima: caixa alta, 12,5px, peso 800, em `--cereja`;
- **a frase**, com os valores e o nome da categoria em negrito cereja. O valor não pode quebrar entre "R$" e o número (`white-space: nowrap` ou espaço inseparável).

O balão é uma região com texto lido normalmente. O droide é decorativo (`aria-hidden`), porque o humor já está nas palavras. Quando o mês muda pelas setas, a frase muda junto (e, no celular, o leitor de tela não precisa anunciar sozinho).

No layout de duas colunas (desktop), a linha do narrador ocupa a largura toda acima da grade. *Decisão minha.*

### 6.2 A regra da frase

Uma função pura e testada, `fraseDoMes(dados, mes, hoje)`, em `src/modulos/financas/nucleo/`, devolve `{ humor, bip, partes }`. As `partes` são trechos de texto, com os valores e a categoria marcados para negrito.

**Sobra do mês** = receitas − despesas do mês (transferências não contam).
- **Mês fechado:** só efetivadas com data no mês.
- **Mês atual:** efetivadas no mês, mais as previstas e as ocorrências recorrentes pendentes **com data no mês atual**. Atrasadas de meses anteriores ficam fora da sobra.

**Humor:**
- **empatado (tranquilo):** |sobra| ≤ 5% das receitas do mês, ou ≤ R$ 20 se não houver receita. *Limite decidido por mim.*
- **feliz:** sobra positiva acima do limite.
- **preocupadinho:** sobra negativa abaixo do limite.

**Frases** (o mês com inicial maiúscula):

| Caso | Bip | Frase |
|---|---|---|
| atual, feliz | Bip-bup! | "Dezembro vai fechar no azul: devem sobrar **R$ X**." |
| atual, empatado | Bip. | "Dezembro deve fechar empatado, quase sem sobra." |
| atual, preocupadinho | Bip… bup? | "Dezembro está apertado: a previsão é faltar **R$ X**. Com calma a gente ajeita." |
| fechado, feliz | Bip-bup! | "Novembro fechou no azul: sobraram **R$ X**." |
| fechado, empatado | Bip. | "Novembro fechou empatado, quase sem sobra." |
| fechado, preocupadinho | Bip… bup? | "Novembro fechou no vermelho: faltaram **R$ X**. Mês novo, chance nova." |

**Complemento**, quando houver despesa no mês: " O que mais pesou foi **Categoria**." No mês atual vira " Até agora, o que mais pesou foi **Categoria**." A categoria é a primeira de `gastosPorCategoria` (raiz, só efetivadas).

Se a maior categoria for "Sem categoria", o complemento usa a próxima categoria de verdade. Se só houver gastos sem categoria, não há complemento. *Decisão minha.*

O limite de 5% do empate usa as mesmas receitas da sobra: no mês atual, as previstas entram também.

**Sem nenhuma movimentação no mês:** humor tranquilo, "Bip." e a frase "Ainda não tem nada lançado em dezembro." No mês fechado: "Novembro não teve lançamentos." "Nenhuma movimentação" quer dizer nenhuma receita nem despesa que entre na sobra. No mês atual, isso inclui as previstas e as recorrentes pendentes. Assim, no começo do mês, com só o salário ou o aluguel previstos, o droide já fala a previsão. Um mês só com transferências conta como sem lançamentos. *Decisão minha.*

Sem conta cadastrada, o Resumo segue no estado vazio atual, agora com o droide.

## 7. Restrições

- O app é um PWA com React 19, Vite, Dexie e sincronização própria. Não entra dependência nova só para isso, exceto, se precisar, uma ferramenta de **desenvolvimento** para gerar os PNGs dos ícones.
- Fontes atuais (Fraunces nos títulos e valores, Nunito no texto) ficam.
- Os testes existentes (`npm test`) continuam passando. Testes que verificam textos, cores ou o caracol são atualizados.
- Cada etapa é publicada (push na `main` dispara o GitHub Pages) só depois de verificada no navegador.

## 8. O que fica para o construtor

- O valor de `--erro` (vermelho distinguível da cereja, ou outro tom, sempre acompanhado de texto).
- Ajustes finos de contraste nos tons das áreas (registrar o que mudou).
- Como gerar os PNGs dos ícones.
- O tamanho exato do droide em cada lugar, respeitando os espaços atuais.
- Os nomes internos de funções e classes, fora os citados aqui.

Já decidido na revisão (decisões minhas):
- Os tokens antigos são trocados pelos novos segundo a função de cada um: `--leite`/`--fundo` → `--gelo`; `--linha` → `--borda`; `--tracejado` → `--columbia`; `--morango`/`--rosinha` → `--columbia` ou `--columbia-claro`; `--vinho` → `--cereja`; `--cacau` → `--chocolate`.
- Na migração das categorias, cada cor padrão antiga vira a cor nova da mesma posição na tabela de áreas (antiga → nova).
- Na semana, o droide é tranquilo, mantém a chegada deslizando (uma vez só) e cabe no espaço atual de 52×40.
