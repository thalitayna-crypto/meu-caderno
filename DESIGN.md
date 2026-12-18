---
name: Thali's Life
description: Caderno pessoal com barra de babado, página branco-gelo e o vinho levando títulos e ações.
colors:
  gelo: "#FAF6F7"
  branco: "#FFFFFF"
  rosa-babado: "#F4C9D4"
  rosa-claro: "#FBEAF0"
  borda-rosada: "#EEDFE6"
  vinho: "#5E1428"
  vinho-hover: "#7A1D36"
  tinta: "#2E0F19"
  tinta-suave: "#6E4552"
  lilas: "#9B7BD4"
  lilas-claro: "#EEE7FA"
  lilas-escuro: "#4B2F7A"
  lilas-dia: "#8E6CC8"
  manteiga: "#FFE29A"
  receita: "#2E6B55"
  erro: "#C2410C"
typography:
  display:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "clamp(40px, 6vw, 60px)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "21px"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 650
    lineHeight: 1.2
  numero:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  campo: "14px"
  cartao: "22px"
  pilula: "999px"
spacing:
  margem: "44px"
  margem-celular: "20px"
  secao: "22px"
components:
  button-primary:
    backgroundColor: "{colors.vinho}"
    textColor: "{colors.branco}"
    rounded: "{rounded.pilula}"
    padding: "10px 18px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.vinho-hover}"
  button-secondary:
    backgroundColor: "{colors.lilas-claro}"
    textColor: "{colors.vinho}"
    rounded: "{rounded.pilula}"
    padding: "10px 18px"
  button-danger:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.erro}"
    rounded: "{rounded.pilula}"
    padding: "10px 18px"
  card:
    backgroundColor: "{colors.branco}"
    rounded: "{rounded.cartao}"
    padding: "22px 24px"
  card-destaque:
    backgroundColor: "{colors.rosa-claro}"
    rounded: "{rounded.cartao}"
    padding: "20px 22px"
  input:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.campo}"
    padding: "10px 14px"
  top-bar:
    backgroundColor: "{colors.lilas}"
    textColor: "{colors.lilas-escuro}"
    height: "68px"
    padding: "0 28px"
  tab-active:
    backgroundColor: "{colors.vinho}"
    textColor: "#FFF4F6"
    rounded: "{rounded.pilula}"
    padding: "8px 10px"
  chip-dia:
    backgroundColor: "{colors.branco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pilula}"
    padding: "9px 0 10px"
  chip-dia-hoje:
    backgroundColor: "{colors.rosa-babado}"
    textColor: "{colors.vinho}"
---

# Design System: Thali's Life

## Overview
**Creative North Star: "Bordô de vestido"**

Thali's Life é um caderno pessoal que veste um vestido de festa só na barra: uma faixa bordô no topo com a marca (coração rosa com o monograma TL), uma fita rosa de 9px e um babado recortado em semicírculos pendurado sobre uma página gelo rosado. Tudo abaixo do babado é papel calmo: cartões brancos com contorno rosado, títulos em Young Serif e o vinho reservado para o que conduz o olhar (títulos, a aba aberta, os botões). O Droide Cúpula continua como narrador do dia, dentro de um recado com borda tracejada lilás.

O sistema recusa o painel de produtividade cinza e a vitrine toda em vinho do Pinterest. O fundo é claro por escolha da dona do app; o vinho aparece como tinta e como a barra do topo, nunca como chão de página. Cantos sempre arredondados, sem cantos recortados, sem faixa listrada em movimento, sem etiquetas em caixa-alta acima dos títulos e sem listras laterais em cartões.

O movimento é um só, autoral: a pílula vinho desliza de uma aba para a outra quando a área muda, e a página sobe uma vez ao trocar de rota. Com "menos movimento" ligado, nada se move.

**Key Characteristics:**
- Barra bordô fixa no topo, fita rosa e babado recortado: o único ornamento do app.
- Fundo branco-gelo; cartões brancos com contorno rosado e sombra discreta.
- Vinho (#5E1428) para títulos, aba ativa e ações; nunca como fundo de página.
- Young Serif para títulos, Figtree com números tabulares para tudo o mais, inclusive dinheiro.
- Cada aba do topo tem seu ícone lucide de traço 1.75.
- Divisórias pontilhadas rosa de 1.5px.
- Cada área mantém sua cor de identidade em bolinhas, marcadores e etiquetas.

## Colors
Paleta de papelaria: gelo e branco como papel, rosa e lilás como enfeite, vinho e tinta escura como escrita.

### Primary
- **Vinho** (#5E1428): títulos de página e de seção em cartões, pílula da aba aberta, botão principal, botão flutuante, links, anel de foco (2.5px). Hover do botão em **Vinho Aceso** (#7A1D36).

### Secondary
- **Lilás** (#9B7BD4): sinal da sincronização, tracejado interno da moldura da agenda e do recado do droide.
- **Lilás Claro** (#EFE6FA): fundo do botão secundário.
- **Lilás Escuro** (#4F2B80): texto do botão secundário.
- **Rosa da Barra** (#F3D3DC / #FBE0E7): texto e ícones das abas inativas e o nome da marca sobre a faixa bordô.
- **Lilás do Dia** (#8E6CC8): só o dia da semana dentro da saudação de Hoje.

### Tertiary
- **Rosa do Babado** (#F4C9D4): fita sob a barra, babado, divisórias pontilhadas, contorno da moldura, pílula do dia de hoje, seleção de texto.
- **Rosa Claro** (#FBEAF0): fundo do cartão de dinheiro e do recado do droide, pílula de opção marcada.
- **Manteiga** (#FFE29A): luz do droide e humor "feliz"; acento, nunca fundo de bloco.

### Neutral
- **Gelo** (#FAF6F7): chão de todas as páginas.
- **Branco** (#FFFFFF): cartões, campos, folhas, barra inferior do celular.
- **Borda Rosada** (#F0DDE3): contorno de cartões, campos e pílulas de opção.
- **Tinta** (#2E0F19): texto principal.
- **Tinta Suave** (#6E4552): texto secundário, notas, dias passados.
- **Receita** (#2E6B55): valores positivos de dinheiro.
- **Erro** (#C2410C): erros e valores negativos, sempre com texto explicando.

Cores de identidade por área (em `src/visual/areas.ts`, cor forte / tom claro): Hoje e Calendário usam o vinho; Finanças #3F6E9E / #DCE7F3; Faculdade #AD6B7D / #F4E3E7; Trabalho #A87A12 / #FFF3CC; Vida acadêmica #7D6BB0 / #E7E3F3; Estudos lavanda #7B4BB5 / #EFE6FA; Saúde framboesa #B83E5C / #FCE6EA (azul Hapvida #1939AC quando o plano é Hapvida); Estágio azul-marinho #2F4F8F / #E2E9F6. Nenhuma área usa verde.

### Named Rules
**The Vinho é Tinta Rule.** O vinho escreve e age (títulos, botões, links) e veste a barra do topo; ele nunca vira o fundo de uma página ou de um cartão grande.

**The Erro Não é Vinho Rule.** Negativo e erro usam o laranja-tijolo #C2410C, nunca o vinho da marca, para a ação principal não parecer um alarme.

**The Cor de Área Rule.** A cor de uma área aparece em bolinhas, marcadores e etiquetas daquela área; o cromo do app (barra, botões, títulos) continua bordô e rosa em todas as áreas. A exceção é o cabeçalho da área (FaixaArea), que veste o tom da área.

## Typography
**Display Font:** Young Serif (Georgia como reserva), peso 400 único: um serifado de cartaz, macio e redondo, que dá o tom de caderno aos títulos.
**Body Font:** Figtree Variable (system-ui como reserva), com `tabular-nums` ligado no corpo inteiro para datas, horas e valores alinharem.

### Hierarchy
- **Display** (Young Serif 400, clamp(40px, 6vw, 60px), altura 1.02, -0.01em): só a saudação de Hoje, em vinho.
- **Headline** (Young Serif 400, 30px, altura 1.1): título de página, em vinho.
- **Title** (Young Serif 400, 21px; 18px em `.titulo-secao` comum): títulos de cartão, moldura, recado do droide (20px).
- **Body** (Figtree 400, 15.5px, altura 1.5; resumo da saudação 17px até 60ch): texto corrido.
- **Label** (Figtree 650 a 700, 12px a 14.5px): abas (13.5px/650), botões (14.5px/700), rótulos de campo (14.5px/700), etiquetas (12px/700).
- **Número** (Figtree 800, 28px, tabular): o valor em destaque do recado do droide; horas da agenda em Figtree 800 14px vinho.

### Named Rules
**The Dinheiro em Sans Rule.** Valores e números nunca usam o serifado: Figtree com números tabulares, peso 700 a 800. A dona do app recusou números em serifa.

**The Sem Sobretítulo Rule.** Nenhum rótulo pequeno em caixa-alta acima de títulos; o título em Young Serif se apresenta sozinho.

## Layout
- Conteúdo centralizado até 1160px; margem lateral de 44px (`--margem`), 20px abaixo de 900px.
- Corpo de páginas em coluna com intervalo de 22px; cabeçalho de página com 34px acima.
- Hoje no computador: saudação à esquerda e recado do droide em coluna de 380px à direita; abaixo, agenda e cartão de dinheiro em grade 5fr / 6fr com intervalo de 20px. No celular empilha: saudação, semana, agenda, dinheiro, droide.
- Semana: grade de 7 pílulas com intervalo de 8px (3px no celular).
- Pontos de quebra: 900px (barra de ícones embaixo, folhas sobem de baixo) e 1300px (abaixo disso só a aba aberta mostra o nome).
- Botão flutuante fixo a 32px do canto; no celular vira círculo de 52px acima da barra inferior.

## Elevation & Depth
Um degrau só: cartões brancos levantam pouco do gelo; folhas, avisos e menus flutuam um pouco mais. Botões vinho carregam uma sombra colorida curta embaixo.

**Shadow Vocabulary:**
- **sombra-cartao** (`0 1px 2px rgba(74,20,40,.04), 0 8px 22px rgba(74,20,40,.06)`): cartões, moldura da agenda, cartão de dinheiro.
- **sombra** (`0 1px 2px rgba(74,20,40,.06), 0 16px 40px rgba(74,20,40,.12)`): folhas de formulário, aviso de atualização, lista "Em breve", boas-vindas.
- **sombra-vinho** (`0 6px 14px -6px rgba(107,24,48,.55)`): botão principal e pílula da aba ativa; o flutuante usa `0 12px 26px -8px rgba(107,24,48,.5)`.

### Named Rules
**The Sombra Tingida Rule.** Toda sombra é tingida de vinho-escuro (rgba 74,20,40 ou 107,24,48), nunca preto puro.

## Shapes
- Cartões e folhas: 22px. Campos: 14px. Botões, abas, etiquetas, pílulas de dia e de opção: pílula (999px). Ícone de configurações e sinais: círculo.
- Contornos de 1.5px: rosa (#EEDFE6) nos cartões e campos, rosa do babado na moldura.
- Divisórias entre itens: 1.5px pontilhado rosa (#F4C9D4).
- Tracejado lilás para o que é "de dentro": 1.5px na moldura interna da agenda, 2px no recado do droide.
- O babado é feito de semicírculos (raio 15px a cada 32px; 11px a cada 24px no celular) e existe só sob a barra do topo.

### Named Rules
**The Babado Único Rule.** O recorte em semicírculos aparece uma vez, sob a barra do topo; nenhum cartão, botão ou divisória repete o babado.

**The Canto Redondo Rule.** Nenhum canto recortado ou chanfrado; todo canto é arredondado.

## Components

### Barra do topo (assinatura)
Faixa bordô de 68px (56px no celular), fixa ao rolar, com borda inferior rosa de 9px (7px no celular) e o babado de 16px pendurado. Marca à esquerda: coração rosa com "TL" em vinho (bate ao passar o mouse) e "Thali's Life" em Young Serif 23px, "Life" em rosa; abas no centro; sincronização e configurações à direita. Cada aba é ícone lucide (20px, traço 1.75) mais nome em Figtree 13.5px/650, rosa-claro #F3D3DC. Hover: fundo branco 12% e texto branco, ícone sobe 2px e gira -6°. A aba aberta fica sobre a pílula rosa, texto vinho; a pílula desliza (420ms, `cubic-bezier(.16,1,.3,1)`) até a nova aba. Abaixo de 1300px só a aba aberta mostra o nome; as outras guardam o nome para leitores de tela.

### Cabeçalho das áreas (FaixaArea)
`src/visual/componentes/FaixaArea.tsx`, usado em Finanças, Calendário, Faculdade, Trabalho, Vida acadêmica, Estudos, Saúde e Estágio. Cartão no tom da área com moldura dupla: borda cheia de 1.5px na cor da área a 50% por fora e tracejado de 1.5px a 38% por dentro, raio 26px. Ícone lucide da área (26px, branco) num círculo de 54px na cor da área, que entra girando uma vez. Título em Young Serif e subtítulo em Figtree 14.5px/650, os dois na cor da área escurecida. À direita, o que for próprio da área: o selo III/IV do Estágio, a logo do Hapvida na Saúde, a logo da escola no Trabalho.

### Barra inferior do celular
Abaixo de 900px as abas somem e uma barra branca 96% com desfoque de 8px e borda superior rosa fica embaixo. Uma coluna por área mais "Mais"; item com ícone vinho sobre rótulo 11.5px/650. Ativo: pílula vinho de 18px de raio, texto claro. "Mais" abre uma folha de baixo com a lista vertical de áreas, ícones vinho, item ativo em pílula vinho.

### Botões
Pílulas de 10px 18px, Figtree 14.5px/700, sem sublinhado. Principal: vinho, texto branco, sombra vinho; hover #7A1D36. Secundário: lilás claro, texto vinho; hover #E2D6F7. Perigo: branco, texto erro, contorno interno 1.5px #F3C9B8. Pressionado: escala .97 (só sem "menos movimento"). Desabilitado: opacidade .5. Flutuante: principal fixo, 14px 24px, 16px.

### Cartões
Branco, raio 22px, 22px 24px, contorno 1.5px #EEDFE6, sombra-cartao. Variante destaque (cartão de dinheiro): rosa claro com contorno interno rosa do babado e título Young Serif 21px vinho.

### Moldura da agenda (assinatura)
Moldura dupla: branca com borda rosa 1.5px e 6px de folga, dentro dela um tracejado lilás 1.5px com raio 16px. Compromissos em grade 52px / texto / etiqueta, separados por pontilhado rosa; hora em Figtree 800 vinho.

### Semana
Sete pílulas brancas com contorno interno #EEDFE6: dia abreviado 12.5px, número 19px/700, até três bolinhas de 5px nas cores das áreas. Hoje: rosa do babado, texto vinho, sem contorno. Dias passados em tinta suave. O droide anda num rastro abaixo da semana.

### Recado do droide
Rosa claro com tracejado lilás de 2px, raio 22px, droide à esquerda. Abre com uma frase em Young Serif 20px vinho; destaques em negrito vinho; valor em Figtree 800 28px vinho.

### Campos e folhas
Campos brancos, contorno 1.5px #EEDFE6, raio 14px, 10px 14px; foco com contorno vinho 2.5px; inválido com borda erro. Rótulo 14.5px/700 acima. Pílulas de opção: branco com contorno; marcada em rosa claro, contorno rosa, texto vinho. Folhas de formulário: brancas, raio 22px, até 520px, centralizadas sobre véu vinho-escuro 35%; no celular sobem de baixo com cantos de cima arredondados e botões presos ao pé.

## Do's and Don'ts

### Do:
- **Do** usar o gelo (#FAF6F7) como chão de toda página e o branco (#FFFFFF) para cartões, campos e folhas.
- **Do** reservar o vinho (#5E1428) para títulos, aba ativa, botões, links e foco.
- **Do** dar a cada aba do topo e da barra do celular um ícone lucide de traço 1.75.
- **Do** separar itens de lista com 1.5px pontilhado rosa (#F4C9D4).
- **Do** escrever valores de dinheiro em Figtree com números tabulares, peso 700 a 800.
- **Do** manter a cor de identidade de cada área em bolinhas, marcadores e etiquetas.
- **Do** desligar todo movimento sob `prefers-reduced-motion`, e animar a subida da página com `top`, não `transform`, para não prender o botão flutuante.

### Don't:
- **Don't** pintar páginas ou faixas grandes de vinho.
- **Don't** usar cantos recortados ou chanfrados; todo canto é arredondado.
- **Don't** pôr uma faixa listrada em movimento no topo nem repetir o babado fora da barra.
- **Don't** colocar sobretítulos em caixa-alta acima dos títulos.
- **Don't** usar listras laterais coloridas em cartões, avisos ou itens de lista.
- **Don't** escrever números e valores em Young Serif.
- **Don't** usar o vinho para erro ou valor negativo; isso é #C2410C com texto explicando.
- **Don't** usar sombras pretas puras; toda sombra é tingida de vinho-escuro.
