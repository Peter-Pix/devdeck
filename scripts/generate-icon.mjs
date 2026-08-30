/**
 * generate-icon.mjs — Vytvoří app/icon.png (32×32 favicon, dark + gold accent)
 * Launchpad raketa. Používá sharp (SVG → PNG), stejná designová paleta jako OG.
 *
 * Spuštění:  node scripts/generate-icon.mjs
 */
import sharp from 'sharp';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'app', 'icon.png');

const C = {
  bg:     '#0d1117',
  gold:   '#e3b341',
  goldHi: '#f5c95c',
  white:  '#e6edf3',
};

const SIZE = 512; // zbytečný prostor — Next.js optimalizuje; vykreslíme ve vysokém rozlišení a ořízneme na 32

const ROCKET = `
  <g transform="translate(256,258)">
    <!-- tělo rakety -->
    <path d="M0,-150 C70,-150 88,-60 88,20 C88,70 48,105 0,118 C-48,105 -88,70 -88,20 C-88,-60 -70,-150 0,-150 Z"
          fill="url(#gold)" />
    <!-- okénko -->
    <circle cx="0" cy="-30" r="34" fill="${C.bg}" stroke="#f8e08e" stroke-width="10"/>
    <!-- ocasní ploutve -->
    <path d="M-80,20 L-118,88 L-70,62 Z" fill="url(#gold)" />
    <path d="M80,20 L118,88 L70,62 Z" fill="url(#gold)" />
    <!-- plamen -->
    <path d="M-34,112 C-22,150 22,150 34,112 C20,132 6,133 -4,120 Z" fill="${C.goldHi}" opacity="0.95"/>
  </g>`;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#161b22"/>
      <stop offset="1" stop-color="${C.bg}"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.goldHi}"/>
      <stop offset="1" stop-color="${C.gold}"/>
    </linearGradient>
  </defs>

  <rect width="${SIZE}" height="${SIZE}" rx="106" fill="url(#bg)"/>
  ${ROCKET}
</svg>`;

// Render SVG do PNG, pak resize na 32×32 (Next.js favicon standard)
await sharp(Buffer.from(svg))
  .resize(32, 32, { fit: 'cover' })
  .png()
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
const buf = await sharp(OUT).toBuffer();
console.log(`✅ vygenerováno: ${OUT}`);
console.log(`   ${meta.width}×${meta.height} · ${meta.format} · ${meta.channels}ch`);
console.log(`   velikost: ${(buf.length / 1024).toFixed(1)} KB`);
