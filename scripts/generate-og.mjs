/**
 * generate-og.mjs — Vytvoří public/og-image.png (1200×630, dark + gold accent)
 * Launchpad název + tagline. Používá sharp (SVG → PNG).
 *
 * Spuštění:  node scripts/generate-og.mjs
 */
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'public', 'og-image.png');

// Barevná paleta — dark + gold akcent
const C = {
  bgTop:  '#0d1117',   // tmavě navy/black
  bgBot:  '#161b22',
  gold:   '#e3b341',
  goldHi: '#f5c95c',
  white:  '#e6edf3',
  muted:  '#9da7b3',
  line:   '#2d333b',
};

const TAGLINE = 'Centrální rozcestník pro lokální dev aplikace';

// Raketa jako vektor (žádné emoji — bezpečné napříč renderery)
const ROCKET = `
  <g transform="translate(600,132)" fill="url(#gold)">
    <circle cx="0" cy="0" r="60" fill="${C.gold}" opacity="0.12"/>
    <!-- tělo rakety -->
    <path d="M0,-46 C20,-46 26,-20 26,6 C26,20 14,30 0,34 C-14,30 -26,20 -26,6 C-26,-20 -20,-46 0,-46 Z"/>
    <!-- okénko -->
    <circle cx="0" cy="-6" r="9" fill="${C.bgTop}" stroke="#f8e08e" stroke-width="3"/>
    <!-- ocasní ploutve -->
    <path d="M-22,6 L-34,26 L-20,18 Z" />
    <path d="M22,6 L34,26 L20,18 Z" />
    <!-- plamen -->
    <path d="M-10,32 C-6,44 6,44 10,32 C6,38 0,38 -2,33 Z" fill="${C.goldHi}" opacity="0.9"/>
  </g>`;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.bgTop}"/>
      <stop offset="1" stop-color="${C.bgBot}"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.goldHi}"/>
      <stop offset="1" stop-color="${C.gold}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${C.gold}" stop-opacity="0.25"/>
      <stop offset="1" stop-color="${C.gold}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1040" cy="90" r="380" fill="url(#glow)"/>
  <circle cx="80" cy="560" r="300" fill="url(#glow)"/>

  <!-- jemné pozadí: terminálová mřížka -->
  <g stroke="${C.line}" stroke-width="1" opacity="0.5">
    <line x1="0" y1="150" x2="1200" y2="150"/>
    <line x1="0" y1="480" x2="1200" y2="480"/>
    <line x1="90" y1="0" x2="90" y2="630"/>
    <line x1="1110" y1="0" x2="1110" y2="630"/>
  </g>

  ${ROCKET}

  <!-- Název -->
  <text x="600" y="300" text-anchor="middle" font-family="Avenir, Helvetica, Arial, sans-serif" font-size="96" font-weight="800" fill="${C.white}" letter-spacing="2">Launch<tspan fill="url(#gold)">pad</tspan></text>

  <!-- gold podtržení -->
  <rect x="468" y="330" width="264" height="5" rx="2.5" fill="url(#gold)"/>

  <!-- tagline -->
  <text x="600" y="404" text-anchor="middle" font-family="Avenir, Helvetica, Arial, sans-serif" font-size="34" font-weight="400" fill="${C.muted}" letter-spacing="1">${TAGLINE}</text>

  <!-- footer -->
  <text x="600" y="566" text-anchor="middle" font-family="Avenir, Helvetica, Arial, sans-serif" font-size="20" fill="${C.muted}" opacity="0.7" letter-spacing="3">AUTO-DISCOVERY · LIVE LOGS · WORKSPACES</text>
</svg>`;

mkdirSync(dirname(OUT), { recursive: true });
await sharp(Buffer.from(svg))
  .flatten({ background: C.bgTop }) // odstraní alpha — RGB pro OG
  .png()
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
const buf = await sharp(OUT).toBuffer();
console.log(`✅ vygenerováno: ${OUT}`);
console.log(`   ${meta.width}×${meta.height} · ${meta.format} · ${meta.channels}ch`);
console.log(`   velikost: ${(buf.length / 1024).toFixed(1)} KB`);
