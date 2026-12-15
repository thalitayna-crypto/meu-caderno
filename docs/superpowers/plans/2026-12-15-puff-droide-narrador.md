# Paleta Puff, droide mascote e narrador de Finanças — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a paleta rosa pela Puff com fundo azul-gelo, o caracol por um droide original com três humores e pôr o droide narrando o mês no topo do Resumo de Finanças.

**Architecture:** São três etapas publicadas em sequência, e cada uma termina com uma verificação no navegador e um "ok" da dona antes do push. Etapa 1: tokens CSS com nomes novos, a varredura das cores fixas, as cores das áreas e categorias e uma migração idempotente das cores padrão antigas. Etapa 2: o componente `Droide` substitui o `Caracol` e os ícones são refeitos. Etapa 3: uma função pura `fraseDoMes` e um componente `Narrador` no `Resumo`.

**Tech Stack:** React 19, TypeScript, Vite 8 + vite-plugin-pwa, Dexie, Vitest 5 + Testing Library (jsdom, fake-indexeddb).

**Spec:** `docs/superpowers/specs/2026-12-15-puff-droide-narrador-design.md` (aprovado em 2026-12-15). Mockups em `.superpowers/brainstorm/1148-1797337342/content/`: `paleta-puff-gelo.html` (paleta e listras), `droide-v2.html` (desenho do droide 1 "Cúpula", grupos `d1-*`) e `narrador-layout-v3.html` (modelo A).

## Global Constraints

- Tokens novos (spec 4.1): `--gelo #EEF3F9`, `--branco #FFFFFF`, `--columbia #C8D9EC`, `--columbia-claro #DCE7F3`, `--borda #DCE5EF`, `--cereja #8E1825`, `--cereja-2 #A8283A`, `--chocolate #3D2722`, `--chocolate-2 #6E5A55`, `--manteiga #FFEDAD`, `--erro` (valor a escolher, distinguível da cereja).
- Os tokens antigos são trocados por função: `--leite`/`--fundo` → `--gelo`; `--linha` → `--borda`; `--tracejado` → `--columbia`; `--morango`/`--rosinha` → `--columbia` ou `--columbia-claro`; `--vinho` → `--cereja`; `--vinho-2` → `--cereja-2`; `--cacau` → `--chocolate`; `--cacau-2` → `--chocolate-2`. Nenhum token antigo sobrevive.
- Botão principal: fundo `--cereja`, texto branco. A manteiga nunca é usada como texto sobre cereja.
- Nenhuma dependência nova de produção. Só ferramenta de desenvolvimento para gerar PNGs.
- Fontes ficam: Fraunces (títulos e valores) e Nunito (texto).
- Movimento: animações só dentro de `@media (prefers-reduced-motion: no-preference)`, nunca em loop. Feliz = um pulinho ao aparecer; preocupadinho = a luz pisca 3 vezes; rastro = o droide chega deslizando uma vez.
- Textos da interface em português, iguais aos do spec 6.2, caractere por caractere (inclusive "…" como um caractere só).
- `npm test` e `npm run build` passam ao fim de cada tarefa.
- Push na `main` publica no GitHub Pages: só no fim de cada etapa, depois do "ok" da dona.

## Review Focus

1. **Valor quebrando a linha no balão estreito do celular:** "R$" numa linha e o número na outra. O esperado é que o valor fique inteiro. `formatarReais` usa espaço inseparável e o destaque tem `white-space: nowrap`. Teste na Tarefa 7.
2. **Cor de categoria escolhida no seletor:** o `<input type="color">` devolve o hex em minúsculas, então `#e46f8e` precisa contar como a cor padrão `#E46F8E`. Teste na Tarefa 2.
3. **Migração rodando de novo a cada abertura e em dois aparelhos:** não pode reescrever nada nem marcar sincronização pendente sem necessidade. Teste de idempotência na Tarefa 2.
4. **Leitor de tela no Resumo:** o droide é decorativo e a frase é lida inteira, como texto normal. Teste na Tarefa 8.
5. **Mês atual só com transferências, ou com receita prevista de outro mês atrasada:** o resultado deve ser "nada lançado", e a atrasada não deve entrar na sobra. Testes na Tarefa 7.

---

## Etapa 1 — Paleta Puff

### Task 1: Tokens e varredura das cores fixas

**Files:**
- Modify: `src/visual/tokens.css`, `src/casco/casco.css`, `src/visual/componentes.css`, `src/telas/telas.css`, `src/modulos/financas/telas/financas.css`, `src/visual/componentes/Laco.tsx`, `index.html`, `vite.config.ts`
- Test: `tests/visual/paleta.test.ts` (novo)

**Interfaces:**
- Produces: os tokens CSS da tabela das Global Constraints, além de `.listras` (a faixa do topo), aplicada no `<main className="conteudo">` via `::before` em `casco.css`.

- [ ] **Step 1: Escrever o teste-guarda** `tests/visual/paleta.test.ts`, que lê com `fs` todos os `.css`, `.tsx` e `.ts` de `src/`, mais `index.html` e `vite.config.ts`:
  - `test('nenhuma cor da paleta rosa sobrou')`: nenhum arquivo contém (sem diferenciar maiúsculas) `#7A1F3D`, `#9B3157`, `#F2A3B8`, `#D9577C`, `#FCE6EC`, `#FCE1E9`, `#FFF6F7`, `#F5E1E7`, `#F1CFD9`, `#F7EEEF`, `#5B3A33`, `#8A6870`, `#F6DDE5`, `#F9D3DE`, `#F8D7E1`, `#EBC0C9`, `#C9567E`, `#FFE2A0`. **Exceção:** `src/visual/componentes/Caracol.tsx` (sai na Tarefa 5) e `src/modulos/financas/nucleo/coresAntigas.ts` (Tarefa 2).
  - `test('nenhum token antigo sobrou')`: nenhum arquivo contém `--vinho`, `--morango`, `--rosinha`, `--leite`, `--cacau`, `--linha`, `--tracejado` ou `--fundo:`.
  - `test('tokens Puff definidos')`: `tokens.css` contém `--gelo: #EEF3F9`, `--cereja: #8E1825`, `--columbia: #C8D9EC`, `--chocolate: #3D2722` e `--manteiga: #FFEDAD`.
  - `test('theme-color cereja e fundo gelo')`: `index.html` contém `content="#8E1825"`; `vite.config.ts` contém `background_color: '#EEF3F9'` e `theme_color: '#8E1825'`.

- [ ] **Step 2: Rodar e ver falhar.** `npx vitest run tests/visual/paleta.test.ts` → FAIL (as cores antigas ainda estão lá).

- [ ] **Step 3: Implementar.**
  - Reescrever `:root` em `tokens.css` com os tokens novos. `body` usa `background: var(--gelo)` e `color: var(--chocolate)`.
  - Em cada CSS, trocar os tokens antigos segundo o mapa e as cores fixas por tokens. Os cartões que eram `#fff` com sombra rosa viram `var(--branco)` com `box-shadow: inset 0 0 0 1.5px var(--borda)`. O cartão do saldo (`.resumo-saldo`) usa `--columbia-claro`. O `:hover` das setas usa `--columbia-claro`.
  - Botão principal: `background: var(--cereja); color: #fff`. O hover usa `--cereja-2`.
  - Vichy da saudação: o xadrez usa `rgba(200,217,236,.75)` (columbia). `Laco.tsx` usa `#8E1825` e `#A8283A`.
  - Listras: `.conteudo::before` com cerca de 12px de altura, raio de 8px, `repeating-linear-gradient(90deg, var(--cereja) 0 14px, var(--columbia) 14px 28px)` e margem inferior igual à do mockup.
  - `--erro`: escolher um tom que não se confunda com a cereja, como `#B4232A` com ícone ou texto. Registrar a escolha no comentário do token.
  - Trocar o `theme-color` (index) e o `theme_color`/`background_color` (vite).

- [ ] **Step 4: Rodar.** `npx vitest run tests/visual/paleta.test.ts` → PASS. Depois `npm test` e `npm run build` → tudo verde. Se algum teste antigo conferia uma cor, atualizar para o valor novo.

- [ ] **Step 5: Commit.** `git commit -m "Paleta Puff: tokens novos, fundo azul-gelo e listras"` (só os arquivos da tarefa).

### Task 2: Cores das áreas, das categorias e migração

**Files:**
- Create: `src/modulos/financas/nucleo/coresAntigas.ts`
- Modify: `src/visual/areas.ts`, `src/modulos/financas/nucleo/categoriasIniciais.ts`, `src/modulos/financas/nucleo/calculos.ts` (`COR_SEM_CATEGORIA`), `src/modulos/financas/telas/Categorias.tsx` (`COR_FINANCAS`), `src/modulos/financas/telas/usoFinancas.ts`
- Test: `tests/modulos/financas/coresAntigas.test.ts` (novo)

**Interfaces:**
- Produces: `TROCA_DE_CORES: Readonly<Record<string, string>>` (hex antigo em maiúsculas → hex novo) e `async function migrarCoresAntigas(db: Banco): Promise<number>` (devolve quantas categorias mudaram), as duas em `coresAntigas.ts`.

- [ ] **Step 1: Escrever os testes** em `tests/modulos/financas/coresAntigas.test.ts`, usando `bancoPronto` de `tests/ajudantes` e `repositoriosFinancas`:
  - `test('troca as cores padrão antigas pelas novas')`: categoria com `#E46F8E` → `#3F6E9E`; `#7A1F3D` → `#8E1825`; devolve 2.
  - `test('aceita o hex em minúsculas do seletor de cor')`: `#e46f8e` → `#3F6E9E`.
  - `test('não toca em cor escolhida à mão')`: `#123456` continua igual.
  - `test('rodar de novo não muda nada nem marca sincronização')`: a segunda chamada devolve 0 e o `atualizadoEm` das categorias não muda.
  - `test('categorias iniciais novas já nascem com as cores novas')`: depois de `garantirCategoriasIniciais`, `cat:moradia` tem a cor `#8E1825` e `cat:alimentacao` tem `#3F6E9E`.

- [ ] **Step 2: Rodar e ver falhar.** `npx vitest run tests/modulos/financas/coresAntigas.test.ts` → FAIL ("Cannot find module").

- [ ] **Step 3: Implementar.**
  - `areas.ts`: a tabela do spec 4.4 (hoje e calendário `#8E1825`/`#F3DADD`; finanças `#3F6E9E`/`#DCE7F3`; faculdade `#C98A9A`/`#F4E3E7`; trabalho `#D9A62E`/`#FFF3CC`; acadêmica `#7D6BB0`/`#E7E3F3`; estudos `#5E9A86`/`#DDEFE8`; saúde `#D9825B`/`#F8E2D7`; relatórios `#8C7B74`/`#ECE6E3`). Conferir o contraste das bolinhas sobre `#EEF3F9` e `#FFFFFF` (≥ 3:1 para elemento gráfico). Se ajustar algum tom, registrar no comentário da tabela.
  - `TROCA_DE_CORES`: `#7A1F3D→#8E1825`, `#E46F8E→#3F6E9E`, `#F2A3B8→#C98A9A`, `#E8B64C→#D9A62E`, `#A88BD0→#7D6BB0`, `#8DB38A→#5E9A86`, `#EE9873→#D9825B`, `#BFA79B→#8C7B74`. Se a Tarefa 2 ajustar algum tom das áreas, usar aqui o valor final.
  - `migrarCoresAntigas`: lista as categorias pelo repositório. Para cada uma cuja `cor.toUpperCase()` esteja em `TROCA_DE_CORES`, chama `repo.atualizar(id, { cor })`, que já registra a alteração para sincronizar.
  - As categorias iniciais e as constantes `COR_SEM_CATEGORIA` e `COR_FINANCAS` passam a usar as cores novas (via `TROCA_DE_CORES` ou literais novos).
  - `usoFinancas.ts`: `garantirUmaVez` encadeia `garantirCategoriasIniciais(db).then(() => migrarCoresAntigas(db))`.

- [ ] **Step 4: Rodar.** O arquivo novo → PASS; `npm test` → verde (os testes que usam `#E46F8E` como cor de fixture continuam válidos, porque são só dados).

- [ ] **Step 5: Commit.** `git commit -m "Paleta Puff: cores das áreas e migração das cores das categorias"`

### Task 3: Verificar e publicar a Etapa 1

- [ ] **Step 1:** Subir o app com `preview_start` (config do `.claude/launch.json`) e olhar Hoje, Finanças (Resumo, Movimentações e Categorias), Configurações e Boas-vindas, em desktop e com `resize_window` mobile. Conferir: nada de rosa dominante, listras no topo, botão cereja com texto branco, gráficos legíveis (receitas verde-sálvia × despesas azul; se ficarem confusos, despesas em cereja, conforme o spec 4.4). Console sem erros.
- [ ] **Step 2:** Mandar capturas para a dona e **esperar o ok**. Os ajustes que ela pedir entram como commits nesta etapa.
- [ ] **Step 3:** Com o ok, `git push` na `main`.

---

## Etapa 2 — Droide no lugar do caracol

### Task 4: Componente `Droide`

**Files:**
- Create: `src/visual/componentes/Droide.tsx`
- Modify: `src/visual/componentes.css` (animações)
- Test: `tests/visual/droide.test.tsx` (novo)

**Interfaces:**
- Produces: `export type Humor = 'feliz' | 'tranquilo' | 'preocupado'` e `export function Droide(props: { tamanho?: number; humor?: Humor; className?: string; titulo?: string }): JSX.Element`. O `tamanho` padrão é 60 e define a largura; a altura é `tamanho * 64 / 60`. A raiz é um `<svg viewBox="0 0 60 64">` com `data-mascote="droide"` e `data-humor={humor}`.

- [ ] **Step 1: Escrever os testes:**
  - `test('sem título é decorativo')`: o `svg` tem `aria-hidden="true"` e nenhum `role`.
  - `test('com título vira imagem')`: `getByRole('img', { name: 'Droide' })`.
  - `test('humor padrão é tranquilo')`: `data-humor="tranquilo"`.
  - `test('preocupado tem a luz que pisca e a gotinha')`: existe `.droide-luz-pisca` e existe `.droide-gota`.
  - `test('feliz tem a estrelinha e pula')`: existe `.droide-estrela` e o `svg` tem a classe `droide-pula`.
  - `test('animações só sem preferência por menos movimento')`: lê `componentes.css` e confere que cada `animation:` das classes `droide-` aparece depois de `@media (prefers-reduced-motion: no-preference)` e dentro desse bloco, e que nenhuma usa `infinite`.

- [ ] **Step 2: Rodar e ver falhar.** `npx vitest run tests/visual/droide.test.tsx` → FAIL.

- [ ] **Step 3: Implementar.** Copiar a geometria dos grupos `d1-base`, `d1-feliz`, `d1-tranquilo` e `d1-preocupado` de `droide-v2.html`, com as cores do spec 5.1:
  - corpo e pernas `#FFFFFF`;
  - cúpula `#C8D9EC`;
  - faixas, pés e painel pequeno `#8E1825`;
  - painel escuro, olho e contorno `#3D2722`;
  - luzes `#FFEDAD`;
  - bochecha `#F2C9CD`;
  - luz da antena: manteiga no feliz, `#C8D9EC` no tranquilo e `#8E1825` no preocupado.

  Animações em `componentes.css`, dentro do bloco `no-preference` que já existe: `.droide-pula` (um pulo de cerca de 0,8s, `transform-origin: 50% 100%`, uma vez) e `.droide-luz-pisca` (opacidade, `animation-iteration-count: 3`).

- [ ] **Step 4: Rodar.** O arquivo → PASS; `npm test` → verde.

- [ ] **Step 5: Commit.** `git commit -m "Droide: componente com três humores"`

### Task 5: Droide em todo lugar do caracol

**Files:**
- Modify: `src/casco/Casco.tsx`, `src/telas/BoasVindas.tsx`, `src/visual/componentes/EstadoVazio.tsx`, `src/visual/componentes/SemanaRastro.tsx`, `src/visual/componentes.css`, `README.md` (linha 114)
- Delete: `src/visual/componentes/Caracol.tsx`
- Test: `tests/visual/componentes.test.tsx`, `tests/visual/paleta.test.ts`

**Interfaces:**
- Consumes: `Droide`, `Humor` (Tarefa 4).

- [ ] **Step 1: Escrever os testes:**
  - Em `componentes.test.tsx`: `test('EstadoVazio mostra o droide tranquilo')` → `container.querySelector('[data-mascote="droide"]')` tem `data-humor="tranquilo"`. `test('SemanaRastro põe o droide no dia de hoje')` → existe `.droide-no-rastro [data-mascote="droide"]`.
  - Em `paleta.test.ts`: `test('o caracol saiu do app')` → nenhum arquivo de `src/` contém `Caracol` ou `caracol`; remover a exceção de `Caracol.tsx` da lista do primeiro teste.

- [ ] **Step 2: Rodar e ver falhar** os testes novos.

- [ ] **Step 3: Implementar.**
  - Menu: `<Droide tamanho={40} />`.
  - Boas-vindas: `<Droide tamanho={112} humor="feliz" />`.
  - EstadoVazio: `<Droide tamanho={88} />`.
  - SemanaRastro: `<Droide tamanho={38} />`, para caber no espaço de 52×40. Renomear `.caracol-no-rastro` para `.droide-no-rastro` e `caracol-chega` para `droide-chega`, e ajustar o `left` (`- 31px`) ao centro da nova largura. O rastro passa a usar as cores novas: contínuo em `#8E1825` e pontilhado em `#C8D9EC`.
  - Comentários que dizem "caracol" passam a dizer "droide".
  - Apagar `Caracol.tsx`.
  - README: "(droide, cartão, semana)".

- [ ] **Step 4: Rodar.** `npm test` → verde.

- [ ] **Step 5: Commit.** `git commit -m "Droide substitui o caracol em todo o app"`

### Task 6: Ícones do app

**Files:**
- Create: `public/icones/droide.svg`, `scripts/gerar-icones.mjs`
- Modify: `public/icones/icone-192.png`, `public/icones/icone-512.png`, `public/icones/apple-touch-icon.png`, `index.html`, `vite.config.ts`, `package.json` (devDependency e script `icones`)
- Delete: `public/icones/caracol.svg`
- Test: `tests/visual/paleta.test.ts`

- [ ] **Step 1: Escrever o teste** `test('ícones apontam para o droide')`: `index.html` contém `icones/droide.svg`; `vite.config.ts` contém `icones/droide.svg` em `includeAssets`; `public/icones/droide.svg` existe e `public/icones/caracol.svg` não existe.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - `droide.svg`: o droide tranquilo, sobre um quadrado arredondado `#EEF3F9`.
  - `scripts/gerar-icones.mjs` gera os PNGs com `sharp` (devDependency). O de 512 *maskable* deixa o droide dentro do círculo seguro central de 80%. O apple-touch tem 180×180 e fundo opaco.
  - Script npm `"icones": "node scripts/gerar-icones.mjs"`. Rodar uma vez e versionar os PNGs.
  - Atualizar as referências e apagar `caracol.svg`.
- [ ] **Step 4: Rodar.** `npm test` e `npm run build` → verdes. Abrir os três PNGs com a ferramenta Read e conferir a imagem.
- [ ] **Step 5: Commit.** `git commit -m "Ícones do app com o droide"`

### Checkpoint: verificar e publicar a Etapa 2

- [ ] **Verificar e publicar a Etapa 2:** usar `preview_start`, olhar o menu, as boas-vindas (abrir em perfil limpo ou pela rota), um estado vazio e a semana em Hoje, em desktop e mobile. Mandar as capturas, **esperar o ok** e fazer `git push`.

---

## Etapa 3 — Narrador no Resumo

### Task 7: `fraseDoMes`

**Files:**
- Create: `src/modulos/financas/nucleo/frase.ts`
- Test: `tests/modulos/financas/frase.test.ts` (novo; reusar os ajudantes `conta`, `mov`, `rec`, `desp`, `transf`, `regra` e `cat` no estilo de `calculos.test.ts`)

**Interfaces:**
- Consumes: `gastosPorCategoria` e `totaisDoPeriodo` (de `calculos.ts`), `ocorrenciasPendentes` (de `recorrencia.ts`), `formatarReais`, `mesDe`, `primeiroDiaDoMes` e `ultimoDiaDoMes`.
- Produces:
  ```ts
  export type Humor = 'feliz' | 'tranquilo' | 'preocupado';
  export type Bip = 'Bip-bup!' | 'Bip.' | 'Bip… bup?';
  export interface Parte { texto: string; destaque?: boolean }
  export interface FraseDoMes { humor: Humor; bip: Bip; partes: Parte[] }
  export function sobraDoMes(dados: DadosFinancas, mes: MesISO, hoje: DiaISO): { receitas: number; despesas: number; temLancamento: boolean };
  export function fraseDoMes(dados: DadosFinancas, mes: MesISO, hoje: DiaISO): FraseDoMes;
  ```
  O `Humor` tem os mesmos valores do `Humor` do `Droide`. O texto completo é `partes.map(p => p.texto).join('')`.

- [ ] **Step 1: Escrever os testes.** Para estes testes, `hoje = '2026-12-15'` e o mês fechado é `'2026-11'`. Valores em centavos. `texto(f)` junta as partes; `R(x)` é `formatarReais(x)`.
  - `fechado feliz`: receita 300000 e despesa 50000 em `cat:mercado` (filha de `cat:alimentacao` "Alimentação") em novembro → `humor 'feliz'`, `bip 'Bip-bup!'`, texto `` `Novembro fechou no azul: sobraram ${R(250000)}. O que mais pesou foi Alimentação.` ``.
  - `fechado empatado`: receita 100000 e despesa 96000 → `'tranquilo'`, `'Bip.'`, `'Novembro fechou empatado, quase sem sobra. O que mais pesou foi …'`.
  - `fechado no vermelho`: receita 100000 e despesa 150000 → `'preocupado'`, `'Bip… bup?'`, `` `Novembro fechou no vermelho: faltaram ${R(50000)}. Mês novo, chance nova. O que mais pesou foi …` ``.
  - `sem receita, limite de R$ 20`: despesa 1500 → `'tranquilo'`; despesa 2500 → `'preocupado'`.
  - `atual feliz soma prevista e recorrente pendente do mês`: receita efetivada 100000 em 01/12, despesa efetivada 5000 em `cat:moradia` em 02/12, despesa prevista 20000 em 20/12 e regra mensal de despesa de 10000 no dia 25 → sobra 65000 → texto `` `Dezembro vai fechar no azul: devem sobrar ${R(65000)}. Até agora, o que mais pesou foi Moradia.` ``. A prevista e a pendente entram na sobra, mas não no "mais pesou", que só conta efetivadas.
  - `atual empatado`: texto começa com `'Dezembro deve fechar empatado, quase sem sobra.'`.
  - `atual apertado`: termina a primeira frase com `` `a previsão é faltar ${R(x)}. Com calma a gente ajeita.` ``.
  - `atrasada de outro mês não entra`: regra mensal de despesa iniciada em novembro, com a ocorrência de novembro pendente → a sobra de dezembro conta só a ocorrência de dezembro.
  - `só transferência é sem lançamento`: → `'tranquilo'`, `'Bip.'`, texto `'Ainda não tem nada lançado em dezembro.'`; mês fechado sem nada → `'Novembro não teve lançamentos.'`.
  - `começo do mês só com salário previsto fala a previsão`: só uma receita prevista 300000 → humor `'feliz'`, sem complemento.
  - `"Sem categoria" nunca é a vilã`: despesa sem categoria 90000 e despesa em Moradia 10000 → complemento "Moradia"; só despesa sem categoria → sem complemento (o texto termina no ponto da primeira frase).
  - `valor e categoria vêm destacados e o valor não quebra`: a parte com o valor tem `destaque: true` e contém `' '`; a parte com o nome da categoria tem `destaque: true`.

- [ ] **Step 2: Rodar e ver falhar.** `npx vitest run tests/modulos/financas/frase.test.ts` → FAIL.

- [ ] **Step 3: Implementar.**
  - `sobraDoMes`: no mês fechado (`mes !== mesDe(hoje)`), usa as efetivadas do mês. No mês atual, soma as efetivadas do mês, as movimentações `prevista` com data no mês e as `ocorrenciasPendentes(dados, primeiroDiaDoMes(mes), ultimoDiaDoMes(mes))` de receita e despesa. `temLancamento` = houve ao menos uma receita ou despesa contada.
  - Limite do empate: `receitas > 0 ? receitas * 0.05 : 2000`, com o empate em `|sobra| <= limite`.
  - O nome do mês é o mês por extenso com inicial maiúscula.
  - As frases são as do spec 6.2.
  - O complemento é o primeiro item de `gastosPorCategoria` com `categoriaId !== null`, com o prefixo `' O que mais pesou foi '` (fechado) ou `' Até agora, o que mais pesou foi '` (atual), seguido do nome destacado e de `'.'`.

- [ ] **Step 4: Rodar.** O arquivo → PASS; `npm test` → verde.

- [ ] **Step 5: Commit.** `git commit -m "Finanças: frase do mês para o narrador"`

### Task 8: Narrador no Resumo

**Files:**
- Create: `src/modulos/financas/telas/Narrador.tsx`
- Modify: `src/modulos/financas/telas/Resumo.tsx`, `src/modulos/financas/telas/financas.css`
- Test: `tests/modulos/financas/telas/resumo.test.tsx`

**Interfaces:**
- Consumes: `fraseDoMes`, `FraseDoMes` (Tarefa 7) e `Droide` (Tarefa 4).
- Produces: `export function Narrador({ frase }: { frase: FraseDoMes }): JSX.Element`.

- [ ] **Step 1: Escrever os testes** em `resumo.test.tsx`, com o `comDados()` existente (neste mês: receita de R$ 3.000,00 e R$ 500,00 no mercado; no mês passado: despesa de R$ 400,00 sem categoria):
  - `test('o droide conta o mês atual acima do saldo')`: `getByText('Bip-bup!')`. O balão (`.narrador-balao`) tem o texto `` `${nomeMesAtualMaiusculo} vai fechar no azul: devem sobrar ${formatarReais(250000)}. Até agora, o que mais pesou foi Alimentação.` ``. No DOM, o balão vem antes do título "Saldo total".
  - `test('a frase muda com o mês')`: clicar em "Mês anterior" → `getByText('Bip… bup?')` e o balão contém `fechou no vermelho: faltaram ${formatarReais(40000)}.` sem complemento (a despesa não tem categoria).
  - `test('o droide do narrador é decorativo')`: `.narrador [data-mascote="droide"]` tem `aria-hidden="true"` e `data-humor="feliz"`.

- [ ] **Step 2: Rodar e ver falhar.**

- [ ] **Step 3: Implementar.**
  - `Narrador`: `<div className="narrador">`, com `<Droide tamanho={66} humor={frase.humor} />` e um `<p className="narrador-balao">` contendo `<span className="narrador-bip">{bip}</span>` e as partes (`<b>` nas destacadas).
  - No `Resumo`, o `useMemo` do `painel` ganha `frase: fraseDoMes(dados, mes, hoje)`. O `<Narrador>` entra entre `.resumo-mes` e `.resumo-grade`, com a largura toda.
  - CSS em `financas.css`, seguindo o mockup `narrador-layout-v3.html` (opção A):
    - `.narrador` em flex, `align-items: flex-end`, gap de 8px;
    - balão branco com `box-shadow: inset 0 0 0 1.5px var(--borda)`, raio de 22px, padding de 12px 15px, ponta `::after` à esquerda e fonte de 14.5px;
    - `.narrador-bip` em bloco, caixa alta, 12.5px, peso 800, `--cereja`, `letter-spacing: .04em`;
    - `.narrador-balao b` em `--cereja`, peso 800, `white-space: nowrap`.

- [ ] **Step 4: Rodar.** `npm test` e `npm run build` → verdes.

- [ ] **Step 5: Commit.** `git commit -m "Finanças: droide narra o mês no Resumo"`

### Task 9: Verificar e publicar a Etapa 3

- [ ] **Step 1:** Com `preview_start`, abrir o Resumo com dados de exemplo e ver os três humores (mês atual, mês anterior e um mês sem nada), em desktop e mobile (375px). Conferir que o valor não quebra no balão estreito e que o pulinho e o pisca acontecem uma vez só. Com `prefers-reduced-motion`, nada se mexe (conferir o CSS computado com `javascript_tool`). Console sem erros.
- [ ] **Step 2:** Mandar as capturas, **esperar o ok** e fazer `git push`.
