#!/usr/bin/env node
// 디자인 규칙 검사(OVERHAUL_PLAN ④, 0-A). CSS 파일마다 규칙을 어긴 값을 세어 기준선과 견준다.
//   1) pxFont   — 글자 크기를 px 로 적음(font-size: 13px / font: 700 13px …). 규칙: rem 토큰(--fs-*)만.
//   2) rawColor — 토큰 밖 날 색(#hex · rgb() · hsl()). 규칙: var(--c-*) · var(--t-*) 등 토큰만. tokens.css 는 색을 정하는 곳이라 뺌.
//   3) smallTap — 누르는 것(button·a·summary·input·select·…btn·…chip·…tab 등)의 높이·폭을 44px 보다 작게 적음.
//                 보기만 하는 칩처럼 누르지 않는 것은 그 규칙 안에 /* not-tap */ 주석을 단다.
//   (참고) breakpoint — 화면 폭 기준 3가지(599·600·1023·1024) 밖의 @media 폭. 지금은 세기만 하고 막지 않는다.
// 기준선: scripts/check-tokens-baseline.json. 파일마다 지금 개수가 상한이고, 줄기만 허용한다.
// 기준선에 없는 새 CSS 파일은 1)~3)이 모두 0 이어야 한다.
//
//   node scripts/check-tokens.mjs            검사(어기면 끝 코드 1)
//   node scripts/check-tokens.mjs --update   기준선을 지금 값으로 다시 씀(줄어든 뒤에만 쓰기 — 늘리는 데 쓰지 않는다)
//   node scripts/check-tokens.mjs --json     결과를 JSON 으로
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = join(SITE, "scripts", "check-tokens-baseline.json");
const ROOTS = ["app", "components", "styles"];
const SKIP_DIRS = new Set(["node_modules", "dist", ".next", "build", "out"]);
/** 색을 정하는 곳 — 날 색이 있어야 하는 파일. */
const COLOR_SOURCES = new Set(["styles/tokens.css"]);
const TAP_MIN = 44;
const BREAKPOINTS_OK = new Set([599, 600, 1023, 1024]);

export const RULES = ["pxFont", "rawColor", "smallTap"];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) walk(full, out);
    else if (name.endsWith(".css")) out.push(full);
  }
  return out;
}

export function listCssFiles(site = SITE) {
  return ROOTS.flatMap((root) => (existsSync(join(site, root)) ? walk(join(site, root)) : []))
    .map((file) => relative(site, file).split(sep).join("/"))
    .sort();
}

/** 주석·문자열 안 url(data:…) 은 세지 않는다. */
function clean(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, (m) => m.replace(/[^\n]/g, " "));
}

const TAP_SELECTOR = /(^|[\s>+~,(])(button|a|summary|select|input|textarea|label)(?=$|[\s.:#[>+~,)])|\[role="?(button|tab|link|switch|checkbox|radio)"?\]|[.#][\w-]*(btn|button|chip|tab|link|close|toggle|pill|seg|more|nav-?it|menu-?it|tap)\b/i;
const SIZE_DECL = /(?:^|[;{\s])(min-height|height|min-width|width)\s*:\s*(\d+(?:\.\d+)?)px\b/g;

/** CSS 한 파일의 위반 개수. file 은 site 기준 경로(규칙 예외 판단용). */
export function countCss(css, file = "") {
  const text = clean(css);
  const counts = { pxFont: 0, rawColor: 0, smallTap: 0, breakpoint: 0 };
  // 1) px 글자
  for (const m of text.matchAll(/(?:^|[;{\s])font-size\s*:\s*([^;}]+)/g)) if (/\d(?:\.\d+)?px\b/.test(m[1])) counts.pxFont += 1;
  for (const m of text.matchAll(/(?:^|[;{\s])font\s*:\s*([^;}]+)/g)) if (/\d(?:\.\d+)?px\b/.test(m[1])) counts.pxFont += 1;
  // 2) 날 색
  if (!COLOR_SOURCES.has(file)) {
    for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/g)) {
      // #id 선택자는 색이 아님: 줄의 { 앞(선택자 자리)에 있으면 뺀다
      const before = text.slice(Math.max(0, m.index - 200), m.index);
      const lastOpen = before.lastIndexOf("{");
      const lastClose = Math.max(before.lastIndexOf("}"), before.lastIndexOf(";"));
      const inDeclaration = lastOpen > lastClose || /:\s*[^;{}]*$/.test(before.slice(lastClose + 1));
      if (m[0].startsWith("#") && !inDeclaration) continue;
      counts.rawColor += 1;
    }
  }
  // 3) 작은 누르는 곳: 규칙(선택자 { 선언 }) 단위로
  for (const rule of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1].trim();
    if (selector.startsWith("@") || /^(from|to|\d+%)/.test(selector)) continue;
    if (!TAP_SELECTOR.test(selector)) continue;
    // 보기만 하는 칩 등: 규칙 안에 /* not-tap */ 주석을 달면 뺀다(clean 은 글자 자리를 지키므로 원문 같은 자리를 본다)
    if (css.slice(rule.index, rule.index + rule[0].length).includes("not-tap")) continue;
    if (/::?(before|after|placeholder|backdrop|-webkit-)/.test(selector) && !/,/.test(selector)) continue;
    for (const decl of rule[2].matchAll(SIZE_DECL)) {
      const px = Number(decl[2]);
      // 0·1·2px 같은 선·막대는 누르는 칸이 아니다
      if (px >= 8 && px < TAP_MIN) { counts.smallTap += 1; break; }
    }
  }
  // (참고) 화면 폭 기준
  for (const m of text.matchAll(/@media[^{]*\{/g)) {
    for (const w of m[0].matchAll(/(?:min|max)-width\s*:\s*(\d+)px/g)) if (!BREAKPOINTS_OK.has(Number(w[1]))) counts.breakpoint += 1;
  }
  return counts;
}

export function scan(site = SITE) {
  const files = {};
  for (const file of listCssFiles(site)) files[file] = countCss(readFileSync(join(site, file), "utf8"), file);
  return files;
}

export function totals(files) {
  const sum = { files: 0, pxFont: 0, rawColor: 0, smallTap: 0, breakpoint: 0 };
  for (const counts of Object.values(files)) {
    sum.files += 1;
    for (const key of Object.keys(counts)) sum[key] += counts[key];
  }
  return sum;
}

/** 기준선과 견줌 → 어긴 줄 목록. */
export function compare(files, baseline) {
  const problems = [];
  for (const [file, counts] of Object.entries(files)) {
    const base = baseline.files?.[file];
    for (const rule of RULES) {
      const limit = base ? base[rule] ?? 0 : 0;
      if (counts[rule] > limit) problems.push({ file, rule, count: counts[rule], limit, isNew: !base });
    }
  }
  return problems;
}

const LABEL = { pxFont: "px 글자 크기", rawColor: "토큰 밖 날 색", smallTap: "44px 미만 누르는 곳" };

function main(argv) {
  const files = scan();
  const sum = totals(files);
  if (argv.includes("--update")) {
    const old = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : null;
    const data = { note: "check-tokens 기준선(파일마다 상한). 줄어든 뒤에만 --update 로 다시 쓴다. 새 파일은 목록에 넣지 않는다(0 강제).", totals: sum, files: {} };
    for (const [file, counts] of Object.entries(files)) {
      const keep = old ? Boolean(old.files?.[file]) : true; // 처음 만들 때만 모든 파일을 넣는다
      if (keep && RULES.some((rule) => counts[rule] > 0)) data.files[file] = Object.fromEntries(RULES.map((rule) => [rule, counts[rule]]));
    }
    writeFileSync(BASELINE, `${JSON.stringify(data, null, 2)}\n`);
    console.log(`기준선을 썼어요: ${relative(SITE, BASELINE)} — 파일 ${Object.keys(data.files).length}개 · px 글자 ${sum.pxFont} · 날 색 ${sum.rawColor} · 작은 누르는 곳 ${sum.smallTap}`);
    return 0;
  }
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : { files: {} };
  const problems = compare(files, baseline);
  if (argv.includes("--json")) {
    console.log(JSON.stringify({ totals: sum, baseline: baseline.totals ?? null, problems }, null, 2));
    return problems.length ? 1 : 0;
  }
  const b = baseline.totals;
  console.log(`check-tokens: CSS ${sum.files}개 · px 글자 ${sum.pxFont}${b ? `(기준 ${b.pxFont})` : ""} · 날 색 ${sum.rawColor}${b ? `(기준 ${b.rawColor})` : ""} · 작은 누르는 곳 ${sum.smallTap}${b ? `(기준 ${b.smallTap})` : ""} · 규칙 밖 화면 폭 ${sum.breakpoint}(참고)`);
  if (!problems.length) { console.log("통과 — 새로 늘어난 규칙 위반이 없어요."); return 0; }
  console.log(`\n규칙 위반이 늘었어요(${problems.length}곳). 토큰(styles/tokens.css 의 --fs-* · --c-* · --t-* · --tap)으로 바꿔 주세요:`);
  for (const p of problems) console.log(`  ${p.file} · ${LABEL[p.rule]} ${p.count}개 (${p.isNew ? "새 파일은 0" : `상한 ${p.limit}`})`);
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
