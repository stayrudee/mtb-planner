// ==UserScript==
// @name         Outrider – Strava heatmap bridge
// @namespace    https://stayrudee.github.io/mtb-planner/
// @version      1.1
// @description  Lets Outrider load Strava Global Heatmap tiles with your own Strava login (like the Strava Heatmap extension does), for the heatmap layers and Strava Slide.
// @match        https://stayrudee.github.io/mtb-planner/*
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// @connect      content-a.strava.com
// @run-at       document-start
// @inject-into  content
// ==/UserScript==
//
// How it works: the page cannot send your strava.com cookies (Safari and Chrome block that for other sites),
// but a userscript manager can – the same trick the Strava Heatmap browser extension uses.
// The page asks for a tile with window.postMessage, this script downloads it with your login
// and posts the bytes back. Only content-a.strava.com heatmap tile URLs are accepted.
//
// iPad/iPhone: install the free "Userscripts" app, enable it in Settings → Safari → Extensions,
// allow it on stayrudee.github.io, add this file. Desktop: Tampermonkey / Violentmonkey.
// Log in at strava.com in the same browser.

(function () {
  const xhr = (typeof GM !== 'undefined' && GM.xmlHttpRequest) ? GM.xmlHttpRequest : (typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null);
  const ok = /^https:\/\/content-a\.strava\.com\/identified\/globalheat\/[A-Za-z_]+\/[a-z]+\/\d{1,2}\/\d+\/\d+\.png(\?[\w=&.-]*)?$/;
  const hello = () => window.postMessage({ type: 'outrider-heat-ready', v: 1.1, ok: !!xhr }, '*');
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;   // no e.source check: Safari runs userscripts in a separate world
    if (d.type === 'outrider-heat-ping') { hello(); return; }
    if (d.type !== 'outrider-heat-req' || !xhr) return;
    const reply = (status, body) => window.postMessage({ type: 'outrider-heat-res', id: d.id, status, body }, '*');
    if (typeof d.url !== 'string' || !ok.test(d.url)) { reply(400, null); return; }
    xhr({
      method: 'GET', url: d.url, responseType: 'arraybuffer', anonymous: false, withCredentials: true,
      onload: (r) => { let b = r.status === 200 ? r.response : null; if (b && !(b instanceof ArrayBuffer) && b.buffer) b = b.buffer; reply(r.status, b); },
      onerror: () => reply(0, null), ontimeout: () => reply(0, null), timeout: 20000,
    });
  });
  hello(); document.addEventListener('DOMContentLoaded', hello); setTimeout(hello, 1500);
})();
