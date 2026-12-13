// 로그인·가입 쪽 렌더 결과 계약(R5 §4). 먼저 `npm run build` 가 돌아 있어야 한다(`npm test` 가 빌드한 뒤 tests/*.test.mjs 를 돌린다).
// 시험 빌드에는 로그인 값(NEXT_PUBLIC_SUPABASE_*)이 없으므로 "로그인 준비 중" 상태가 구워져 있어야 한다.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { prerenderRoutes, sitemapRoutes, welcomeRoutes } from "../scripts/site-routes.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("test", `auth-${process.pid}-${Date.now()}`);
const workerModule = import(workerUrl.href);

async function page(path) {
  const { default: worker } = await workerModule;
  const response = await worker.fetch(
    new Request(`https://robom.kr${path === "/" ? "/" : path.replace(/\/$/, "")}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const visible = html.replace(/<script(?![^>]*type="application\/ld\+json")(?![^>]*>try\{)[^>]*>[\s\S]*?<\/script>/g, "");
  return { html, visible };
}

const FORBIDDEN = ["곧 열려요", "가오픈", "맛보기", "무료 체험", "1월 오픈"];

test("로그인 쪽: 카카오 · 네이버 · Google 순서, 로그인 준비 중일 때는 잠그고 솔직하게", async () => {
  const { visible } = await page("/login/");
  const order = ["카카오로 시작하기", "네이버로 시작하기", "Google로 시작하기"].map((label) => visible.indexOf(label));
  assert.ok(order.every((index) => index > 0) && order[0] < order[1] && order[1] < order[2], `버튼 순서 ${order}`);
  assert.match(visible, /로그인 준비 중/);
  assert.equal((visible.match(/class="au-btn"[^>]*disabled=""/g) ?? []).length, 3, "버튼 3개 잠김");
  assert.doesNotMatch(visible, /type="password"|type="email"/);
  for (const word of FORBIDDEN) assert.ok(!visible.includes(word), `login: ${word}`);
  assert.doesNotMatch(visible, /\d+월 \d+일|20\d\d년 \d+월/, "로그인 쪽에 날짜를 말하지 않는다");
});

test("콜백 쪽은 검색에 올리지 않고 인증 값을 그리지 않는다", async () => {
  const { html, visible } = await page("/auth/callback");
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  assert.match(visible, /계정 없이 계속 이용/);
  const scrubber = await readFile(new URL("../app/auth/callback/auth-query-scrubber.tsx", import.meta.url), "utf8");
  assert.match(scrubber, /export function scrubAuthQuery/);
  const prerender = await readFile(new URL("../scripts/prerender-static.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(prerender, /history\.replaceState/, "정적 쪽이 코드를 읽기 전에 주소를 지우면 로그인이 안 된다");
  const callback = await readFile(new URL("../lib/auth/callback.ts", import.meta.url), "utf8");
  assert.ok(callback.indexOf("exchangeCode(code)") < callback.indexOf("deps.scrub();\n    if (exchanged.error)"), "코드 교환 뒤에 주소를 지운다");
});

test("가입 4단계 쪽(§39): 정적 HTML 은 확인 중 모습, 검색 제외, 사이트맵 제외, 플랜 단계 없음", async () => {
  assert.deepEqual(welcomeRoutes, ["/welcome/terms/", "/welcome/profile/", "/welcome/quiz/", "/welcome/app/"]);
  assert.ok(!prerenderRoutes.includes("/welcome/plan/"), "플랜 단계 주소 없음");
  for (const path of welcomeRoutes) {
    assert.ok(prerenderRoutes.includes(path), `prerender ${path}`);
    assert.ok(!sitemapRoutes.includes(path), `sitemap 제외 ${path}`);
    const { html, visible } = await page(path);
    assert.match(html, /<meta name="robots" content="noindex, nofollow"/, path);
    assert.match(visible, /class="wc-progress"/, `${path}: 진행 막대`);
    for (const label of ["약관", "프로필", "질문", "휴대폰"]) assert.ok(visible.includes(`>${label}<`), `${path}: ${label}`);
    assert.ok(!visible.includes(">내 플랜<"), `${path}: 진행 막대에 플랜 없음`);
    assert.equal((visible.match(/class="wc-bar"/g) ?? []).length, 4, `${path}: 4칸`);
    assert.doesNotMatch(visible, /href="\/welcome\/plan\//, `${path}: 플랜 단계 링크 없음`);
    assert.match(visible, /확인 중/, `${path}: 브라우저가 로그인 상태를 확인하기 전 모습`);
    for (const word of FORBIDDEN) assert.ok(!visible.includes(word), `${path}: ${word}`);
  }
  const sitemap = await readFile(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  assert.doesNotMatch(sitemap, /\/welcome\//);
});

test("첫 화면·회원 화면의 작은 스크립트는 세션 값을 읽지 않고 있는지만 본다", async () => {
  const home = (await page("/")).html;
  const go = '<script>try{if(location.pathname==="/"&&localStorage.getItem("robom-auth"))location.replace("/today/")}catch(e){}</script>';
  assert.ok(home.includes(go), "첫 화면 넘김: \"/\" 에서 세션 표시가 있는지만 본다");
  // 머리 맨 앞(스타일·글꼴보다 먼저) — 스타일을 기다리지 않아 회원이 첫 화면을 보지 않는다(12/11).
  assert.ok(home.indexOf(go) < home.indexOf('rel="stylesheet"'), "넘김 스크립트는 스타일보다 앞");
  const today = await page("/today/");
  assert.match(today.html, /try\{if\(localStorage\.getItem\("robom-auth"\)\)document\.documentElement\.dataset\.member="1"\}catch\(e\)\{\}/);
  assert.match(today.visible, /예시 러너의 화면 · 앱에서 달리면 내 기록으로/, "로그인 값이 없는 빌드는 지금 미리 보기 띠 그대로");
  assert.match(today.visible, /class="mb-preview"/);
  const settings = await page("/settings/");
  assert.match(settings.visible, /로그인 준비 중/, "왼쪽 메뉴 로그인 칸");
});

test("@supabase/supabase-js 는 2.119.2 정확히 고정, 비밀 열쇠·운영 값은 저장소와 빌드에 없다", async () => {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dependencies["@supabase/supabase-js"], "2.119.2");
  const lock = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url), "utf8"));
  assert.equal(lock.packages["node_modules/@supabase/supabase-js"].version, "2.119.2");
  const sources = [];
  for (const dir of ["lib/auth", "components/auth", "components/welcome"]) {
    for (const name of await readdir(new URL(`../${dir}/`, import.meta.url))) sources.push(await readFile(new URL(`../${dir}/${name}`, import.meta.url), "utf8"));
  }
  const all = sources.join("\n");
  assert.doesNotMatch(all, /service_role|sb_secret_|SERVICE_ROLE/i);
  assert.doesNotMatch(all, /hvwvcockihozxmudltzt/, "프로젝트 주소는 빌드 값으로만");
  assert.doesNotMatch(all, /eyJ[A-Za-z0-9_-]{20,}\./, "열쇠 값을 적지 않는다");
  assert.match(all, /flowType: "pkce"/);
  assert.match(all, /detectSessionInUrl: false/);
});
