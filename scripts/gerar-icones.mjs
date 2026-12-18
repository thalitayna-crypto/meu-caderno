// Gera os ícones PNG do app a partir de public/icones/coracao-tl.svg (o coração rosa com TL).
// Fundo bordô opaco, como a barra do topo; o coração ocupa 62% da largura, dentro do círculo seguro
// central de 80% (serve também como "maskable"), com o centro de massa do coração no centro do ícone.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const pasta = new URL('../public/icones/', import.meta.url);
const svg = readFileSync(new URL('coracao-tl.svg', pasta));
const saidas = [['icone-192.png', 192], ['icone-512.png', 512], ['apple-touch-icon.png', 180]];
// viewBox 0 0 42 40; centro de massa do coração em (21, 16.5).
const LARGURA = 0.62, CENTRO_Y = 16.5 / 40;

for (const [nome, lado] of saidas) {
  const w = Math.round(lado * LARGURA);
  const h = Math.round((w * 40) / 42);
  const coracao = await sharp(svg, { density: Math.ceil((w / 42) * 72) * 2 }).resize(w, h).png().toBuffer();
  await sharp({ create: { width: lado, height: lado, channels: 4, background: '#5E1428' } })
    .composite([{ input: coracao, left: Math.round((lado - w) / 2), top: Math.round(lado / 2 - h * CENTRO_Y) }])
    .flatten({ background: '#5E1428' })
    .png()
    .toFile(fileURLToPath(new URL(nome, pasta)));
  console.log(`ok ${nome}`);
}
