// 빌드된 워커에서 모든 쪽의 HTML을 렌더해 GitHub Pages용 정적 사이트를 dist/static 에 만든다.
// - robom.kr(커스텀 도메인 루트)에서 그대로 열리도록 자산 경로는 루트 기준(/assets/…)을 유지한다.
// - 새 사이트는 찾기·동네 고르기·날씨처럼 브라우저에서 움직이는 부분이 있어 하이드레이션 스크립트를 그대로 싣는다.
//   (쪽 사이 이동은 보통 링크라서 서버에 다시 묻는 요청이 없다.)
// - 이 스크립트는 `npm run build` 이후에 실행해야 한다. (tests/rendered-html.test.mjs 와 같은 렌더 방식)
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { raceFeedXml } from "./race-feed.mjs";
import { offPage, phoneOnly } from "./new-ui-off.mjs";
import { newUiOn, newUiPcOn, prerenderRoutes } from "./site-routes.mjs";
import { newUiHas } from "../lib/new-ui.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const staticDir = resolve(root, "dist", "static");
const routes = prerenderRoutes; // 로봄 앱 설치 안내(/get/runningbom/)를 포함한 전체 목록(scripts/site-routes.mjs)

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("prerender", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

function render(path) {
  return worker.fetch(
    new Request(`https://robom.kr${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

await rm(staticDir, { recursive: true, force: true });
await mkdir(staticDir, { recursive: true });
await cp(resolve(root, "dist", "client"), staticDir, {
  recursive: true,
  filter: (src) => !src.includes("/.vite") && !src.endsWith("/.assetsignore") && !src.endsWith("/_headers"),
});

function check(path, html) {
  if (!html.includes('<html lang="ko"')) throw new Error(`prerender sanity check failed for ${path}: lang="ko" 없음`);
  if (!/<script id="_R_">import\("\/assets\//.test(html)) throw new Error(`prerender sanity check failed for ${path}: 하이드레이션 스크립트 없음`);
  if (/(?:href|src)="(?:https?:)?\/\/(?:localhost|127\.0\.0\.1)/.test(html)) throw new Error(`prerender sanity check failed for ${path}: 로컬 주소가 남음`);
  // 정적 배포(GitHub Pages)에는 워커가 없다 → 빌드 때 워커가 <head> 바로 뒤에 끼운 회원 넘김이 index.html 에 박혀 있어야 한다.
  if (path === "/" && !/^[\s\S]*?<head><script>try\{if\(location\.pathname==="\/"&&localStorage\.getItem\(/.test(html.slice(0, html.indexOf("<head>") + 80))) throw new Error("prerender sanity check failed for /: 회원 넘김 스크립트가 <head> 바로 뒤에 없음");
  // 새 화면을 켠 빌드면 첫 화면 여덟 곳과 옛 기능 화면에 넘김 스크립트가 있어야 하고, 다른 쪽과 끈 빌드에는 없어야 한다.
  const moves = html.includes("t=f(location);if(!t)return;location.replace(t)");
  if (moves !== (newUiOn && newUiHas(path))) throw new Error(`prerender sanity check failed for ${path}: 새 화면 넘김 스크립트가 ${moves ? "있으면 안 됨" : "없음"}`);
}

for (const path of routes) {
  // 워커는 끝에 / 가 없는 주소로 답한다. 정적 파일은 <경로>/index.html 로 둔다.
  const response = await render(path === "/" ? "/" : path.replace(/\/$/, ""));
  if (response.status !== 200) throw new Error(`prerender failed for ${path}: HTTP ${response.status}`);
  let html = await response.text();

  // /auth/callback 의 인증 query 는 여기서 미리 지우지 않는다(R5 §1-5): 브라우저가 코드를 세션으로 바꾼 "다음에"
  // components/auth/CallbackView 가 지운다. 로그인 값이 없는 빌드에서는 같은 부품이 읽지 않고 곧바로 지운다.
  check(path, html);

  const outputDir = path === "/" ? staticDir : resolve(staticDir, path.replace(/^\/|\/$/g, ""));
  await mkdir(outputDir, { recursive: true });
  await writeFile(resolve(outputDir, "index.html"), html);
}

// 없는 주소에서 GitHub Pages 가 보여 줄 404 쪽.
const notFound = await render("/__not-found__");
if (notFound.status !== 404) throw new Error(`404 쪽 렌더 실패: HTTP ${notFound.status}`);
// 404 쪽은 검색에 올리지 않고, 제목도 "없는 쪽"으로 굽는다(프레임워크가 not-found 의 metadata 를 싣지 않아 여기서 맞춘다).
const notFoundHtml = (await notFound.text())
  .replace(/<title>[^<]*<\/title>/, "<title>길을 잘못 들었어요 | 로봄</title>")
  .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow"/>')
  .replace(/<link rel="canonical"[^>]*>/, "");
check("/404.html", notFoundHtml);
await writeFile(resolve(staticDir, "404.html"), notFoundHtml);

// 대회 새 소식 RSS(/races/feed.xml). 오늘(한국, 빌드 때 정한 날이 있으면 그 날, 자료 기준일보다 이르지 않게) 뒤의 대회만 담는다.
const racesData = JSON.parse(await readFile(resolve(root, "data", "races.json"), "utf8"));
const kstToday = process.env.NEXT_PUBLIC_BUILD_DAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.NEXT_PUBLIC_BUILD_DAY) ? process.env.NEXT_PUBLIC_BUILD_DAY : new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
await mkdir(resolve(staticDir, "races"), { recursive: true });
await writeFile(resolve(staticDir, "races", "feed.xml"), raceFeedXml(racesData, kstToday > racesData.asOf ? kstToday : racesData.asOf));

await writeFile(resolve(staticDir, ".nojekyll"), "");
// 비상으로 새 화면을 끈 배포: /m/ 을 바로 여는 앱도 옛 화면으로.
if (process.env.NEXT_PUBLIC_NEW_UI === "off") await writeFile(resolve(staticDir, "m", "index.html"), offPage);
// 휴대폰만 연 배포: PC 에서 /m/ 주소를 받은 사람은 옛 화면의 같은 자리로.
if (newUiOn && !newUiPcOn) await writeFile(resolve(staticDir, "m", "index.html"), phoneOnly(await readFile(resolve(staticDir, "m", "index.html"), "utf8")));
// 이전 배포의 서비스워커를 확실히 걷어내기 위해, public/sw.js가 복사되지 않았더라도 자기 파괴 sw.js를 보장한다.
const selfDestroyingSw = `// 로봄 사이트는 PWA로 동작하지 않는다. 이 서비스워커는 자기 자신을 해제하고 예전 캐시만 비운다.
const CACHE_PREFIX = "robom-site-v";
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX)).map((key) => caches.delete(key)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll();
    clients.forEach((client) => client.navigate(client.url));
  })());
});
`;
await writeFile(resolve(staticDir, "sw.js"), selfDestroyingSw);
// robom.kr 커스텀 도메인을 GitHub Pages에 연결한다.
await writeFile(resolve(staticDir, "CNAME"), "robom.kr\n");

// ── Cloudflare Pages 로 옮길 때(H, STATIC_TARGET=cloudflare): 보안 머리말(S5)·캐시 규칙 파일 `_headers` ──
// GitHub Pages 는 머리말을 정할 수 없어 기본(cache max-age=600, 보안 머리말 없음)으로 나간다. 옮기기 전에는 만들지 않는다(파일이 그대로 공개되므로).
// 규칙: 이름에 내용표(hash)가 붙은 /assets/* 는 1년·바뀌지 않음, 사진은 7일, 날씨 예보는 10분, 나머지(HTML)는 Cloudflare 기본(매번 확인).
// HSTS 는 preload·includeSubDomains 없이 1년(되돌리기 쉽게). CSP 는 겹쳐 띄우기 막기(frame-ancestors)만 — 전체 CSP 는 Report-Only 로 먼저 재 본 뒤.
const CLOUDFLARE_HEADERS = `/*
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  Permissions-Policy: geolocation=(self), camera=(), microphone=(), payment=(), usb=(), browsing-topics=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/m/js/*
  Cache-Control: public, max-age=31536000, immutable

/m/css/*
  Cache-Control: public, max-age=31536000, immutable

/m/data/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=2592000

/places/photos/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400

/weather-data/*
  Cache-Control: public, max-age=600, must-revalidate

/sw.js
  Cache-Control: no-cache
`;
if (process.env.STATIC_TARGET === "cloudflare") {
  await writeFile(resolve(staticDir, "_headers"), CLOUDFLARE_HEADERS);
  await rm(resolve(staticDir, "CNAME"), { force: true });
  await rm(resolve(staticDir, ".nojekyll"), { force: true });
}

console.log(`prerendered ${routes.length} static routes (+404) → ${staticDir}`);
