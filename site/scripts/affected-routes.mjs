// 바뀐 화면 고르기(12/10 0-C). PR 이 바꾼 파일 → import 지도를 거꾸로 따라가 영향받는 쪽(주소)과 그 쪽을 보는 e2e-page 스크립트를 고른다.
// 시험을 느슨하게 하려는 것이 아니다: 공용 파일(틀·공용 부품·스타일·시험 도구·설정·의존성)이 하나라도 바뀌면 "전체"다.
// 고른 쪽은 글자 맞춤 검사(fitcheck)에 "꼭 볼 쪽"으로 더하고(대표 쪽 위에), 고른 스크립트만 돌린다. e2e.mjs(공개 쪽 11폭)는 늘 돈다.
// 전체 764쪽 × 6폭 × 두 브라우저는 밤마다(nightly-full-check.yml)·main 으로 가는 PR·next 에 들어온 뒤 돈다.
//
// 쓰기:  node scripts/affected-routes.mjs --base origin/next [--head HEAD] [--json out.json] [--routes out.txt]
//        node scripts/affected-routes.mjs --files "site/app/plan/page.tsx,site/data/races.json"   (git 없이 시험용)
// 결과(표준 출력 JSON): { mode: "full"|"affected"|"none", reason, changed, routes, scripts, templates }
//   full     = 모든 e2e-page 스크립트 + 전체 fitcheck(조각 나눔)
//   affected = 고른 스크립트 + 대표 fitcheck + routes
//   none     = 사이트 화면에 닿지 않는 변경(문서 등): e2e 없음(lint·형 검사·단위 시험은 그대로 돈다)
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = join(siteRoot, "..");
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith("--") ? [...pairs, [arg.slice(2), all[i + 1]?.startsWith("--") ? "1" : all[i + 1] ?? "1"]] : pairs), []));

// ── 1. e2e-page 스크립트가 보는 주소(넉넉하게). 스크립트 안의 goto 주소에서 모았다(12/10). 새 스크립트는 여기 한 줄 더한다. ──
// 표에 없는 새 e2e-page 스크립트는 늘 돈다(빠뜨리지 않게).
export const SCRIPT_ROUTES = {
  "e2e-page-admin.mjs": /^\/(admin|meet)\//,
  "e2e-page-auth.mjs": /^\/(login|auth|welcome|today|log)\//,
  "e2e-page-coursemap.mjs": /^\/(races\/[^/]+|places)\//,
  // v2 틀: 창·시트 뒤로 = 닫기(셸 겹창) · 위치 한 창구(오늘 → 대회 → 코스).
  "e2e-page-frame.mjs": /^\/(today|races|places)\//,
  // 14: 러닝 사전 모음·낱말 쪽(검색·탭·아픈 낱말 줄·밑줄 팝업·183쪽 세기).
  "e2e-page-dict.mjs": /^\/dict\//,
  // ㉑ 21-W1: 훈련 › 근력 탭(칩 2 · 목록 · 준비 바닥 0 · 요청에 자리 · 도구 0) · 러닝 사전 › 동작 거르기 · 설정 › 근력.
  "e2e-page-kit-strength.mjs": /^\/(train|settings)\//,
  "e2e-page-kit-dict.mjs": /^\/dict\//,
  // ⑱-17: 사전 동작 쪽(하는 법 3줄 · 흔한 실수 · 더 쉽게/어렵게 · 빈 그림 칸은 안 그림 · 기록 칸 안 보임).
  "e2e-page-moves.mjs": /^\/dict\/moves\//,
  "e2e-page-hash.mjs": /^\/(places|races)\//,
  "e2e-page-live.mjs": /^\/(me|meet|premium|train)\//,
  // 0-B: 위치 물음 세기(누르기 전 0번) — 동네 알약·위치 칩이 있는 쪽을 돈다.
  "e2e-page-loc.mjs": /^\/($|(today|places|races|meet|welcome|settings|plan|login|train|tools)\/)/,
  "e2e-page-today.mjs": /^\/today\//,
  "e2e-page-gate.mjs": /^\/(today|plan|races|meet|log|me|settings|train)\//,
  "e2e-page-log.mjs": /^\/log\//,
  "e2e-page-log-sync.mjs": /^\/log\//,
  "e2e-page-map.mjs": /^\/($|places\/)/,
  "e2e-page-me-settings.mjs": /^\/(me|settings)\//,
  "e2e-page-meet.mjs": /^\/meet\//,
  // 8 모임·톡방 1차: 손님 문 · 마지막 말+안 읽은 수 · 이전 말 · 1명부터 글(가짜 로그인 + 가짜 서버).
  "e2e-page-meet-v2.mjs": /^\/meet\//,
  // ⑱-19 톡 창 여러 개 · ⑱-20 왕관(모임 · 톡방 화면에 뜸).
  "e2e-page-talk.mjs": /^\/meet\//,
  // ⑲ 게시판: 목록 · 글 · 글쓰기 · 손님 문 · 스위치 꺼짐 숨김 · 모임 3칸(가짜 로그인 + 가짜 서버).
  "e2e-page-board.mjs": /^\/(board|meet)\//,
  "e2e-page-board-cert.mjs": /^\/board\//,
  "e2e-page-board-cert-write.mjs": /^\/board\//,
  // ⑳ 20-P2: 기록 상세 카드 · [저장] · [인증] · 오늘 칩(가짜 로그인 + 가짜 서버).
  "e2e-page-cert-records.mjs": /^\/(log|today|board)\//,
  // ㉑ 21-P2: 틀 블록 · 근력 칩 → 목록 · 준비 바닥 0 · [다른 동작으로](따라 하기 겹침).
  "e2e-page-kit.mjs": /^\/(train|today)\//,
  "e2e-page-misc.mjs": /^\/($|help\/|places\/$|premium\/|start\/|today\/|404)/,
  "e2e-page-nickname.mjs": /^\/(welcome|settings)\//,
  // ㉒ 22-W0: 빌드한 모든 쪽에서 프리미엄 글을 훑으므로 어느 쪽이든 바뀌면 돈다(브라우저: /premium/ · /refund/ + 22-P1 훈련 · 플랜 · 기록 · 오늘 2폭).
  "e2e-page-open.mjs": /./,
  "e2e-page-plan.mjs": /^\/plan\//,
  "e2e-page-seo.mjs": /^\/(guide|places|races|tools)\//,
  "e2e-page-sequence.mjs": /^\/(train|today)\//,
  // 훈련 옆 내 폰 미리보기(⑱-4)가 플랜 화면 폰 미리보기와 같은지 /plan/ 도 열어 봐요.
  "e2e-page-train.mjs": /^\/(train|plan)\//,
  // 11b: 러닝 도구 모음·도구 쪽 전부(값 기억·공유·마일·회원).
  "e2e-page-tools.mjs": /^\/tools\//,
  // ⑱-9 러닝 도구 43칸 탭 · 단계 · 옮긴 주소.
  "e2e-page-tools-tabs.mjs": /^\/tools\//,
  "e2e-page-welcome.mjs": /^\/(login|welcome|auth|today)\//,
};
// ⑲ 19-F1 동네 고르기 3판(region-pick): 확인 카드 · 근처 칩 · 자동완성 · 처음 온 사람 · 네트워크 좌표 0(대회 · 코스 쪽에서).
SCRIPT_ROUTES["e2e-page-region.mjs"] = /^\/(races|places)\//;
// ⑳ 20-M1 정모 지도 2판: 핀 40개(겹침 · 묶음 합 · 시트 · 가운데) · 다시 찾기 · ◎ · 지도 안 0개 · 손님 개수(좌표 0).
// 묶음 4 서버 저장 스위치 꺼짐: 회원이 플랜 · 훈련 · 기록 · 오늘을 눌러도 새 서버 저장 요청 0(lib/live/server-save · blocks · log · records 가 닿는 쪽).
SCRIPT_ROUTES["e2e-page-save-off.mjs"] = /^\/(plan|train|log|today)\//;
// 훈련 화면 다섯째 판(내 플랜 · 러닝 · 근력 · 프로그램): 담기 · 끌기 · 기록 · 프로그램 · 타이머. 두 쪽이 같은 부품(components/train-week)을 쓴다.
SCRIPT_ROUTES["e2e-page-train-week.mjs"] = /^\/(plan|train)\//;
// 같은 아이디로 이어 보기: PC ↔ 휴대폰 두 브라우저가 가짜 서버 하나로 훈련 · 기록 · 프로그램을 주고받음(lib/account-sync · components/account).
SCRIPT_ROUTES["e2e-page-account-sync.mjs"] = /^\/(plan|train)\//;
// 새 화면(/m/): 앱 라우터 쪽이 아니라 주소로는 안 걸린다. ui · ui-src 가 바뀌면 아래에서 바로 고른다.
SCRIPT_ROUTES["e2e-page-new-ui.mjs"] = /^\/m\//;

// ── 2. 화면에 닿지 않는 파일(바뀌어도 e2e 를 고르지 않음). 단위 시험·lint·형 검사는 늘 돈다. ──
const NO_RENDER = [
  /\.md$/i, /^site\/tests\//, /^site\/screenshots\//,
  /^site\/scripts\/(indexnow|a11y-production|screenshots|map-shots-naver|data-coverage|fill-place-info|import-race-courses|build-races|data-corrections|kma-forecast|build-region-shapes|generate-og-image|generate-brand-favicons)\.mjs$/,
  /^site\/race-factory\//,
  /^\.github\/workflows\/(daily-|monthly-|weekly-|race-watch|registry-drift|security-audit|operations-watchdog|data-auto-merge|family-contract)/,
  /^(docs|reports|context|\.agents|\.claude)\//,
];
// ── 3. 공용(바뀌면 전체): 시험 도구·빌드 설정·의존성·운영 레지스트리·워크플로 ──
const SHARED = [
  /^site\/(package(-lock)?\.json|vite\.config\.ts|next\.config\.ts|postcss\.config\.mjs|tsconfig\.json|eslint\.config\.mjs)$/,
  /^site\/scripts\//, /^site\/worker\//, /^site\/build\//, /^site\/public\/(?!places\/|races\/)/,
  /^ops\//, /^\.github\//, /^brand\//, /^VERSION$/,
];

const RACE_KEYED = new Set(["data/race-venues.json", "data/race-courses.json"]);
const ITEM_PAGES = /^app\/(races\/\[[^/]+\]|places\/\[[^/]+\]\/\[[^/]+\])\/page\.tsx$/;
const exts = [".tsx", ".ts", ".css", ".json", ".mjs", ".js", "/index.ts", "/index.tsx"];
const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function resolveSpec(from, spec) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = normalize(join(dirname(from), spec));
  else return null;
  if (existsSync(join(siteRoot, base)) && statSync(join(siteRoot, base)).isFile()) return base;
  for (const ext of exts) if (existsSync(join(siteRoot, base + ext))) return base + ext;
  return null;
}
const depCache = new Map();
function deps(file) {
  if (depCache.has(file)) return depCache.get(file);
  const out = [];
  const abs = join(siteRoot, file);
  if (existsSync(abs)) {
    const source = readFileSync(abs, "utf8");
    if (/\.(tsx?|mjs|js)$/.test(file)) for (const match of source.matchAll(IMPORT)) { const r = resolveSpec(file, match[1] ?? match[2] ?? match[3]); if (r) out.push(r); }
    else if (file.endsWith(".css")) for (const match of source.matchAll(/@import\s+["']([^"']+)/g)) { const r = resolveSpec(file, match[1]); if (r) out.push(r); }
  }
  depCache.set(file, out);
  return out;
}
function closure(start) {
  const seen = new Set();
  const stack = [...start];
  while (stack.length) { const file = stack.pop(); if (seen.has(file)) continue; seen.add(file); stack.push(...deps(file)); }
  return seen;
}
function walk(dir, name, found = []) {
  for (const entry of readdirSync(join(siteRoot, dir), { withFileTypes: true })) {
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) walk(rel, name, found); else if (name.test(entry.name)) found.push(rel.split("\\").join("/"));
  }
  return found;
}

/** 화면 시험 전부(은퇴한 scripts/retired/ 는 뺌 — 그 화면이 이제 없음). 바뀐 것만 볼 때도 전체로 볼 때도 이 목록 하나. */
export const pageScripts = () => walk("scripts", /^e2e-page-[\w-]+\.mjs$/).filter((path) => !path.startsWith("scripts/retired/")).map((path) => path.slice("scripts/".length)).sort();

/** app/races/[slug]/page.tsx → /^\/races\/[^/]+\/$/ (모임 괄호 폴더는 주소에 없음). */
function templateRegex(pageFile) {
  const parts = dirname(pageFile).split("/").slice(1).filter((part) => !/^\(.*\)$/.test(part));
  const body = parts.map((part) => (/^\[\[?\.\.\./.test(part) ? ".*" : /^\[.*\]$/.test(part) ? "[^/]+" : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("/");
  return new RegExp(`^/${body}${body ? "/" : ""}$`);
}

const jsonIds = (text, key, idOf) => { try { return new Map(JSON.parse(text)[key].map((item) => [idOf(item), JSON.stringify(item)])); } catch { return new Map(); } };
const gitShow = (ref, path) => { try { return execFileSync("git", ["show", `${ref}:${path}`], { cwd: repoRoot, encoding: "utf8", maxBuffer: 1 << 28 }); } catch { return ""; } };
/** 대회 id 를 열쇠로 한 자료(race-venues.json · race-courses.json: { "<대회 id>": … }) → 값이 바뀌거나 빠지거나 새로 생긴 id. */
export function keyedChanges(beforeText, afterText) {
  const parse = (text) => { try { return new Map(Object.entries(JSON.parse(text)).map(([id, value]) => [id, JSON.stringify(value)])); } catch { return new Map(); } };
  const before = parse(beforeText);
  const after = parse(afterText);
  const ids = new Set();
  for (const [id, value] of after) if (before.get(id) !== value) ids.add(id);
  for (const id of before.keys()) if (!after.has(id)) ids.add(id);
  return [...ids];
}
function changedIds(path, key, idOf, base) {
  const before = jsonIds(gitShow(base, path), key, idOf);
  const after = jsonIds(readFileSync(join(repoRoot, path), "utf8"), key, idOf);
  const ids = new Set();
  for (const [id, value] of after) if (before.get(id) !== value) ids.add(id);
  for (const id of before.keys()) if (!after.has(id)) ids.add(id);
  return [...ids];
}

export async function affected({ changed, base }) {
  const r = await import("./site-routes.mjs");
  const allRoutes = [...r.prerenderRoutes, "/404.html"];
  const pages = walk("app", /^page\.tsx$/);
  const layouts = walk("app", /^layout\.tsx$/);
  const rootLayout = closure(["app/layout.tsx"]);
  // 쪽마다: 그 page.tsx + 위쪽 layout.tsx(뿌리 빼고) 의 import 사슬. not-found 는 404 쪽.
  const pageDeps = new Map(pages.map((page) => {
    const own = layouts.filter((layout) => layout !== "app/layout.tsx" && page.startsWith(dirname(layout) + "/"));
    return [page, closure([page, ...own])];
  }));
  if (existsSync(join(siteRoot, "app/not-found.tsx"))) pageDeps.set("app/not-found.tsx", closure(["app/not-found.tsx"]));
  const templateOf = (page) => (page === "app/not-found.tsx" ? /^\/404\.html$/ : templateRegex(page));

  const reasons = [];
  const routes = new Set();
  const scripts = new Set();
  const templates = new Set();
  let full = false;
  let renders = false;
  const markFull = (why) => { full = true; reasons.push(why); };
  /** 자료 파일을 부르는 다른 쪽(첫 화면·모아 보기·플랜 만들기 등)도 넣는다.
   *  항목마다 쪽 하나인 틀(대회 상세 207·코스 상세 278)은 바뀐 id 의 쪽만 넣고, 나머지 그 틀 쪽(옆 대회 카드 등)은 대표 쪽이 보고
   *  전체는 밤 검사·main PR 이 본다. */
  const addUsers = (file, skip) => {
    for (const [page, set] of pageDeps) {
      if (!set.has(file) || skip.test(page)) continue;
      const regex = templateOf(page);
      templates.add(page);
      allRoutes.filter((route) => regex.test(route)).forEach((route) => routes.add(route));
    }
  };

  for (const path of changed) {
    if (NO_RENDER.some((rule) => rule.test(path))) continue;
    renders = true;
    const script = path.match(/^site\/scripts\/(e2e-page-[\w-]+\.mjs)$/)?.[1];
    if (script) { scripts.add(script); continue; }
    if (path === "site/scripts/affected-routes.mjs") continue; // 고르기 도구 자신은 단위 시험(tests/affected-routes)이 본다
    if (SHARED.some((rule) => rule.test(path))) { markFull(`공용 ${path}`); continue; }
    if (!path.startsWith("site/")) { markFull(`사이트 밖 ${path}`); continue; }
    const file = path.slice("site/".length);
    if (/^ui(-src)?\//.test(file)) { scripts.add("e2e-page-new-ui.mjs"); continue; }
    if (RACE_KEYED.has(file)) {
      // 대회마다 따로인 자료(장소 · 코스 선): 바뀐 대회의 상세 쪽만 + 이 자료를 부르는 다른 쪽. 대회 상세 나머지 쪽은 대표 쪽이 보고,
      // 전체는 next 에 들어온 뒤 · 밤 검사 · main PR 이 본다(races.json 과 같은 규칙). 40개가 넘게 바뀌면 예전처럼 그 틀의 모든 쪽.
      const ids = keyedChanges(gitShow(base, path), readFileSync(join(repoRoot, path), "utf8"));
      if (ids.length > 40) { addUsers(file, /^$/); continue; }
      ids.map((id) => `/races/${id}/`).filter((route) => allRoutes.includes(route)).forEach((route) => routes.add(route));
      addUsers(file, ITEM_PAGES);
      continue;
    }
    if (file === "data/races.json") {
      const ids = changedIds(path, "races", (race) => race.id, base);
      if (ids.length > 40) { markFull(`대회 자료 ${ids.length}개 바뀜`); continue; }
      ids.forEach((id) => routes.add(`/races/${id}/`));
      [...r.collectionRoutes, "/races/", "/"].forEach((route) => routes.add(route));
      addUsers(file, ITEM_PAGES);
      continue;
    }
    if (file === "data/places.json") {
      const sidoSlug = Object.fromEntries([...readFileSync(join(siteRoot, "data/regions.ts"), "utf8").matchAll(/\{ name: "([^"]+)", slug: "([a-z-]+)"/g)].map((m) => [m[1], m[2]]));
      const before = jsonIds(gitShow(base, path), "places", (place) => place.id);
      const after = JSON.parse(readFileSync(join(siteRoot, file), "utf8")).places;
      const ids = changedIds(path, "places", (place) => place.id, base);
      if (ids.length > 40) { markFull(`코스 자료 ${ids.length}개 바뀜`); continue; }
      for (const id of ids) {
        const place = after.find((item) => item.id === id) ?? JSON.parse(before.get(id) ?? "{}");
        const slug = sidoSlug[place.sido];
        if (!slug) { markFull(`코스 ${id} 시·도 모름`); continue; }
        routes.add(`/places/${slug}/${id}/`); routes.add(`/places/${slug}/`);
      }
      ["/places/", "/"].forEach((route) => routes.add(route));
      addUsers(file, ITEM_PAGES);
      continue;
    }
    if (file.startsWith("public/")) {
      // 사진처럼 쪽 하나에 딸린 파일(public/places/photos/<코스 id>-<번호>[-t].webp 등) → 그 id 가 든 주소.
      const id = file.split("/").pop().replace(/\.[a-z0-9]+$/i, "").replace(/-t$/, "").replace(/[-_]\d+$/, "");
      const hits = id ? allRoutes.filter((route) => route.includes(`/${id}/`)) : [];
      if (!hits.length) { markFull(`공용 그림 ${file}`); continue; }
      hits.forEach((route) => routes.add(route));
      continue;
    }
    if (!existsSync(join(siteRoot, file))) { markFull(`지운 파일 ${file}`); continue; }
    if (rootLayout.has(file)) { markFull(`모든 쪽의 틀 ${file}`); continue; }
    const hitPages = [...pageDeps].filter(([, set]) => set.has(file)).map(([page]) => page);
    if (/^app\/.*page\.tsx$/.test(file) && !hitPages.includes(file)) hitPages.push(file);
    if (!hitPages.length) {
      // 어떤 쪽도 부르지 않는 파일(새로 만들고 아직 안 씀, 또는 시험 전용) → 화면 영향 없음.
      continue;
    }
    if (hitPages.length > pages.length / 3) { markFull(`공용 ${file} (${hitPages.length}개 쪽이 씀)`); continue; }
    for (const page of hitPages) {
      const regex = templateOf(page);
      templates.add(page);
      allRoutes.filter((route) => regex.test(route)).forEach((route) => routes.add(route));
    }
  }

  const known = Object.keys(SCRIPT_ROUTES);
  const present = pageScripts();
  if (full) return { mode: "full", reason: reasons.slice(0, 5).join(" · "), changed, routes: [], scripts: present, templates: [] };
  if (!renders || (!routes.size && !scripts.size)) return { mode: "none", reason: "화면에 닿는 변경 없음", changed, routes: [], scripts: [], templates: [] };
  for (const script of present) {
    if (!known.includes(script)) { scripts.add(script); continue; }
    if ([...routes].some((route) => SCRIPT_ROUTES[script].test(route))) scripts.add(script);
  }
  return { mode: "affected", reason: `바뀐 쪽 ${routes.size}개`, changed, routes: [...routes].sort(), scripts: [...scripts].filter((script) => present.includes(script)).sort(), templates: [...templates].sort() };
}

// ── CI 일 나누기(matrix): 브라우저 둘 × {공개 쪽 e2e.mjs · e2e-page 스크립트 묶음 · fitcheck 조각} 이 동시에 돈다 ──
// 스크립트 무게 = 12/9 WebKit 실행 초(guardrails 기록). 크로미움은 약 절반. 모르는 스크립트는 60초로 본다.
const SCRIPT_SECONDS = { "e2e-page-admin.mjs": 15, "e2e-page-auth.mjs": 49, "e2e-page-coursemap.mjs": 40, "e2e-page-frame.mjs": 45, "e2e-page-gate.mjs": 30, "e2e-page-hash.mjs": 28, "e2e-page-live.mjs": 12, "e2e-page-loc.mjs": 40, "e2e-page-log.mjs": 52, "e2e-page-map.mjs": 12, "e2e-page-me-settings.mjs": 30, "e2e-page-meet.mjs": 60, "e2e-page-misc.mjs": 130, "e2e-page-nickname.mjs": 70, "e2e-page-open.mjs": 60, "e2e-page-plan.mjs": 26, "e2e-page-seo.mjs": 26, "e2e-page-today.mjs": 45, "e2e-page-tools.mjs": 60, "e2e-page-train.mjs": 75, "e2e-page-welcome.mjs": 170 };
// fitcheck 한 쪽(6폭)에 드는 초: 12/9 전체 764쪽 크로미움 1832초·웹킷 3202초(탭 3개) → 쪽당 2.4초·4.2초.
const FIT_SECONDS = { chromium: 2.4, webkit: 4.2 };
const TARGET_SECONDS = 330; // 일 하나가 준비(약 2분) 뒤 5분 남짓에 끝나게
// 14(사전): 위 표와 같은 값 표(다른 묶음 PR 과 같은 줄을 고치지 않게 따로 한 줄). 웹킷 실행 초.
SCRIPT_SECONDS["e2e-page-dict.mjs"] = 45;
// 8(모임) 1차: 3폭 × 손님·회원·스위치 켬.
SCRIPT_SECONDS["e2e-page-meet-v2.mjs"] = 60;
// ⑱-19 톡 창: 5폭 손님 + 4폭 회원 + 옛 방식 재기(크로미움만).
SCRIPT_SECONDS["e2e-page-talk.mjs"] = 90;
SCRIPT_SECONDS["e2e-page-kit-strength.mjs"] = 60;
SCRIPT_SECONDS["e2e-page-kit-dict.mjs"] = 40;
SCRIPT_SECONDS["e2e-page-moves.mjs"] = 40;
// ⑲ 19-F1 동네 고르기 3판(region-pick): 2폭 × 확인 카드 · 자동완성 + 처음 온 사람 2.
SCRIPT_SECONDS["e2e-page-region.mjs"] = 40;
// ⑳ 20-M1 정모 지도 2판: 3폭 × 회원 · 2폭 × (다시 찾기 · ◎ · 손님).
SCRIPT_SECONDS["e2e-page-save-off.mjs"] = 60;
SCRIPT_SECONDS["e2e-page-account-sync.mjs"] = 40;
SCRIPT_SECONDS["e2e-page-new-ui.mjs"] = 40;

export async function sampleCount() {
  const r = await import("./site-routes.mjs");
  const groups = [[...r.raceRoutes, ...r.movedRaceRoutes], r.placeDetailRoutes, [...r.placeRoutes, ...r.movedPlaceRoutes], r.raceMonthRoutes, r.raceRegionRoutes, r.raceDistanceRoutes, r.logRoutes, [`/privacy/${r.ROBOM_APP_ID}/`, ...r.oldAppRoutes]];
  const total = r.prerenderRoutes.length + 1;
  return total - groups.reduce((sum, group) => sum + group.length, 0) + groups.reduce((sum, group) => sum + Math.min(4, group.length), 0);
}

export async function buildMatrix(result) {
  if (result.mode === "none") return { include: [] };
  const include = [];
  const fitPages = result.mode === "full" ? (await import("./site-routes.mjs")).prerenderRoutes.length + 1 : (await sampleCount()) + result.routes.length;
  for (const browser of ["chromium", "webkit"]) {
    const scale = browser === "webkit" ? 1 : 0.55;
    include.push({ browser, part: "core", label: "공개 쪽 11폭", scripts: "", shard: "" });
    const scripts = [...result.scripts].sort((a, b) => (SCRIPT_SECONDS[b] ?? 60) - (SCRIPT_SECONDS[a] ?? 60));
    const total = scripts.reduce((sum, script) => sum + (SCRIPT_SECONDS[script] ?? 60) * scale, 0);
    const bins = Array.from({ length: Math.max(1, Math.min(4, Math.ceil(total / TARGET_SECONDS))) }, () => ({ seconds: 0, scripts: [] }));
    for (const script of scripts) { const bin = bins.reduce((low, item) => (item.seconds < low.seconds ? item : low)); bin.scripts.push(script); bin.seconds += (SCRIPT_SECONDS[script] ?? 60) * scale; }
    bins.filter((bin) => bin.scripts.length).forEach((bin, i, all) => include.push({ browser, part: "pages", label: `화면 시험 ${i + 1}/${all.length}`, scripts: bin.scripts.join(" "), shard: "" }));
    // 탭 4개(CI 4코어)로 탭 3개 기록보다 약 25% 빠르게 본다.
    const shards = Math.max(1, Math.min(8, Math.ceil((fitPages * FIT_SECONDS[browser] * 0.75) / TARGET_SECONDS)));
    for (let i = 1; i <= shards; i++) include.push({ browser, part: "fit", label: `글자 맞춤 ${i}/${shards}`, scripts: "", shard: `${i}/${shards}` });
  }
  return { include };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("affected-routes.mjs")) {
  const base = args.base ?? "origin/next";
  let result;
  if (args.mode === "full" || args.mode === "none") {
    result = { mode: args.mode, reason: args.reason ?? `${args.mode} 지정`, changed: [], routes: [], scripts: args.mode === "full" ? pageScripts() : [], templates: [] };
  } else {
    const changed = args.files
      ? args.files.split(",").map((path) => path.trim()).filter(Boolean)
      : execFileSync("git", ["diff", "--name-only", `${base}...${args.head ?? "HEAD"}`], { cwd: repoRoot, encoding: "utf8" }).split("\n").filter(Boolean);
    result = await affected({ changed, base });
  }
  if (args.json) writeFileSync(args.json, `${JSON.stringify(result, null, 1)}\n`);
  if (args.routes) writeFileSync(args.routes, result.routes.join("\n") + (result.routes.length ? "\n" : ""));
  const matrix = await buildMatrix(result);
  if (args.matrix) writeFileSync(args.matrix, `${JSON.stringify(matrix, null, 1)}\n`);
  if (args["github-output"] && process.env.GITHUB_OUTPUT) {
    const lines = [`mode=${result.mode}`, `reason=${result.reason.replace(/\n/g, " ")}`, `matrix=${JSON.stringify(matrix)}`, `routes=${result.routes.join(",")}`, `jobs=${matrix.include.length}`];
    writeFileSync(process.env.GITHUB_OUTPUT, `${lines.join("\n")}\n`, { flag: "a" });
  }
  console.log(JSON.stringify({ ...result, changed: result.changed.length > 30 ? [...result.changed.slice(0, 30), `…${result.changed.length - 30}개 더`] : result.changed, routes: result.routes.length > 30 ? [...result.routes.slice(0, 30), `…${result.routes.length - 30}개 더`] : result.routes }, null, 1));
  console.log(`일 나누기: ${matrix.include.map((job) => `${job.browser}:${job.label}`).join(" · ") || "e2e 없음"}`);
}
