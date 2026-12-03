// ==UserScript==
// @name         Outrider – Strava heatmap bridge
// @namespace    https://stayrudee.github.io/mtb-planner/
// @version      2.4
// @description  Lets Outrider load Strava Global Heatmap tiles with your own Strava login (like the Strava Heatmap extension does) and open short Mapy.com links.
// @match        https://stayrudee.github.io/mtb-planner/*
// @match        https://www.strava.com/maps/global-heatmap*
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @connect      content-a.strava.com
// @connect      mapy.com
// @connect      mapy.cz
// @connect      www.strava.com
// @connect      strava.app.link
// @downloadURL  https://stayrudee.github.io/mtb-planner/tools/outrider-strava.user.js
// @updateURL    https://stayrudee.github.io/mtb-planner/tools/outrider-strava.user.js
// @run-at       document-end
// @inject-into  content
// ==/UserScript==
//
// Desktop (Tampermonkey): the request carries your strava.com login automatically.
// iPad (Userscripts app): Safari does not attach strava.com cookies to userscript requests, so the
// script picks up the heatmap pass (CloudFront-* and _strava_idcf cookies) while you have
// strava.com/maps/global-heatmap open, stores it inside the Userscripts app only, and sends it with
// the tile requests. The pass lasts about a day: open the Strava heatmap again when tiles stop.

(function () {
  const NEED = ['_strava_idcf', 'CloudFront-Key-Pair-Id', 'CloudFront-Policy', 'CloudFront-Signature'];
  const getV = (k, d) => (typeof GM !== 'undefined' && GM.getValue) ? GM.getValue(k, d) : Promise.resolve(d);
  const setV = (k, v) => (typeof GM !== 'undefined' && GM.setValue) ? GM.setValue(k, v) : Promise.resolve();

  // ---- on strava.com: remember the heatmap pass
  if (location.hostname === 'www.strava.com') {
    const jar = Object.fromEntries(document.cookie.split(/;\s*/).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
    const found = NEED.filter(n => jar[n]);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99999;background:#0b0b0b;color:#fff;font:600 14px system-ui;padding:10px 14px;border-radius:10px;box-shadow:0 2px 10px #0006;max-width:320px';
    if (found.length === NEED.length) {
      setV('heatCookie', NEED.map(n => n + '=' + jar[n]).join('; ')).then(() => setV('heatCookieAt', Date.now())).then(() => setV('heatWay', 'pass'));
      box.textContent = '🤘 Outrider: dostęp do heatmapy zapisany ✓ Wróć do Outridera i odśwież.';
    } else {
      setV('heatCookieMissing', NEED.filter(n => !jar[n]).join(','));
      box.textContent = '🤘 Outrider: Safari ukrywa przepustkę heatmapy (' + (NEED.length - found.length) + ' z 4 niedostępne). Przybliż mapę i odśwież tę stronę; jeśli nadal – użyj proxy.';
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 9000);
    return;
  }

  // ---- on Outrider: tile bridge
  const xhr = (typeof GM !== 'undefined' && GM.xmlHttpRequest) ? GM.xmlHttpRequest : (typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null);
  const ok = /^https:\/\/content-a\.strava\.com\/identified\/globalheat\/[A-Za-z_]+\/[a-z]+\/\d{1,2}\/\d+\/\d+\.png(\?[\w=&.-]*)?$/;
  const okMapy = /^https:\/\/(www\.)?mapy\.(com|cz)\/s\/[A-Za-z0-9]{3,20}$/;   // short Mapy.com links → the page tells the full route address
  const hello = async () => {
    const at = await getV('heatCookieAt', 0), miss = await getV('heatCookieMissing', '');
    window.postMessage({ type: 'outrider-heat-ready', v: 2.4, mapy: true, strava: true, ok: !!xhr, pass: at ? Math.round((Date.now() - at) / 3600e3 * 10) / 10 : null, miss }, '*');
  };
  window.addEventListener('message', async (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;   // no e.source check: Safari runs userscripts in a separate world
    if (d.type === 'outrider-heat-ping') { hello(); return; }
    if (d.type !== 'outrider-heat-req' || !xhr) return;
    const reply = (status, body) => window.postMessage({ type: 'outrider-heat-res', id: d.id, status, body }, '*');
    if (typeof d.url === 'string' && okMapy.test(d.url)) {
      xhr({ method: 'GET', url: d.url, responseType: 'arraybuffer', anonymous: true, timeout: 15000,
        onload: (r) => { let b = r.status === 200 ? r.response : null; if (b && !(b instanceof ArrayBuffer) && b.buffer) b = b.buffer;
          const fin = r.finalUrl && !okMapy.test(r.finalUrl) ? new TextEncoder().encode('<!--final ' + r.finalUrl + ' -->').buffer : null;
          reply(b || fin ? 200 : r.status, b || fin); },
        onerror: () => reply(0, null), ontimeout: () => reply(0, null) });
      return;
    }
    // a Strava route / your own activity as GPX (the same 'Export GPX' as on strava.com, with your login), and app share links
    const okSt = /^https:\/\/www\.strava\.com\/((routes|activities)\/\d+\/export_gpx|activities\/\d+\/streams\?stream_types%5B%5D=latlng(&stream_types%5B%5D=altitude)?)$/, okSl = /^https:\/\/strava\.app\.link\/[A-Za-z0-9]{4,30}$/;
    if (typeof d.url === 'string' && (okSt.test(d.url) || okSl.test(d.url))) {
      xhr({ method: 'GET', url: d.url, responseType: 'arraybuffer', anonymous: false, withCredentials: true, timeout: 20000,
        onload: (r) => { let b = r.status === 200 ? r.response : null; if (b && !(b instanceof ArrayBuffer) && b.buffer) b = b.buffer;
          const fin = okSl.test(d.url) && r.finalUrl ? '<!--final ' + r.finalUrl + ' -->' : '';
          if (b && fin) { const t = new TextEncoder().encode(fin), m = new Uint8Array(t.length + b.byteLength); m.set(t); m.set(new Uint8Array(b), t.length); b = m.buffer; }
          reply(b ? 200 : r.status, b); },
        onerror: () => reply(0, null), ontimeout: () => reply(0, null) });
      return;
    }
    if (typeof d.url !== 'string' || !ok.test(d.url)) { reply(400, null); return; }
    // two ways in: the pass saved from the heatmap page (needed in Safari) and the browser's own strava.com login (Chrome/Edge/Firefox).
    // The saved pass expires after about a day – then the browser login is tried, and the winner is remembered.
    const cookie = await getV('heatCookie', ''), pref = await getV('heatWay', cookie ? 'pass' : 'own');
    const get = (way) => new Promise((res) => xhr({
      method: 'GET', url: d.url, responseType: 'arraybuffer', anonymous: false, withCredentials: true,
      headers: way === 'pass' && cookie ? { Cookie: cookie } : {}, cookie: way === 'pass' && cookie ? cookie : undefined,
      onload: (r) => { let b = r.status === 200 ? r.response : null; if (b && !(b instanceof ArrayBuffer) && b.buffer) b = b.buffer; res([r.status, b]); },
      onerror: () => res([0, null]), ontimeout: () => res([0, null]), timeout: 20000,
    }));
    let [st, body] = await get(pref);
    if ((st === 401 || st === 403) && cookie) { const other = pref === 'pass' ? 'own' : 'pass'; const [st2, b2] = await get(other); if (st2 === 200 || st2 === 404) { setV('heatWay', other); st = st2; body = b2; } }
    reply(st, body);
  });
  hello(); setTimeout(hello, 1500);
})();
