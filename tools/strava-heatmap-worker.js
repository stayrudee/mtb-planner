// Outrider – private Strava Global Heatmap proxy (Cloudflare Worker, free plan)
//
// Why: iPad Safari never sends strava.com cookies to other sites, so Strava heatmap tiles
// cannot load directly in Outrider. This Worker fetches tiles with YOUR Strava cookies and
// adds a CORS header so Outrider can show them and "Strava Slide" can read them.
//
// Settings → Variables and Secrets (add as *Secrets*):
//   TOKEN           long random string; part of the tile URL, keeps the proxy private
//   STRAVA_COOKIES  the Cookie header of a tile request on strava.com/maps/global-heatmap
//                   (contains CloudFront-Policy, CloudFront-Signature, CloudFront-Key-Pair-Id, _strava_idcf)
//   STRAVA_SESSION  optional: value of the _strava4_session cookie, used to refresh the CloudFront
//                   cookies automatically (unverified – if tiles stop after ~24 h, paste new STRAVA_COOKIES)
//   ALLOW_ORIGIN    optional, default https://stayrudee.github.io
//
// Tile URL for Outrider:  https://<your-worker>.workers.dev/<TOKEN>/{sport}/{color}/{z}/{x}/{y}.png
//
// ⚠️ Strava's terms allow the heatmap only inside Strava (and for tracing into OpenStreetMap).
// Use this for yourself only, never share the URL. Your Strava account is at your own risk.

let cached = { cookie: null, until: 0 };

async function stravaCookies(env, force) {
  if (!force && cached.cookie && Date.now() < cached.until) return cached.cookie;
  if (env.STRAVA_SESSION) {
    try {
      const r = await fetch('https://www.strava.com/maps/global-heatmap', {
        headers: { Cookie: '_strava4_session=' + env.STRAVA_SESSION, 'User-Agent': 'Mozilla/5.0' },
        redirect: 'manual',
      });
      const set = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
      const parts = set.map(c => c.split(';')[0]).filter(c => /^(CloudFront-|_strava_idcf)/.test(c));
      if (parts.length >= 3) {
        cached = { cookie: parts.join('; '), until: Date.now() + 6 * 3600e3 };
        return cached.cookie;
      }
    } catch (e) { /* fall back to the pasted cookies */ }
  }
  cached = { cookie: env.STRAVA_COOKIES || '', until: Date.now() + 10 * 60e3 };
  return cached.cookie;
}

export default {
  async fetch(req, env, ctx) {
    const origin = env.ALLOW_ORIGIN || 'https://stayrudee.github.io';
    const cors = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET' } });

    const u = new URL(req.url);
    const m = u.pathname.match(/^\/([^/]+)\/([A-Za-z_]+)\/([a-z]+)\/(\d{1,2})\/(\d+)\/(\d+)\.png$/);
    if (!m || !env.TOKEN || m[1] !== env.TOKEN) return new Response('Not found', { status: 404, headers: cors });
    const [, , activity, color, z, x, y] = m;

    const cache = caches.default, key = new Request(u.origin + u.pathname);
    const hit = await cache.match(key);
    const headers = { ...cors, 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' };
    if (hit) return new Response(hit.body, { headers });

    const src = `https://content-a.strava.com/identified/globalheat/${activity}/${color}/${z}/${x}/${y}.png?v=19`;
    let r = await fetch(src, { headers: { Cookie: await stravaCookies(env) } });
    if (r.status === 401 || r.status === 403) r = await fetch(src, { headers: { Cookie: await stravaCookies(env, true) } });
    if (!r.ok) return new Response('Strava ' + r.status, { status: r.status, headers: cors });

    const res = new Response(r.body, { headers });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  },
};
