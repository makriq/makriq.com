// Serves the static site and one small API: /api/stats passes through the
// stats snapshot that the profile repo (makriq/makriq) refreshes every
// morning, cached at the edge for an hour.
const SNAPSHOT = 'https://raw.githubusercontent.com/makriq/makriq/main/render/snapshot.json';

const SECURITY = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

async function stats() {
  const res = await fetch(SNAPSHOT, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!res.ok) return Response.json({ error: 'upstream' }, { status: 502 });
  return new Response(res.body, {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=900' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    const res = url.pathname === '/api/stats' ? await stats() : await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    // Local previews embed the page in a frame; production never allows it.
    const local = env.LOCAL === '1'; // set in .dev.vars for wrangler dev
    for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, local ? v.replace(/; frame-ancestors 'none'/, '') : v);
    if (url.pathname.startsWith('/fonts/')) out.headers.set('cache-control', 'public, max-age=31536000, immutable');
    return out;
  },
};
