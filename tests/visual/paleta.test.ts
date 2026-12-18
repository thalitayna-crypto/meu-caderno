import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const RAIZ = join(__dirname, '..', '..');

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosDe(caminho);
    return /\.(css|tsx?|html)$/.test(nome) ? [caminho] : [];
  });
}

const EXCECOES = ['src/modulos/financas/nucleo/coresAntigas.ts'];

const arquivos = [...arquivosDe(join(RAIZ, 'src')), join(RAIZ, 'index.html'), join(RAIZ, 'vite.config.ts')]
  .map((caminho) => ({ nome: relative(RAIZ, caminho).replaceAll('\\', '/'), texto: readFileSync(caminho, 'utf-8') }));

const ler = (nome: string) => readFileSync(join(RAIZ, nome), 'utf-8');

const CORES_ROSA = [
  '#7A1F3D', '#9B3157', '#F2A3B8', '#D9577C', '#FCE6EC', '#FCE1E9', '#FFF6F7', '#F5E1E7', '#F1CFD9',
  '#F7EEEF', '#5B3A33', '#8A6870', '#F6DDE5', '#F9D3DE', '#F8D7E1', '#EBC0C9', '#C9567E', '#FFE2A0',
  '#E46F8E', '#E8B64C', '#A88BD0', '#8DB38A', '#EE9873', '#BFA79B',
];

test('nenhuma cor da paleta rosa sobrou', () => {
  const achados = arquivos
    .filter((a) => !EXCECOES.includes(a.nome))
    .flatMap((a) => CORES_ROSA.filter((cor) => a.texto.toUpperCase().includes(cor)).map((cor) => `${a.nome}: ${cor}`));
  expect(achados).toEqual([]);
});

test('nenhum token antigo sobrou', () => {
  const antigos = ['--vinho', '--morango', '--rosinha', '--leite', '--cacau', '--linha', '--tracejado', '--fundo:'];
  const achados = arquivos.flatMap((a) => antigos.filter((t) => a.texto.includes(t)).map((t) => `${a.nome}: ${t}`));
  expect(achados).toEqual([]);
});

test('tokens "bordô de vestido" definidos', () => {
  const tokens = ler('src/visual/tokens.css');
  for (const t of ['--gelo: #FAF6F7', '--cereja: #5E1428', '--columbia: #F4C9D4', '--chocolate: #2E0F19', '--manteiga: #FFE29A', '--lilas: #9B7BD4']) {
    expect(tokens).toContain(t);
  }
});

test('theme-color bordô (a faixa do topo) e fundo gelo rosado', () => {
  expect(ler('index.html')).toContain('content="#5E1428"');
  const vite = ler('vite.config.ts');
  expect(vite).toContain("background_color: '#FAF6F7'");
  expect(vite).toContain("theme_color: '#5E1428'");
});

test('o caracol saiu do app', () => {
  const achados = arquivos.filter((a) => /caracol/i.test(a.texto)).map((a) => a.nome);
  expect(achados).toEqual([]);
});

test('ícones apontam para o coração TL', () => {
  expect(ler('index.html')).toContain('icones/coracao-tl.svg');
  expect(ler('vite.config.ts')).toContain("'icones/coracao-tl.svg'");
  expect(existsSync(join(RAIZ, 'public/icones/coracao-tl.svg'))).toBe(true);
  expect(existsSync(join(RAIZ, 'public/icones/caracol.svg'))).toBe(false);
});

test('botão secundário dentro da folha "Mais" se destaca do fundo da folha', () => {
  // A folha é branca e o botão secundário é lilás-claro: nunca a mesma cor.
  expect(ler('src/casco/casco.css')).toMatch(/\.folha \{[^}]*background: var\(--branco\)/);
  expect(ler('src/visual/componentes.css')).toMatch(/\.botao-secundario \{[^}]*background: var\(--lilas-claro\)/);
});

test('cartões de destaque têm contorno e sombra para não sumirem no fundo gelo', () => {
  const contorno = /box-shadow: inset 0 0 0 1(\.5)?px var\(--columbia\), var\(--sombra-cartao\)/;
  expect(ler('src/modulos/financas/telas/financas.css')).toMatch(/\.resumo-saldo \{[^}]*box-shadow: inset 0 0 0 1\.5px [^;]*, var\(--sombra-cartao\)/);
  expect(ler('src/telas/telas.css')).toMatch(new RegExp(`\\.cartao-disponivel \\{[^}]*${contorno.source}`));
});

test('a barra do celular cabe numa linha com qualquer número de áreas prontas', () => {
  const css = ler('src/casco/casco.css');
  expect(css).toMatch(/\.barra \{[^}]*grid-auto-flow: column; grid-auto-columns: minmax\(0, 1fr\)/);
  expect(css).not.toMatch(/\.barra \{[^}]*repeat\(3, 1fr\)/);
});

test('Estudos, Saúde e Estágio sem verde', () => {
  const verdes = /#(4E8A76|2A9D8F|1D6672|134A53|165B53|24594A|2BA39A|DDF1EE|DCEEF0|DDEFE8)\b/i;
  const achados = arquivos.filter((a) => /modulos[\\/](estudos|saude|estagio)/.test(a.nome) && verdes.test(a.texto)).map((a) => a.nome);
  expect(achados).toEqual([]);
});
