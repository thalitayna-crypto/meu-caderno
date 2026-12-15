// Gera os ícones PNG do app a partir de public/icones/droide.svg.
// Fundo gelo opaco e o droide dentro do círculo seguro central de 80% (serve também como "maskable").
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const pasta = new URL('../public/icones/', import.meta.url);
const svg = readFileSync(new URL('droide.svg', pasta));
const saidas = [['icone-192.png', 192], ['icone-512.png', 512], ['apple-touch-icon.png', 180]];

for (const [nome, lado] of saidas) {
  await sharp(svg, { density: Math.ceil((lado / 100) * 72) * 2 })
    .resize(lado, lado)
    .flatten({ background: '#EEF3F9' })
    .png()
    .toFile(fileURLToPath(new URL(nome, pasta)));
  console.log(`ok ${nome}`);
}
