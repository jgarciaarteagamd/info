// Brand manual: light/dark switch, copy to the clipboard, PNG exports and the
// wallpapers drawn on a canvas.

const root = document.documentElement;
const toast = document.querySelector('.toast');

// ---------------------------------------------------------------- light / dark
// Same cookie as the three sites, so a choice made here carries over to them.

const THEME_COLORS = { dark: '#03070c', light: '#ffffff' };
const savedTheme = () => document.cookie.match(/(?:^|; )theme=(light|dark)/)?.[1];

function applyTheme(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  for (const b of document.querySelectorAll('[data-theme-toggle]')) b.setAttribute('aria-pressed', String(theme === 'light'));
  window.dispatchEvent(new Event('themechange'));
}

function saveTheme(theme) {
  const domain = /(^|\.)jgarciaarteaga\.pro$/.test(location.hostname) ? '; domain=jgarciaarteaga.pro' : '';
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `theme=${theme}; path=/; max-age=31536000; SameSite=Lax${domain}${secure}`;
}

applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
  if (!savedTheme()) applyTheme(e.matches ? 'light' : 'dark');
});
for (const b of document.querySelectorAll('[data-theme-toggle]')) {
  b.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    saveTheme(next);
    applyTheme(next);
  });
}

// ---------------------------------------------------------------- feedback

let toastTimer;
function say(message, error = false) {
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function flash(button) {
  button.classList.add('done');
  setTimeout(() => button.classList.remove('done'), 1200);
}

const short = (s) => (s.length > 48 ? `${s.slice(0, 46).replace(/\s+/g, ' ')}…` : s);

// ---------------------------------------------------------------- clipboard

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** Copies formatted HTML (for pasting into Gmail's signature box) with a plain-text alternative. */
async function copyRich(html, text) {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' }),
      }),
    ]);
    return true;
  } catch {
    const box = document.createElement('div');
    box.contentEditable = 'true';
    box.innerHTML = html;
    box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.append(box);
    const range = document.createRange();
    range.selectNodeContents(box);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand('copy');
    sel.removeAllRanges();
    box.remove();
    return ok;
  }
}

document.addEventListener('click', async (event) => {
  const plain = event.target.closest('[data-copy]');
  if (plain) {
    const value = plain.dataset.copy;
    if (await copyText(value)) {
      flash(plain);
      say(`Copiado · ${short(value)}`);
    } else say('No se pudo copiar', true);
    return;
  }
  const rich = event.target.closest('[data-copy-rich]');
  if (rich) {
    const html = document.getElementById(rich.dataset.copyRich).innerHTML.trim();
    if (await copyRich(html, rich.dataset.copyText || '')) {
      flash(rich);
      say('Firma copiada: pégala en Gmail');
    } else say('No se pudo copiar', true);
  }
});

// ---------------------------------------------------------------- PNG exports

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    img.src = src;
  });

const canvasBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

/** A transparent PNG of an SVG, `width` pixels wide. */
async function svgToPng(url, width) {
  const svg = await (await fetch(url)).text();
  const src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = await loadImage(src);
    const w = Math.round(width);
    const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    return canvasBlob(canvas);
  } finally {
    URL.revokeObjectURL(src);
  }
}

document.addEventListener('click', async (event) => {
  const b = event.target.closest('[data-png]');
  if (!b) return;
  b.disabled = true;
  try {
    save(await svgToPng(b.dataset.png, +b.dataset.pngWidth || 2000), b.dataset.pngName);
    flash(b);
    say(`Descargando ${b.dataset.pngName}`);
  } catch (err) {
    say(err.message, true);
  } finally {
    b.disabled = false;
  }
});

// ---------------------------------------------------------------- wallpapers
// Drawn from the same pieces as the banners: the page background gradient, the
// projection grid fading out from a focus point, a soft cyan glow and the isotipo.

const THEMES = {
  dark: { void: '#03070c', void2: '#071019', line: 'rgba(116,241,255,0.16)', glow: 'rgba(116,241,255,0.13)', holo: '#74f1ff', soft: '#94b6be', flare: '#ffc46b', shine: 'rgba(116,241,255,0.35)', grid: 0.55, mark: 'files/logos/sin-fondo/isotipo-oscuro.svg' },
  light: { void: '#ffffff', void2: '#e8f3f5', line: 'rgba(11,114,133,0.2)', glow: 'rgba(11,114,133,0.07)', holo: '#0b7285', soft: '#4a6670', flare: '#a85a00', shine: 'transparent', grid: 0.45, mark: 'files/logos/sin-fondo/isotipo-claro.svg' },
};

const PRESETS = {
  escritorio: { w: 2560, h: 1440 },
  movil: { w: 1170, h: 2532 },
  videollamada: { w: 1920, h: 1080 },
};

const marks = {};
const markFor = (theme) => (marks[theme] ??= loadImage(THEMES[theme].mark));
const MARK_RATIO = 1500 / 570; // width / height of the isotipo

/** Text with extra space between letters (canvas letterSpacing is not everywhere yet). */
function spaced(ctx, text, x, y, spacing) {
  for (const ch of text) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + spacing;
  }
}

async function paint(canvas, preset, theme) {
  const { width: w, height: h } = canvas;
  const t = THEMES[theme];
  const ctx = canvas.getContext('2d');
  const s = Math.min(w, h);

  // Focus: where the mark sits and the grid is strongest.
  const layout = {
    escritorio: { fx: w / 2, fy: h / 2, mh: h * 0.09 },
    movil: { fx: w / 2, fy: h * 0.6, mh: (w * 0.3) / MARK_RATIO },
    videollamada: { fx: w * 0.2, fy: h * 0.26, mh: h * 0.06 },
  }[preset];

  // Background: radial-gradient(120% 70% at 50% 0%, void-2, void 70%)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = t.void;
  ctx.fillRect(0, 0, w, h);
  const sy = (0.7 * h) / (1.2 * w);
  ctx.setTransform(1, 0, 0, sy, w / 2, 0);
  const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.2 * w);
  bg.addColorStop(0, t.void2);
  bg.addColorStop(0.7, t.void);
  ctx.fillStyle = bg;
  ctx.fillRect(-w, 0, 2 * w, h / sy);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Glow around the focus.
  const glow = ctx.createRadialGradient(layout.fx, layout.fy, 0, layout.fx, layout.fy, s * 0.55);
  glow.addColorStop(0, t.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Projection grid, faded out with a radial mask.
  const grid = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = grid.getContext('2d');
  const cell = s / 18;
  g.strokeStyle = t.line;
  g.lineWidth = Math.max(1, s / 1080);
  g.beginPath();
  for (let x = (layout.fx % cell) - cell; x <= w; x += cell) { g.moveTo(Math.round(x) + 0.5, 0); g.lineTo(Math.round(x) + 0.5, h); }
  for (let y = (layout.fy % cell) - cell; y <= h; y += cell) { g.moveTo(0, Math.round(y) + 0.5); g.lineTo(w, Math.round(y) + 0.5); }
  g.stroke();
  g.globalCompositeOperation = 'destination-in';
  const reach = Math.max(w, h) * 0.55;
  const mask = g.createRadialGradient(layout.fx, layout.fy, 0, layout.fx, layout.fy, reach);
  mask.addColorStop(0, '#000');
  mask.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = mask;
  g.fillRect(0, 0, w, h);
  ctx.globalAlpha = t.grid;
  ctx.drawImage(grid, 0, 0);
  ctx.globalAlpha = 1;

  // The isotipo.
  const mark = await markFor(theme);
  const mh = layout.mh;
  const mw = mh * MARK_RATIO;

  if (preset !== 'videollamada') {
    ctx.drawImage(mark, layout.fx - mw / 2, layout.fy - mh / 2, mw, mh);
    return;
  }

  // Video call: mark, name, profession and the amber rule, top left; the centre stays clear.
  await Promise.all([document.fonts.load(`600 ${h * 0.05}px Oxanium`), document.fonts.load(`500 ${h * 0.02}px "Instrument Sans"`)]);
  const x = h * 0.09;
  let y = h * 0.09;
  ctx.drawImage(mark, x, y, mw, mh);
  y += mh + h * 0.075;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = t.holo;
  ctx.font = `600 ${h * 0.05}px Oxanium`;
  ctx.shadowColor = t.shine;
  ctx.shadowBlur = h * 0.025;
  ctx.fillText('Dr. Juan García Arteaga', x, y);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  y += h * 0.05;
  ctx.fillStyle = t.soft;
  ctx.font = `500 ${h * 0.02}px "Instrument Sans"`;
  spaced(ctx, 'OTORRINOLARINGÓLOGO', x, y, h * 0.0065);
  y += h * 0.035;
  ctx.fillStyle = t.flare;
  ctx.fillRect(x, y, h * 0.06, Math.max(2, h * 0.0028));
}

const PREVIEW_W = 640;
function previewSize(preset) {
  const { w, h } = PRESETS[preset];
  const k = (w > h ? PREVIEW_W : PREVIEW_W * 0.6) / Math.max(w, h);
  return [Math.round(w * k), Math.round(h * k)];
}

async function drawPreviews() {
  const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
  for (const card of document.querySelectorAll('[data-bg]')) {
    const canvas = card.querySelector('canvas');
    const [pw, ph] = previewSize(card.dataset.bg);
    canvas.width = pw * 2;
    canvas.height = ph * 2;
    try {
      await paint(canvas, card.dataset.bg, theme);
    } catch (err) {
      console.error(err);
    }
  }
}

const bgSection = document.getElementById('fondos');
if (bgSection) {
  let drawn = false;
  new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) {
      drawn = true;
      drawPreviews();
      obs.disconnect();
    }
  }, { rootMargin: '400px' }).observe(bgSection);
  window.addEventListener('themechange', () => drawn && drawPreviews());
}

document.addEventListener('click', async (event) => {
  const b = event.target.closest('[data-bg-download]');
  if (!b) return;
  const preset = b.dataset.bgDownload;
  const theme = b.dataset.bgTheme;
  const { w, h } = PRESETS[preset];
  b.disabled = true;
  try {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    await paint(canvas, preset, theme);
    const name = `jga-fondo-${preset}-${theme === 'dark' ? 'oscuro' : 'claro'}-${w}x${h}.png`;
    save(await canvasBlob(canvas), name);
    flash(b);
    say(`Descargando ${name}`);
  } catch (err) {
    say(err.message, true);
  } finally {
    b.disabled = false;
  }
});

// ---------------------------------------------------------------- section index

const links = new Map([...document.querySelectorAll('.toc a')].map((a) => [a.hash.slice(1), a]));
const visible = new Set();
const sectionObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) visible.add(e.target.id);
    else visible.delete(e.target.id);
  }
  const current = [...links.keys()].find((id) => visible.has(id));
  for (const [id, a] of links) {
    if (id === current) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
  const active = current && links.get(current);
  const strip = active?.closest('ol');
  if (strip && getComputedStyle(strip).display === 'flex') {
    strip.scrollTo({ left: active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });
  }
}, { rootMargin: '-25% 0px -65% 0px' });
for (const id of links.keys()) {
  const el = document.getElementById(id);
  if (el) sectionObserver.observe(el);
}
