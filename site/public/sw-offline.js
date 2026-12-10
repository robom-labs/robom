// 홈 화면에 두기·끊겨도 보기(대개편 결정 2) — 준비만. 2단계에 lib/pwa.ts 의 PWA_OFFLINE_ON 을 켜야 등록된다(지금은 꺼짐).
// - 쪽(HTML): 망 먼저 → 끊기면 마지막으로 받은 쪽 → 그것도 없으면 /today/ 사본(끊김 띠가 함께 보인다).
// - 꾸밈·스크립트(/assets/ · /fonts/ · /icons/): 받은 것 먼저 쓰고 뒤에서 새로 받기.
// - 다른 주소(로그인·서버 자료·지도·날씨)와 POST 는 건드리지 않는다. 내 자료가 저장소에 남지 않게.
const CACHE = "robom-web-v1";
const SHELL = ["/today/", "/races/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL).catch(() => undefined)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("robom-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(auth|login|welcome|account|settings|me|log)\b/.test(url.pathname)) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) (await caches.open(CACHE)).put(request, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(request)) || (await caches.match("/today/")) || Response.error();
      }
    })());
    return;
  }
  if (/^\/(assets|fonts|icons|brand)\//.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      const fresh = fetch(request).then((response) => { if (response.ok) cache.put(request, response.clone()); return response; }).catch(() => hit);
      return hit || fresh;
    })());
  }
});
