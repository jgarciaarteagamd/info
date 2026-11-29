// Genera el manual de imagen corporativa (brand.jgarciaarteaga.pro) en dist/.
//
// Lee la marca de donde la usan las webs, así el manual nunca se queda atrás:
//   ../brand/                logotipos, banners de redes y firma de correo
//   ../public/               icono, cursor, holograma, imagen para compartir
//   ../src/styles/global.css colores, fuentes, escala de texto, botones…
//   ../src/data/mark.js      el isotipo JGA y su degradado
// Lo demás (textos, perfiles, correos, dominios) está en data.mjs.
//
//   npm run build     → dist/
//   npm run preview   → genera y sirve en http://localhost:4400
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { markSvg, markWidth, markHeight, palettes } from '../src/data/mark.js';
import * as data from './data.mjs';

const here = import.meta.dirname;
const repo = resolve(here, '..');
const out = resolve(here, 'dist');
const now = new Date();

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// ---------------------------------------------------------------- utilities

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const read = (p) => readFileSync(join(repo, p), 'utf8');

function put(dest, content) {
  const path = join(out, dest);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return dest;
}

function copy(src, dest) {
  const path = join(out, dest);
  mkdirSync(dirname(path), { recursive: true });
  cpSync(join(repo, src), path);
  return dest;
}

function weight(dest) {
  const size = statSync(join(out, dest)).size;
  if (size >= 1e6) return `${(size / 1e6).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(size / 1e3))} KB`;
}

/** Width and height of a PNG, JPEG, WebP or SVG, or null. */
function imageSize(dest) {
  const b = readFileSync(join(out, dest));
  if (dest.endsWith('.svg')) {
    const m = b.toString('utf8').match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    return m ? [Math.round(+m[1]), Math.round(+m[2])] : null;
  }
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9; ) {
      const marker = b[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  }
  return null;
}

const dims = (dest) => { const s = imageSize(dest); return s ? `${s[0]} × ${s[1]}` : ''; };
const ext = (p) => p.split('.').pop().toUpperCase();

// ---------------------------------------------------------------- colours and type from the site's stylesheet

const css = read('src/styles/global.css').replace(/\/\*[\s\S]*?\*\//g, '');
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.replace(/\s+/g, ' ').trim(), body }));
const vars = (sel) => Object.fromEntries(blocks.filter((b) => b.sel === sel).flatMap((b) => [...b.body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()])));

const dark = vars(':root, .theme-dark');
const light = vars(":root[data-theme='light']");
const base = vars(':root');
if (!dark.holo || !light.holo || !base.display) throw new Error('global.css: no encuentro las variables de color o de fuentes');

/** A rule from global.css as written there, reformatted one declaration per line. */
function rule(sel) {
  const b = blocks.find((x) => x.sel === sel);
  if (!b) throw new Error(`global.css: no encuentro la regla ${sel}`);
  const decls = b.body.split(/;\s*/).map((d) => d.trim()).filter(Boolean);
  return `${sel} {\n${decls.map((d) => `  ${d};`).join('\n')}\n}`;
}

const tokenCss = (sel, t, scheme) => `${sel} {\n${Object.entries(t).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n  color-scheme: ${scheme};\n}`;
const varsCss = [
  tokenCss(':root,\n.theme-dark', dark, 'dark'),
  tokenCss(":root[data-theme='light']", light, 'light'),
  `:root {\n${Object.entries(base).filter(([k]) => !k.startsWith('cursor')).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`,
].join('\n');

// ---------------------------------------------------------------- files

// Fonts for the manual itself (the same files the sites serve).
const FONTS = [['oxanium', [400, 500, 600, 700]], ['instrument-sans', [400, 500, 600]]];
const family = { oxanium: 'Oxanium', 'instrument-sans': 'Instrument Sans' };
let fontFaces = '';
for (const [pkg, weights] of FONTS) {
  for (const w of weights) {
    const file = `${pkg}-latin-${w}-normal.woff2`;
    cpSync(join(here, 'node_modules/@fontsource', pkg, 'files', file), join(out, 'assets/fonts', file), { recursive: true });
    fontFaces += `@font-face { font-family: '${family[pkg]}'; font-style: normal; font-weight: ${w}; font-display: swap; src: url('fonts/${file}') format('woff2'); }\n`;
  }
}

copy('public/favicon.svg', 'favicon.svg');
copy('public/apple-touch-icon.png', 'apple-touch-icon.png');
put('robots.txt', 'User-agent: *\nDisallow: /\n');

// Logos: each SVG and PNG from brand/, plus the SVG without its background.
const BG_RECT = /^<rect width="100%" height="100%" fill="#[0-9a-fA-F]{6}"\/>\n/m;
function logo(name) {
  const svg = copy(`brand/${name}.svg`, `files/logos/${name}.svg`);
  const png = copy(`brand/${name}.png`, `files/logos/${name}.png`);
  const source = read(`brand/${name}.svg`);
  if (!BG_RECT.test(source)) throw new Error(`brand/${name}.svg: no tiene el rectángulo de fondo esperado`);
  const bare = put(`files/logos/sin-fondo/${name}.svg`, source.replace(BG_RECT, ''));
  return { name, svg, png, bare, dark: name.endsWith('-dark') };
}

// The isotipo alone, cropped to the letters, for laying over any background.
const cropped = (palette, id) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${+markWidth.toFixed(3)} ${markHeight}" width="${Math.round(markWidth * 4)}" height="${markHeight * 4}">${markSvg(palette, id)}</svg>\n`;
const isoDark = put('files/logos/sin-fondo/isotipo-oscuro.svg', cropped(palettes.dark, 'jga'));
const isoLight = put('files/logos/sin-fondo/isotipo-claro.svg', cropped(palettes.light, 'jga'));

const variant = (n) => {
  const lang = n.includes('-es-') ? 'ES' : n.includes('-en-') ? 'EN' : '';
  return { lang, bg: n.endsWith('-dark') ? 'Fondo oscuro' : 'Fondo claro' };
};

const logoGroups = [
  { title: 'Isotipo', note: 'Las tres letras, sin nombre: avatar de los perfiles, foto de WhatsApp, iconos.', items: ['monogram-dark', 'monogram-light'].map(logo), cls: 'grid' },
  { title: 'Logotipo vertical', note: 'El isotipo sobre el nombre y la profesión: portadas cuadradas, documentos, carteles.', items: ['logo-es-dark', 'logo-es-light', 'logo-en-dark', 'logo-en-light'].map(logo), cls: 'grid' },
  { title: 'Logotipo horizontal', note: 'El isotipo a la izquierda del nombre: cabeceras, presentaciones, membretes.', items: ['logo-horizontal-es-dark', 'logo-horizontal-es-light', 'logo-horizontal-en-dark', 'logo-horizontal-en-light'].map(logo), cls: 'grid wide' },
];

const favicon = copy('brand/favicon.svg', 'files/logos/favicon.svg');
const favicon32 = copy('public/favicon-32.png', 'files/logos/favicon-32.png');
const touch = copy('public/apple-touch-icon.png', 'files/logos/apple-touch-icon.png');

const social = readdirSync(join(repo, 'brand/social')).filter((f) => f.endsWith('.png')).sort().map((f) => copy(`brand/social/${f}`, `files/redes/${f}`));

const mail = {
  es: read('brand/email/firma-es.html').trim(),
  en: read('brand/email/firma-en.html').trim(),
  text: read('brand/email/firma-movil.txt').split(/\n-{3,}\n/).map((s) => s.trim()),
};
for (const f of ['firma-es.html', 'firma-en.html', 'firma-movil.txt', 'jga-firma.svg']) copy(`brand/email/${f}`, `files/correo/${f}`);
const tile = copy('public/firma/jga-firma.png', 'files/correo/jga-firma.png');
const tile76 = copy('public/firma/jga-firma-76.png', 'files/correo/jga-firma-76.png');

const holo = copy('public/holo/fallback.webp', 'files/imagenes/holograma.webp');
const og = copy('public/og.jpg', 'files/imagenes/og-info.jpg');
const cursor = copy('public/cursor.svg', 'files/cursor/cursor.svg');
const cursorLink = copy('public/cursor-link.svg', 'files/cursor/cursor-link.svg');

// Everything under files/ in one zip, built here so the download is always current.
function zip(entries) {
  const d = now;
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const { name, bytes } of entries) {
    const fname = Buffer.from(name, 'utf8');
    const packed = deflateRawSync(bytes, { level: 9 });
    const deflate = packed.length < bytes.length;
    const body = deflate ? packed : bytes;
    const crc = crc32(bytes);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // names in UTF-8
    head.writeUInt16LE(deflate ? 8 : 0, 8);
    head.writeUInt16LE(time, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(bytes.length, 22);
    head.writeUInt16LE(fname.length, 26);
    parts.push(head, fname, body);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(deflate ? 8 : 0, 10);
    entry.writeUInt16LE(time, 12);
    entry.writeUInt16LE(date, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(body.length, 20);
    entry.writeUInt32LE(bytes.length, 24);
    entry.writeUInt16LE(fname.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, fname);
    offset += head.length + fname.length + body.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const ZIP = 'files/jga-imagen-corporativa.zip';
const zipEntries = walk(join(out, 'files')).sort().map((p) => ({ name: `jga-imagen-corporativa/${relative(join(out, 'files'), p)}`, bytes: readFileSync(p) }));
put(ZIP, zip(zipEntries));

// ---------------------------------------------------------------- markup helpers

const ICON = {
  copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg>',
  down: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>',
  out: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 3.5h-3v9h9v-3M9.5 2.5h4v4M13.5 2.5 7.5 8.5"/></svg>',
};

const copyBtn = (value, label = 'Copiar', cls = 'act') => `<button type="button" class="${cls}" data-copy="${esc(value)}">${ICON.copy}<span>${esc(label)}</span></button>`;
const dl = (href, label) => `<a class="act" href="${href}" download>${ICON.down}<span>${esc(label)}</span></a>`;
const pngBtn = (svg, name, width, label = 'PNG sin fondo') =>
  `<button type="button" class="act" data-png="${svg}" data-png-name="${name}" data-png-width="${width}">${ICON.down}<span>${label}</span></button>`;
const openLink = (href, label = 'Abrir') => `<a class="act" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${ICON.out}<span>${esc(label)}</span></a>`;
const code = (text, label = 'Copiar CSS') => `<div class="code"><div class="code-bar">${copyBtn(text, label, 'act')}</div><pre><code>${esc(text)}</code></pre></div>`;

const MARK_VIEW = `0 0 ${+markWidth.toFixed(3)} ${markHeight}`;
const markPair = (cls, id) =>
  `<svg class="${cls} on-dark" viewBox="${MARK_VIEW}" aria-hidden="true">${markSvg(palettes.dark, `${id}-d`)}</svg>` +
  `<svg class="${cls} on-light" viewBox="${MARK_VIEW}" aria-hidden="true">${markSvg(palettes.light, `${id}-l`)}</svg>`;

const SECTIONS = [
  ['logotipos', 'Logotipos'],
  ['color', 'Color'],
  ['tipografia', 'Tipografía'],
  ['elementos', 'Elementos'],
  ['fondos', 'Fondos e imágenes'],
  ['firma', 'Firma de correo'],
  ['textos', 'Nombre y textos'],
  ['perfiles', 'Perfiles'],
  ['contacto', 'Correo y dominios'],
];

function section(id, lead, body) {
  const i = SECTIONS.findIndex(([s]) => s === id);
  return `
<section id="${id}" class="block" aria-labelledby="${id}-h">
  <header class="block-head">
    <p class="label">${String(i + 1).padStart(2, '0')}</p>
    <h2 id="${id}-h">${SECTIONS[i][1]}</h2>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
  </header>
  ${body}
</section>`;
}

// ---------------------------------------------------------------- colours

const hexOf = (v) => {
  const short = v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short) return `#${short.slice(1).map((c) => c + c).join('')}`.toUpperCase();
  const m = v.match(/^#([0-9a-f]{6})$/i);
  if (m) return `#${m[1].toUpperCase()}`;
  const r = v.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/);
  if (!r) return null;
  const hex = [r[1], r[2], r[3]].map((n) => (+n).toString(16).padStart(2, '0')).join('');
  const alpha = r[4] === undefined ? '' : Math.round(+r[4] * 255).toString(16).padStart(2, '0');
  return `#${(hex + alpha).toUpperCase()}`;
};
const rgbOf = (hex) => {
  const n = hex.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

function swatch({ color, name, note, cssVar, mono = true }) {
  const hex = hexOf(color);
  const solid = hex && hex.length === 7;
  const codes = [];
  if (hex) codes.push(copyBtn(hex, hex, 'code-btn'));
  if (solid) codes.push(copyBtn(rgbOf(hex), rgbOf(hex), 'code-btn'));
  if (!solid) codes.push(copyBtn(color, color, 'code-btn'));
  if (cssVar) codes.push(copyBtn(`var(--${cssVar})`, `var(--${cssVar})`, 'code-btn'));
  return `<div class="swatch">
  <button type="button" class="swatch-chip" style="--c: ${esc(color)}" data-copy="${esc(hex || color)}" aria-label="Copiar ${esc(hex || color)}"></button>
  <div class="swatch-body">
    <p class="swatch-name${mono ? '' : ' plain'}">${esc(name)}</p>
    ${note ? `<p class="swatch-note">${esc(note)}</p>` : ''}
    <div class="swatch-codes">${codes.join('')}</div>
  </div>
</div>`;
}

const themeSwatches = (tokens) => Object.entries(tokens).map(([k, v]) => swatch({ color: v, name: `--${k}`, note: data.tokenNotes[k], cssVar: k })).join('\n');
const markSwatches = (p) => Object.entries(p).map(([k, v]) => swatch({ color: v, name: k, note: data.markNotes[k] })).join('\n');
const markGradient = (p) => `linear-gradient(90deg, ${p.deep}, ${p.teal}, ${p.blue}, ${p.aqua}, ${p.cyan}, ${p.hi})`;

const essentials = [
  ['Fondo', dark.void, 'void'],
  ['Holograma', dark.holo, 'holo'],
  ['Ámbar', dark.flare, 'flare'],
  ['Texto', dark.ink, 'ink'],
];

// ---------------------------------------------------------------- design elements

const LINE_CSS = `.line {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--display);
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  font-size: 0.85rem;
  color: var(--holo);
  border: 1px solid var(--holo-line);
  padding: 10px 17px;
  text-decoration: none;
}
.line:hover { color: var(--flare); border-color: var(--flare); }`;

const CARD_CSS = `/* con la clase .cut para las esquinas */
.card {
  padding: 24px;
  border: 1px solid var(--holo-line);
  background: linear-gradient(120deg, color-mix(in srgb, var(--holo) 6%, transparent), color-mix(in srgb, var(--void-2) 40%, transparent));
}`;

const specs = [
  {
    title: 'Esquinas cortadas',
    note: 'Paneles, tarjetas y botones llevan dos esquinas cortadas a 45°: arriba a la derecha y abajo a la izquierda. 16 px en paneles y 10 px en botones. No se redondean, salvo 2 px en piezas pequeñas como los chips.',
    demo: '<div class="demo-cut cut"><span class="label">16 px</span></div><div class="demo-cut demo-cut-s"><span class="label">10 px</span></div>',
    code: `${rule('.cut')}\n\n/* botones: lo mismo a 10 px */\nclip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));`,
  },
  {
    title: 'Botón principal',
    note: 'Fondo cian y texto oscuro, en Oxanium y mayúsculas. Al pasar por encima se vuelve ámbar.',
    demo: '<a class="button" href="#elementos">Pedir cita</a>',
    code: `${rule('.button')}\n${rule('.button:hover')}`,
  },
  {
    title: 'Botón de línea',
    note: 'La acción secundaria, junto al principal: solo un borde fino y el texto en cian.',
    demo: '<a class="line" href="#elementos">Ver trayectoria</a>',
    code: LINE_CSS,
  },
  {
    title: 'Etiqueta y chip',
    note: 'Las etiquetas van en Instrument Sans, mayúsculas y algo espaciadas. Los chips, con borde fino.',
    demo: '<div class="demo-stack"><p class="label">Otorrinolaringólogo</p><p><span class="chip">Oído</span> <span class="chip">Nariz</span> <span class="chip">Garganta</span></p></div>',
    code: `${rule('.label')}\n${rule('.chip')}`,
  },
  {
    title: 'Tarjeta',
    note: 'Borde fino sobre un degradado muy suave, con las esquinas cortadas.',
    demo: '<div class="card cut demo-card"><p class="label">Consulta</p><h3>Instituto Otosur</h3><p>Hospital Quirónsalud Huelva</p></div>',
    code: CARD_CSS,
  },
  {
    title: 'Líneas y rayas',
    note: 'Bordes de 1 px en cian translúcido. La raya ámbar va bajo el nombre: 40 × 2 px en la firma, 64–72 × 3 px en los logotipos. Las notas llevan una línea ámbar a la izquierda.',
    demo: '<div class="demo-stack demo-lines"><p class="demo-name">Dr. Juan García Arteaga</p><span class="demo-rule"></span><hr><blockquote>Una nota destacada.</blockquote></div>',
    code: `/* borde */\nborder: 1px solid var(--holo-line);\n\n/* raya bajo el nombre */\n.rule { display: block; width: 40px; height: 2px; background: var(--flare); }\n\n${rule('.prose blockquote')}`,
  },
  {
    title: 'Brillos',
    note: 'En modo oscuro, los títulos y los puntos activos tienen un halo cian; lo seleccionado, ámbar. En modo claro no hay brillo (--glow es transparente).',
    demo: '<div class="demo-stack demo-glow"><p class="demo-title">Juan García Arteaga</p><p><span class="dot"></span> Activo <span class="dot dot-flare"></span> Seleccionado</p><span class="halo"></span></div>',
    code: `/* título */\ntext-shadow: 0 0 16px var(--glow); /* 28px en la portada */\n\n/* punto activo */\n.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--holo); box-shadow: 0 0 8px var(--glow); }\n.dot.flare { background: var(--flare); box-shadow: 0 0 6px var(--flare); }\n\n/* anillo (halo del cursor) */\nborder: 1px solid color-mix(in srgb, var(--holo) 40%, transparent);\nborder-radius: 50%;\nbox-shadow: 0 0 14px color-mix(in srgb, var(--holo) 22%, transparent), inset 0 0 10px color-mix(in srgb, var(--holo) 10%, transparent);`,
  },
  {
    title: 'Sombras',
    note: 'Casi no hay sombras: solo la del botón flotante del móvil y un viñeteado interior en las imágenes del holograma.',
    demo: '<div class="demo-shadows"><span class="button demo-float">Llamar</span><span class="demo-vignette"></span></div>',
    code: `/* botón flotante */\nbox-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);\n\n/* viñeteado de las imágenes */\nbox-shadow: inset 0 0 60px color-mix(in srgb, var(--void) 85%, transparent);`,
  },
  {
    title: 'Fondo de página',
    note: 'Un degradado radial desde arriba: un azul noche algo más claro en el centro que se funde con el fondo.',
    demo: '<div class="demo-bg"></div>',
    code: `body {\n  background: var(--void);\n  background-image: radial-gradient(120% 70% at 50% 0%, var(--void-2) 0%, var(--void) 70%);\n  background-attachment: fixed;\n}`,
  },
  {
    title: 'Cuadrícula de proyección',
    note: 'La rejilla tenue de los banners y los fondos, que se desvanece desde el centro.',
    demo: '<div class="demo-grid"></div>',
    code: `.grid {\n  background-image: linear-gradient(var(--holo-line) 1px, transparent 1px), linear-gradient(90deg, var(--holo-line) 1px, transparent 1px);\n  background-size: 32px 32px;\n  opacity: 0.35;\n  mask-image: radial-gradient(ellipse 55% 80% at 50% 50%, #000, transparent 75%);\n}`,
  },
  {
    title: 'Cabecera translúcida',
    note: 'La barra de arriba deja ver lo que pasa por debajo, desenfocado, con una línea fina abajo.',
    demo: `<div class="demo-header"><div class="demo-header-bar">${markPair('demo-mark', 'hdr')}<span>Juan García Arteaga</span></div></div>`,
    code: `header.site {\n  position: sticky;\n  top: 0;\n  background: color-mix(in srgb, var(--void) 78%, transparent);\n  backdrop-filter: blur(8px);\n  border-bottom: 1px solid var(--holo-line);\n}`,
  },
  {
    title: 'Enlaces y foco',
    note: 'Enlaces en cian con un subrayado fino; ámbar al pasar por encima. El foco del teclado es un contorno ámbar de 1 px separado 3 px.',
    demo: '<p class="demo-stack"><a href="#elementos">Información para pacientes</a><a href="#elementos" class="demo-focus">Con el foco del teclado</a></p>',
    code: `${rule('a')}\n${rule('a:hover')}\n${rule(':focus-visible')}`,
  },
  {
    title: 'Cursor',
    note: 'Una flecha de cinta plegada, como las letras del isotipo, que se vuelve ámbar sobre los enlaces. Pasa el ratón por aquí.',
    demo: `<div class="demo-cursor"><span><img src="${cursor}" alt="" width="32" height="32"> Normal</span><a href="#elementos"><img src="${cursorLink}" alt="" width="32" height="32"> Sobre enlaces</a></div>`,
    code: `html { cursor: url('/cursor.svg') 5 5, auto; }\na[href], button { cursor: url('/cursor-link.svg') 5 5, pointer; }`,
    extra: `<div class="acts">${dl(cursor, 'cursor.svg')}${dl(cursorLink, 'cursor-link.svg')}</div>`,
  },
];

// ---------------------------------------------------------------- sections

const logoCard = (l) => {
  const v = variant(l.name);
  const size = imageSize(l.png);
  return `<figure class="asset">
  <div class="asset-view ${l.dark ? 'is-dark' : 'is-light'}" style="--ar: ${size[0]} / ${size[1]}"><img src="${l.svg}" alt="${esc(l.name)}" loading="lazy"></div>
  <figcaption>
    <p class="asset-name"><strong>${v.lang || 'JGA'}</strong><span class="chip">${v.bg}</span></p>
    <p class="asset-meta">PNG ${size[0]} × ${size[1]} · ${weight(l.png)}</p>
    <div class="acts">${dl(l.svg, 'SVG')}${dl(l.png, 'PNG')}${dl(l.bare, 'SVG sin fondo')}${pngBtn(l.bare, `${l.name}-sin-fondo.png`, size[0])}</div>
  </figcaption>
</figure>`;
};

const bannerTitle = (p) => {
  const [, net, lang] = p.match(/(linkedin|whatsapp)-banner-(\w+)\.png$/) || [];
  return net ? `${net === 'linkedin' ? 'LinkedIn' : 'WhatsApp Business'} · ${lang.toUpperCase()}` : p.split('/').pop();
};

const imageCard = (path, title, meta, frame = '') => {
  const size = imageSize(path);
  return `<figure class="asset">
  <div class="asset-view is-dark" style="--ar: ${frame || (size ? `${size[0]} / ${size[1]}` : '16 / 9')}"><img src="${path}" alt="${esc(title)}" loading="lazy"></div>
  <figcaption>
    <p class="asset-name"><strong>${esc(title)}</strong></p>
    <p class="asset-meta">${ext(path)} ${dims(path)} · ${weight(path)}${meta ? ` · ${esc(meta)}` : ''}</p>
    <div class="acts">${dl(path, 'Descargar')}</div>
  </figcaption>
</figure>`;
};

const logotipos = section(
  'logotipos',
  'Cada logotipo existe para fondo oscuro y para fondo claro, en español e inglés. Los SVG se escalan sin perder calidad; «sin fondo» quita el rectángulo de color para ponerlo sobre cualquier imagen.',
  `
${logoGroups.map((g) => `<h3 class="sub">${g.title}</h3><p class="sub-note">${g.note}</p><div class="${g.cls}">${g.items.map(logoCard).join('\n')}</div>`).join('\n')}

<h3 class="sub">Isotipo recortado</h3>
<p class="sub-note">Solo las letras, ajustadas al borde y sin fondo: para colocarlas a mano en una presentación, un vídeo o un documento.</p>
<div class="grid">
  <figure class="asset"><div class="asset-view is-dark pad" style="--ar: 2 / 1"><img src="${isoDark}" alt="Isotipo para fondo oscuro"></div>
    <figcaption><p class="asset-name"><strong>JGA</strong><span class="chip">Fondo oscuro</span></p><p class="asset-meta">SVG ${dims(isoDark)}</p><div class="acts">${dl(isoDark, 'SVG')}${pngBtn(isoDark, 'isotipo-oscuro.png', 2000, 'PNG 2000 px')}</div></figcaption></figure>
  <figure class="asset"><div class="asset-view is-light pad" style="--ar: 2 / 1"><img src="${isoLight}" alt="Isotipo para fondo claro"></div>
    <figcaption><p class="asset-name"><strong>JGA</strong><span class="chip">Fondo claro</span></p><p class="asset-meta">SVG ${dims(isoLight)}</p><div class="acts">${dl(isoLight, 'SVG')}${pngBtn(isoLight, 'isotipo-claro.png', 2000, 'PNG 2000 px')}</div></figcaption></figure>
</div>

<h3 class="sub">Iconos</h3>
<p class="sub-note">El icono de las pestañas del navegador y de la pantalla de inicio del móvil, y el cuadro de la firma de correo.</p>
<div class="grid icons">
  ${[[favicon, 'Icono web', 'SVG'], [favicon32, 'Icono web', '32 px'], [touch, 'Pantalla de inicio (iOS)', '180 px'], [tile, 'Cuadro de la firma', '228 px']].map(([p, t, s]) => `<figure class="asset"><div class="asset-view is-dark pad" style="--ar: 1"><img src="${p}" alt="${t}" class="icon-img"></div><figcaption><p class="asset-name"><strong>${t}</strong></p><p class="asset-meta">${ext(p)} ${dims(p)} · ${weight(p)}</p><div class="acts">${dl(p, 'Descargar')}</div></figcaption></figure>`).join('\n')}
</div>

<div class="rules cut">
  <p class="label">Cómo se usa</p>
  <ul>
    <li>La versión oscura va sobre fondos oscuros (como <code>${dark.void}</code>) y la clara sobre blanco o fondos claros.</li>
    <li>No hay versión de un solo color: el degradado forma parte del isotipo. Sus colores no se cambian.</li>
    <li>Se lee bien desde unos 20 px de alto: así va en la cabecera de las webs y en la firma de correo.</li>
    <li>Deja aire alrededor: como mínimo, media altura del isotipo libre por cada lado.</li>
    <li>No se estira, no se gira y no se le añaden sombras ni contornos.</li>
  </ul>
</div>`,
);

const color = section(
  'color',
  'Cian, la luz del holograma, sobre un azul casi negro, y ámbar para lo seleccionado. Un clic en el color o en un código lo copia.',
  `
<div class="essentials">
  ${essentials.map(([n, c, k]) => `<button type="button" class="essential" style="--c: ${c}" data-copy="${hexOf(c)}"><span class="essential-name">${n}</span><span class="essential-code">${hexOf(c)}</span><span class="essential-var">--${k}</span></button>`).join('\n  ')}
</div>

<h3 class="sub">Modo oscuro · sala de proyección</h3>
<p class="sub-note">El aspecto por defecto de las tres webs.</p>
<div class="swatches">${themeSwatches(dark)}</div>

<h3 class="sub">Modo claro · lámina impresa</h3>
<p class="sub-note">Lo que se ve con el interruptor de la cabecera, y la base para documentos impresos.</p>
<div class="swatches">${themeSwatches(light)}</div>

<h3 class="sub">Degradado del isotipo</h3>
<p class="sub-note">Cada letra es una cinta que se pliega; estos tonos marcan qué cara de la cinta se ve.</p>
<div class="gradients">
  <div class="gradient-row"><span class="gradient-bar" style="background: ${markGradient(palettes.dark)}"></span><p class="label">Para fondo oscuro</p></div>
  <div class="swatches">${markSwatches(palettes.dark)}</div>
  <div class="gradient-row"><span class="gradient-bar" style="background: ${markGradient(palettes.light)}"></span><p class="label">Para fondo claro</p></div>
  <div class="swatches">${markSwatches(palettes.light)}</div>
</div>

<h3 class="sub">Firma de correo y logotipos claros</h3>
<p class="sub-note">Tonos ajustados para que se lean sobre blanco y en el modo oscuro de Gmail.</p>
<div class="swatches">${data.extraColors.map((c) => swatch({ color: c.hex, name: c.name, note: c.note, mono: false })).join('\n')}</div>

<h3 class="sub">Variables CSS</h3>
<p class="sub-note">Las mismas que usan las tres webs (<code>src/styles/global.css</code>), para pegarlas en un proyecto nuevo.</p>
${code(varsCss, 'Copiar variables')}`,
);

const sample = 'Juan García Arteaga';
const glyphs = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ\nabcdefghijklmnñopqrstuvwxyz\n0123456789 áéíóú ü ¿? ¡! · — %';
const steps = [
  ['step-4', 'Título de página (h1)'],
  ['step-3', 'Título de sección (h2)'],
  ['step-2', 'Subtítulo destacado'],
  ['step-1', 'Título de tarjeta (h3)'],
  ['step-0', 'Texto'],
  ['step--1', 'Texto pequeño, chips'],
];

const tipografia = section(
  'tipografia',
  'Dos familias libres de Google Fonts: Oxanium, cuadrada y técnica, para títulos; Instrument Sans, clara y neutra, para leer.',
  `
<div class="fonts">
  <article class="font cut">
    <header><p class="label">Títulos · botones · direcciones web</p><h3 class="font-name" style="font-family: var(--display)">Oxanium</h3></header>
    <p class="font-big" style="font-family: var(--display); font-weight: 700">${sample}</p>
    <div class="weights">
      ${[[700, 'Bold · h1'], [600, 'SemiBold · banners'], [500, 'Medium · h2, h3, botones']].map(([w, n]) => `<p style="font-family: var(--display); font-weight: ${w}"><span class="w">${w}</span> ${sample} <span class="wn">${n}</span></p>`).join('')}
    </div>
    <p class="glyphs" style="font-family: var(--display)">${esc(glyphs).replace(/\n/g, '<br>')}</p>
    ${code(`font-family: ${base.display};`, 'Copiar')}
    <div class="acts">${openLink('https://fonts.google.com/specimen/Oxanium', 'Descargar en Google Fonts')}</div>
  </article>
  <article class="font cut">
    <header><p class="label">Texto · etiquetas</p><h3 class="font-name" style="font-family: var(--body)">Instrument Sans</h3></header>
    <p class="font-big" style="font-family: var(--body); font-weight: 500">${sample}</p>
    <div class="weights">
      ${[[600, 'SemiBold · etiquetas, negritas'], [500, 'Medium · nombres de sección'], [400, 'Regular · texto']].map(([w, n]) => `<p style="font-family: var(--body); font-weight: ${w}"><span class="w">${w}</span> ${sample} <span class="wn">${n}</span></p>`).join('')}
    </div>
    <p class="glyphs" style="font-family: var(--body)">${esc(glyphs).replace(/\n/g, '<br>')}</p>
    ${code(`font-family: ${base.body};`, 'Copiar')}
    <div class="acts">${openLink('https://fonts.google.com/specimen/Instrument+Sans', 'Descargar en Google Fonts')}</div>
  </article>
</div>

<h3 class="sub">Escala de tamaños</h3>
<p class="sub-note">Los dos títulos grandes crecen con la pantalla (<code>clamp</code>); el resto es fijo. Interlineado del texto: 1,6.</p>
<div class="scale">
  ${steps.map(([k, use]) => `<div class="scale-row"><p class="scale-sample" style="font-size: var(--${k}); font-family: ${k === 'step-0' || k === 'step--1' ? 'var(--body)' : 'var(--display)'}; font-weight: ${k === 'step-4' ? 700 : k.startsWith('step-') && +k.slice(5) >= 1 ? 500 : 400}">${use}</p><p class="scale-meta"><code>--${k}</code> ${esc(base[k])}</p>${copyBtn(`var(--${k})`, 'Copiar', 'act')}</div>`).join('\n  ')}
</div>

<p class="note">En la firma de correo se usa Arial: los programas de correo no cargan fuentes propias y la cambiarían por otra.</p>`,
);

const elementos = section(
  'elementos',
  'Las piezas con que se construyen las páginas. Cambia a modo claro arriba a la derecha para verlas sobre papel.',
  `<div class="specs">${specs.map((s) => `
  <article class="spec">
    <div class="spec-demo">${s.demo}</div>
    <div class="spec-body">
      <h3>${s.title}</h3>
      <p>${s.note}</p>
      ${code(s.code)}
      ${s.extra || ''}
    </div>
  </article>`).join('')}
</div>`,
);

const bgPresets = [
  ['escritorio', 'Escritorio', '2560 × 1440'],
  ['movil', 'Móvil', '1170 × 2532'],
  ['videollamada', 'Videollamada', '1920 × 1080'],
];

const fondos = section(
  'fondos',
  'Fondos de pantalla con la cuadrícula del holograma, portadas de redes e imágenes que acompañan a las webs.',
  `
<h3 class="sub">Fondos de pantalla</h3>
<p class="sub-note">Se dibujan aquí mismo en el modo que tengas elegido; las descargas salen a tamaño completo en oscuro o en claro. El de videollamada deja libre el centro, donde apareces tú.</p>
<div class="grid bgs">
  ${bgPresets.map(([id, t, s]) => `<figure class="asset bg-card" data-bg="${id}">
    <div class="asset-view is-dark bg-view bg-${id}"><canvas aria-label="${t}"></canvas></div>
    <figcaption><p class="asset-name"><strong>${t}</strong></p><p class="asset-meta">PNG ${s}</p>
    <div class="acts"><button type="button" class="act" data-bg-download="${id}" data-bg-theme="dark">${ICON.down}<span>PNG oscuro</span></button><button type="button" class="act" data-bg-download="${id}" data-bg-theme="light">${ICON.down}<span>PNG claro</span></button></div></figcaption>
  </figure>`).join('\n  ')}
</div>

<h3 class="sub">Portadas de redes</h3>
<p class="sub-note">LinkedIn: el texto empieza a la derecha de la foto de perfil. WhatsApp Business: el centro inferior queda libre para la foto.</p>
<div class="grid wide">
  ${social.map((p) => imageCard(p, bannerTitle(p), '')).join('\n  ')}
</div>

<h3 class="sub">Holograma e imagen para compartir</h3>
<p class="sub-note">El holograma en foto fija (el mismo de las tres webs) y la imagen que sale al compartir un enlace en WhatsApp o redes.</p>
<div class="grid wide">
  ${imageCard(holo, 'Holograma', 'tres cuartos', '1200 / 630')}
  ${imageCard(og, 'Imagen para compartir de info.', '')}
</div>
<div class="acts acts-row">${openLink('https://jgarciaarteaga.pro/og.jpg', 'Imagen de jgarciaarteaga.pro')}${openLink('https://jgarciaarteaga.pro/og-en.jpg', 'Versión en inglés')}${openLink('https://bio.jgarciaarteaga.pro/og.jpg', 'Imagen de bio.')}</div>`,
);

const sigPreview = (html) => html.replaceAll('https://jgarciaarteaga.pro/firma/', 'files/correo/');
const firmaCol = (lang, title, html, text) => `
<article class="sig">
  <p class="label">${title}</p>
  <div class="sig-view sig-light">${sigPreview(html)}</div>
  <div class="sig-view sig-dark">${sigPreview(html)}</div>
  <template id="firma-${lang}">${html}</template>
  <div class="acts">
    <button type="button" class="act act-main" data-copy-rich="firma-${lang}" data-copy-text="${esc(text)}">${ICON.copy}<span>Copiar firma para Gmail</span></button>
    ${copyBtn(html, 'Copiar HTML')}
    ${copyBtn(text, 'Copiar texto (móvil)')}
    ${dl(`files/correo/firma-${lang}.html`, `firma-${lang}.html`)}
  </div>
</article>`;

const firma = section(
  'firma',
  'La misma firma en español e inglés. Arriba sobre blanco y abajo sobre el gris del modo oscuro de Gmail.',
  `
<div class="sigs">
  ${firmaCol('es', 'Español', mail.es, mail.text[0])}
  ${firmaCol('en', 'English', mail.en, mail.text[1] ?? mail.text[0])}
</div>
<div class="rules cut">
  <p class="label">Cómo se pone en Gmail</p>
  <ol>
    <li>Pulsa «Copiar firma para Gmail».</li>
    <li>En Gmail (en el ordenador): rueda dentada → <em>Ver todos los ajustes</em> → <em>General</em> → <em>Firma</em> → <em>Crear</em>.</li>
    <li>Pega en el cuadro, elige la firma en «Para correos nuevos» y en «Para respuestas», y guarda los cambios al final de la página.</li>
    <li>En la app del móvil: <em>Ajustes</em> → tu cuenta → <em>Firma para móvil</em>, y pega el texto.</li>
  </ol>
  <p>La imagen del cuadro se carga desde la web: <code>https://jgarciaarteaga.pro/firma/jga-firma.png</code>.</p>
</div>
<div class="acts acts-row">${dl(tile, 'jga-firma.png (228 px)')}${dl(tile76, 'jga-firma-76.png')}${dl('files/correo/jga-firma.svg', 'jga-firma.svg')}${dl('files/correo/firma-movil.txt', 'firma-movil.txt')}</div>`,
);

const textos = section(
  'textos',
  'Cómo se escribe el nombre en cada sitio y los textos de presentación, para que todos los perfiles digan lo mismo.',
  `
<h3 class="sub">El nombre</h3>
<div class="rows">
  ${data.names.map((n) => `<div class="row"><p class="row-label">${esc(n.label)}</p><p class="row-value display">${esc(n.value)}</p>${copyBtn(n.value)}</div>`).join('\n  ')}
</div>

<h3 class="sub">Profesión y lemas</h3>
<div class="rows">
  ${data.titles.map((t) => `<div class="row row-2"><p class="row-label">${esc(t.label)}</p><p class="row-value"><span lang="es">${esc(t.es)}</span>${copyBtn(t.es, 'ES')}</p><p class="row-value"><span lang="en">${esc(t.en)}</span>${copyBtn(t.en, 'EN')}</p></div>`).join('\n  ')}
</div>

<h3 class="sub">Presentación breve</h3>
<div class="bios">
  <article class="bio-card cut"><p class="label">Español</p><p>${esc(data.bio.es)}</p>${copyBtn(data.bio.es)}</article>
  <article class="bio-card cut"><p class="label">English</p><p lang="en">${esc(data.bio.en)}</p>${copyBtn(data.bio.en)}</article>
</div>`,
);

const perfiles = section(
  'perfiles',
  'Dónde estás en internet, con qué nombre y qué imagen lleva cada perfil.',
  `<div class="grid profiles">${data.profiles.map((p) => `
  <article class="profile cut${p.status === 'pendiente' ? ' is-pending' : ''}">
    <header><h3>${esc(p.name)}</h3><span class="chip ${p.status === 'activo' ? 'chip-on' : 'chip-off'}">${p.status === 'activo' ? 'Activo' : 'Pendiente'}</span></header>
    ${p.handle ? `<p class="profile-handle">${esc(p.handle)}</p>` : ''}
    <p class="profile-what">${esc(p.what)}</p>
    ${p.use ? `<p class="profile-use"><span class="label">Imagen</span> ${esc(p.use)}</p>` : ''}
    ${p.url ? `<p class="profile-url">${esc(p.url.replace(/^https:\/\/(www\.)?/, ''))}</p><div class="acts">${copyBtn(p.url, 'Copiar enlace')}${openLink(p.url)}</div>` : '<p class="profile-url muted">Sin crear todavía</p>'}
  </article>`).join('')}
</div>`,
);

const contacto = section(
  'contacto',
  'Correos, dominios y los datos de contacto tal como aparecen en las webs.',
  `
<h3 class="sub">Correo electrónico</h3>
<div class="rows">
  ${data.emails.map((e) => `<div class="row"><p class="row-label">${esc(e.what)}</p><p class="row-value display">${esc(e.address)}</p><div class="acts">${copyBtn(e.address)}<a class="act" href="mailto:${esc(e.address)}">${ICON.out}<span>Escribir</span></a></div></div>`).join('\n  ')}
</div>

<h3 class="sub">Dominios</h3>
<div class="table-wrap">
<table class="domains">
  <thead><tr><th>Dirección</th><th>Qué es</th><th>Repositorio</th><th>Proyecto de Netlify</th></tr></thead>
  <tbody>
  ${data.domains.map((d) => `<tr><td><a href="https://${d.host}/" target="_blank" rel="noopener noreferrer" class="display">${d.host}</a></td><td>${esc(d.what)}</td><td><a href="${data.repoUrl(d.repo)}" target="_blank" rel="noopener noreferrer">${esc(d.repo)}</a></td><td>${esc(d.project)}</td></tr>`).join('\n  ')}
  </tbody>
</table>
</div>

<h3 class="sub">Contacto</h3>
<div class="rows">
  ${data.contact.map((c) => `<div class="row"><p class="row-label">${esc(c.label)}</p><p class="row-value">${c.href ? `<a href="${esc(c.href)}"${c.href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(c.value)}</a>` : esc(c.value)}</p>${copyBtn(c.value)}</div>`).join('\n  ')}
</div>`,
);

// ---------------------------------------------------------------- page

const built = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const zipSize = weight(ZIP);

const html = `<!doctype html>
<html lang="es" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="${dark.void}">
<title>Imagen corporativa · JGA</title>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<script>
  // Same light/dark choice as the three sites (cookie for *.jgarciaarteaga.pro), set before the first paint.
  (function () {
    var m = document.cookie.match(/(?:^|; )theme=(light|dark)/);
    var t = m ? m[1] : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.dataset.theme = t;
  })();
</script>
<link rel="preload" href="assets/fonts/oxanium-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/instrument-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/manual.css">
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
<header class="site">
  <div class="wrap bar">
    <a class="brand" href="#top" aria-label="Imagen corporativa · Juan García Arteaga">
      ${markPair('mark', 'jga-header')}
      <span class="name">Imagen corporativa</span>
      <span class="who">Juan García Arteaga</span>
    </a>
    <div class="bar-right">
      <a class="zip-link" href="${ZIP}" download>${ICON.down}<span>Todo (.zip)</span></a>
      <button type="button" class="theme" data-theme-toggle aria-pressed="false" aria-label="Modo claro" title="Modo claro">
        <svg class="on-dark" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.4 1.4M11.55 11.55l1.4 1.4M3.05 12.95l1.4-1.4M11.55 4.45l1.4-1.4" /></svg>
        <svg class="on-light" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" /></svg>
      </button>
    </div>
  </div>
</header>

<div class="wrap layout" id="top">
  <nav class="toc" aria-label="Secciones">
    <ol>
      ${SECTIONS.map(([id, t], i) => `<li><a href="#${id}"><span class="toc-n">${String(i + 1).padStart(2, '0')}</span>${t}</a></li>`).join('\n      ')}
    </ol>
  </nav>

  <main id="main">
    <section class="hero">
      <div class="hero-art"><span class="hero-glow"></span>${markPair('hero-mark', 'jga-hero')}</div>
      <div class="hero-text">
        <p class="label">Manual de imagen corporativa</p>
        <h1>Juan García Arteaga</h1>
        <p class="doc">Otorrinolaringólogo · Huelva</p>
        <p class="lead">Todo lo que forma la imagen de las tres webs y de los perfiles profesionales, en un sitio: logotipos, colores, tipografía, piezas de diseño, fondos, firma de correo, textos, perfiles y dominios.</p>
        <div class="ctas">
          <a class="button" href="${ZIP}" download>${ICON.down} Descargar todo · ${zipSize}</a>
          <a class="line" href="#color">Ver colores</a>
        </div>
        <p class="meta">Generado el ${built} a partir de <a href="https://github.com/jgarciaarteagamd/atlas-ent/tree/main/brand" target="_blank" rel="noopener noreferrer">atlas-ent/brand</a> y <code>global.css</code>.</p>
      </div>
    </section>
${logotipos}
${color}
${tipografia}
${elementos}
${fondos}
${firma}
${textos}
${perfiles}
${contacto}
  </main>
</div>

<footer class="site">
  <div class="wrap foot">
    <p>Imagen corporativa · Juan García Arteaga, ORL · Uso privado</p>
    <p>${built}</p>
  </div>
</footer>

<div class="toast" role="status" aria-live="polite"></div>
<script type="module" src="assets/manual.js"></script>
</body>
</html>
`;

// The manual's stylesheet: fonts, the site's colour variables, the site's own
// components (so the demos are the real thing) and the manual's layout.
const siteRules = ['.label', '.cut', '.button', '.button:hover', '.chip'].map(rule).join('\n');
put('assets/manual.css', [fontFaces, varsCss, siteRules, readFileSync(join(here, 'src/manual.css'), 'utf8')].join('\n'));
cpSync(join(here, 'src/manual.js'), join(out, 'assets/manual.js'));
put('index.html', html);

console.log(`brand-site: dist/ listo (${zipEntries.length} archivos en el zip, ${zipSize})`);
