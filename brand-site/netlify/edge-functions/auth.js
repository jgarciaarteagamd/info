// Only the owner gets in. Every request (the page, the logos, the zip) must
// carry the user name and password saved in Netlify as the environment
// variables BRAND_USER and BRAND_PASSWORD. The browser asks for them once and
// remembers them. Without those variables the site stays closed.

const REALM = 'JGA brand';

const page = (title, text) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${title}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#03070c;color:#e2f5f8;font:16px/1.6 system-ui,sans-serif;padding:16px">
<main style="max-width:28rem"><p style="margin:0 0 6px;color:#74f1ff;font-weight:700;letter-spacing:.04em">JGA · Imagen corporativa</p><p style="margin:0;color:#94b6be">${text}</p></main></body></html>`;

const headers = (extra = {}) => ({
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  ...extra,
});

/** Compares two strings in constant time, via their SHA-256 digests. */
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

function credentials(request) {
  const [scheme, encoded] = (request.headers.get('authorization') || '').split(' ');
  if (!encoded || scheme.toLowerCase() !== 'basic') return null;
  try {
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
    const i = decoded.indexOf(':');
    return i < 0 ? null : [decoded.slice(0, i), decoded.slice(i + 1)];
  } catch {
    return null;
  }
}

export default async (request, context) => {
  const user = Netlify.env.get('BRAND_USER');
  const password = Netlify.env.get('BRAND_PASSWORD');
  if (!user || !password) {
    return new Response(page('Cerrado', 'Falta configurar BRAND_USER y BRAND_PASSWORD en Netlify.'), { status: 503, headers: headers() });
  }

  const given = credentials(request);
  if (given) {
    const [okUser, okPassword] = await Promise.all([same(given[0], user), same(given[1], password)]);
    if (okUser && okPassword) return context.next();
  }

  return new Response(page('Acceso privado', 'Esta página es privada.'), {
    status: 401,
    headers: headers({ 'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"` }),
  });
};

export const config = { path: '/*' };
