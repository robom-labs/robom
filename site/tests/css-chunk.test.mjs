// CSS 만 든 조각(pure CSS chunk) 막기 — #275 CI 404(/assets/free-notice-*.js, run 49157638925)의 까닭을 미리 잡는다.
// 브라우저 묶음에서 CSS 한 장은 "그 CSS 에 닿는 입구(use client 파일 · import() 대상) 모음"이 같은 조각으로 간다.
// 그 모음이 어떤 JS 모듈과도 같지 않으면 CSS 만 든 조각이 생기고, vite 는 그 JS 껍데기를 지우지만 RSC 목록(clientReferenceDeps)엔
// 이름이 남아 모든 쪽이 없는 파일을 부른다. 옛 free-notice.css 는 FreeNotice(내 정보 · 설정)와 TermsNoticeBand(AppShell) 두 곳이
// 불러 이 꼴이었다. 고침: 부품은 CSS 를 부르지 않고 쪽(app/me · app/settings)과 AppShell 이 각자 부른다.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** files: Map<절대 경로, 글> (.ts/.tsx/.css). 돌려줌: CSS 만 든 조각이 될 CSS 경로들. */
export function pureCssChunks(files, root) {
  const has = (p) => files.has(p);
  const res = (from, spec) => {
    const base = spec.startsWith("@/") ? join(root, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : null;
    if (!base) return null;
    for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) if (has(c)) return c;
    return null;
  };
  const deps = new Map();
  const entries = new Set();
  for (const [f, s] of files) {
    if (f.endsWith(".css")) continue;
    if (/^\s*(\/\/[^\n]*\n\s*)*["']use client["']/.test(s)) entries.add(f);
    const out = [];
    for (const m of s.matchAll(/(?:import|export)\s+(type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      if (m[1]) continue;
      const r = res(f, m[2] ?? m[3]);
      if (!r) continue;
      out.push(r);
      if (m[3]) entries.add(r);
    }
    deps.set(f, out);
  }
  const sig = new Map();
  for (const e of entries) {
    const seen = new Set();
    const stack = [e];
    while (stack.length) {
      const x = stack.pop();
      if (seen.has(x)) continue;
      seen.add(x);
      (sig.get(x) ?? sig.set(x, new Set()).get(x)).add(e);
      for (const d of deps.get(x) ?? []) stack.push(d);
    }
  }
  const key = (s) => [...s].sort().join("|");
  const jsKeys = new Set([...sig].filter(([m]) => !m.endsWith(".css")).map(([, s]) => key(s)));
  return [...sig].filter(([m, s]) => m.endsWith(".css") && !jsKeys.has(key(s))).map(([m]) => relative(root, m)).sort();
}

function readSite(root) {
  const files = new Map();
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(n)) files.set(p, n.endsWith(".css") ? "" : readFileSync(p, "utf8"));
    }
  };
  for (const d of ["app", "components", "lib", "data"]) if (existsSync(join(root, d))) walk(join(root, d));
  return files;
}

test("검사 자체: 옛 free-notice 꼴(서로 다른 두 입구 갈래의 부품이 같은 CSS)은 잡고, 한 부품만 부르는 꼴은 넘긴다", () => {
  const r = "/s";
  const bad = new Map([
    ["/s/components/A.tsx", '"use client";\nimport { N } from "./n/N";'],
    ["/s/components/B.tsx", '"use client";\nimport { M } from "./n/M";'],
    ["/s/components/n/N.tsx", 'import "./n.css";'],
    ["/s/components/n/M.tsx", 'import "./n.css";'],
    ["/s/components/n/n.css", ""],
  ]);
  assert.deepEqual(pureCssChunks(bad, r), ["components/n/n.css"]);
  const good = new Map(bad);
  good.set("/s/components/n/M.tsx", 'import "./other";');
  assert.deepEqual(pureCssChunks(good, r), []);
});

test("사이트 전체: CSS 만 든 조각이 생길 CSS 가 없다(있으면 쪽에서 부르거나 한 부품만 부르게 고친다)", () => {
  assert.deepEqual(pureCssChunks(readSite(SITE), SITE), []);
});

// components/notice 는 #275(v2/22-w1-notice)에서 들어온다 — 그 전 가지(#272 등)에서는 이 칸만 건너뛴다(사이트 전체 검사는 그대로).
test("components/notice 부품은 CSS 를 부르지 않는다(쪽 · AppShell 이 부른다)", { skip: !existsSync(join(SITE, "components", "notice")) && "components/notice 없음(#275 전)" }, () => {
  const dir = join(SITE, "components", "notice");
  for (const n of readdirSync(dir).filter((x) => x.endsWith(".tsx"))) {
    assert.doesNotMatch(readFileSync(join(dir, n), "utf8"), /import\s+["'][^"']+\.css["']/, n);
  }
  assert.match(readFileSync(join(SITE, "app", "me", "page.tsx"), "utf8"), /import "@\/components\/notice\/free-notice\.css";/);
  assert.match(readFileSync(join(SITE, "app", "settings", "page.tsx"), "utf8"), /import "@\/components\/notice\/free-notice\.css";/);
  assert.match(readFileSync(join(SITE, "components", "shell", "AppShell.tsx"), "utf8"), /import "@\/components\/notice\/terms-notice\.css";/);
});
