#!/usr/bin/env node
// 글 규칙 검사(MASTER_PLAN_V2 ④-1 "딱 보고 알기", ⑯-2). 빌드된 정적 쪽(dist/static/**/index.html)을 읽어
// 쪽 묶음(app 의 page 틀 하나 = 주소 묶음, 예: /races/[slug]/)마다 두 가지를 센다.
//   1) sentence — 설명 문장: 마침표·물음표·느낌표 또는 "~요"·"~니다"·"~죠" 로 끝나는 문장 중 글자(빈칸 빼고)가 MIN_CHARS 이상인 것.
//                 문장을 쓰는 곳은 오류 한 줄 · 법 문구 한 줄 · 빈 화면 한 줄뿐(④-1). 그 셋은 그 칸에 data-copy="error|legal|empty" 를 달면 세지 않는다.
//                 ㉒ 22-W1(REVISION §65-10 ⑩ "안내 글 · 한도 글 · 고객센터 답은 정해 둔 글이라 예외로 적어 둠"): 피리님이 정한 글은 data-copy="fixed".
//                 쓰는 곳 = components/notice/FreeNotice(§65-4 안내 글 두 줄 · 내 정보 · 설정) · app/help/HelpCenter 의 fixed 답(§65-4 "로봄은 무료인가요?" ·
//                 켜는 날의 "모두에게 같게" 한 줄). 다른 글에 달지 않는다(tests/free-notice.test.mjs 가 쓰는 곳을 센다).
//   2) caption  — 그림·지도(svg · img · picture · canvas · video · iframe · 지도 칸) 바로 아래 풀이 글(범례 · 출처 · "누르면 ○○" · figcaption).
//                 지도 "위"(지도 칸 안)의 짧은 한 줄(© OpenStreetMap 등)은 세지 않는다 — 바로 아래 형제만 본다.
//   3) hint     — 어디 있든 풀이 꼴 글 조각(총괄 시안 검사기 v2/canvas/check/copycheck.py 와 같은 눈): 쓰는 법("누르면·눌러서·올리면·밀면"),
//                 출처·기준 줄("출처·자료:·제공:·○○ 기준·공식 안내"), 범례 풀이("○○ = △△"), 그림 풀이("막대를·색 = "), 긴 상태 글("확인 중·정해지지 않").
//                 2)에서 이미 센 풀이 칸 안의 글은 다시 세지 않는다.
// 세지 않는 곳: 버튼·링크·고르개 글(누르는 것의 이름표), <script>·<style>·<noscript>·<template>·<svg> 안, hidden·aria-hidden,
//              화면에 안 보이는 읽어 주기 글(.sr-only 등), 법 문서·글 읽기 쪽(PROSE_ROUTES — 문장이 본문인 쪽).
// 기준선: scripts/check-copy-baseline.json. 쪽 묶음마다 지금 개수가 상한(늘면 실패), 줄면 바닥선을 낮추라고 알린다.
// 기준선에 없는 새 쪽 묶음은 0 이어야 한다(설명 문장을 새로 쓰지 않음 · v2 규칙 1).
//
//   node scripts/check-copy.mjs              검사(늘면 끝 코드 1). 빌드(dist/static) 뒤에 돈다.
//   node scripts/check-copy.mjs --update     바닥선을 지금 값으로 낮춘다(묶음마다 작은 쪽만 — 늘리는 데 못 씀)
//   node scripts/check-copy.mjs --json       결과를 JSON 으로
//   node scripts/check-copy.mjs --show /today/   그 주소에서 잡은 글을 보여 줌(고칠 때)
//   --dist <폴더>                            dist/static 대신 다른 곳
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = join(SITE, "scripts", "check-copy-baseline.json");
export const RULES = ["sentence", "caption", "hint"];
/** 설명 문장으로 세는 가장 짧은 길이(빈칸 뺀 글자 수). "막대를 누르면 자세히 봐요"(11자)·"지도는 공식 코스 기준이에요"(12자) 같은 쓰는 법·풀이를 잡고,
 *  "다시 해 보기"·"아직 기록이 없어요"(8자) 같은 이름표·빈 화면 한 줄은 넘긴다. */
export const MIN_CHARS = 10;
/** 그림 아래 풀이 글로 세는 가장 짧은 길이. 문장이 아니어도 범례·출처는 짧다("출처: 기상청" 6자). */
export const CAPTION_MIN = 4;

// 문장이 본문인 쪽(법 문서·글 읽기). 글 규칙은 앱 화면에 쓰는 규칙이라 뺀다. 바꾸려면 이유를 적고 PR 에서 보이게.
export const PROSE_ROUTES = [
  /^\/(terms|privacy|refund|licenses|open-source)\//, // 법 문서·사용권
  /^\/guide\/[^/]+\//, // 러닝 안내 글(검색으로 들어오는 읽을거리)
  /^\/dict\//, // 러닝 사전 모음·낱말 쪽: 낱말 풀이가 본문(자료 data/dict/ 도 PROSE_DATA 로 뺌)
];

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW_TEXT = new Set(["script", "style", "textarea", "title", "noscript", "template", "xmp"]);
// 누르는 것의 이름표(버튼·고르개·접는 칸 머리)와 그림 안 글은 세지 않는다. 링크는 문장 안의 낱말일 수 있어 글에 넣는다(INLINE).
const SKIP = new Set(["head", "script", "style", "noscript", "template", "svg", "math", "select", "option", "textarea", "button", "summary", "label", "input"]);
const INLINE = new Set(["a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "kbd", "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var", "wbr", "ruby", "rt", "rp", "del", "ins"]);
const FIGURE = new Set(["svg", "img", "picture", "canvas", "video", "iframe"]);
/** 지도 칸: 이름이 map 으로 끝나는 class(web-map · korea-map · pl-map …) 또는 data-map. */
const MAP_CLASS = /(^|\s)[\w-]*map(\s|$)/i;
/** 이보다 작은 그림은 아이콘(글 옆 작은 그림)이라 그림으로 보지 않는다. */
const ICON_MAX = 40;
const HIDDEN_CLASS = /(^|\s)(sr-only|visually-hidden|vh|skip-link|a11y-hidden)(\s|$)/;
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", hellip: "…", copy: "©", rarr: "→", larr: "←", times: "×" };

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === "#") { const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : Number(code.slice(1)); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

function parseAttrs(source) {
  const attrs = {};
  for (const m of source.matchAll(/([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  return attrs;
}

/** 작은 HTML 읽개(React 가 만든 정적 쪽은 짝이 맞는다). 나무: { tag, attrs, children[] } / 글: string */
export function parseHtml(html) {
  const root = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const lower = html.toLowerCase();
  const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let at = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m.index > at) stack[stack.length - 1].children.push(decode(html.slice(at, m.index)));
    at = re.lastIndex;
    if (m[1]) { // 닫는 꼬리표: 가장 가까운 같은 이름까지 닫는다
      const tag = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i -= 1) if (stack[i].tag === tag) { stack.length = i; break; }
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const node = { tag, attrs: parseAttrs(m[3] ?? ""), children: [] };
      stack[stack.length - 1].children.push(node);
      const selfClose = /\/\s*$/.test(m[3] ?? "");
      if (RAW_TEXT.has(tag)) {
        const end = lower.indexOf(`</${tag}`, at);
        const stop = end < 0 ? html.length : end;
        node.children.push(html.slice(at, stop));
        re.lastIndex = stop;
        at = stop;
      } else if (!VOID.has(tag) && !selfClose) stack.push(node);
    }
  }
  if (at < html.length) stack[stack.length - 1].children.push(decode(html.slice(at)));
  return root;
}

const isEl = (node) => typeof node === "object";
const hidden = (el) => "hidden" in el.attrs || el.attrs["aria-hidden"] === "true" || HIDDEN_CLASS.test(el.attrs.class ?? "") || /display\s*:\s*none/.test(el.attrs.style ?? "");
const exempt = (el) => "data-copy" in el.attrs;
const isIcon = (el) => { const w = parseFloat(el.attrs.width); const h = parseFloat(el.attrs.height); return (Number.isFinite(w) && w <= ICON_MAX) || (Number.isFinite(h) && h <= ICON_MAX); };
const isFigure = (el) => ((FIGURE.has(el.tag) || el.attrs.role === "img") && !isIcon(el)) || "data-map" in el.attrs || MAP_CLASS.test(el.attrs.class ?? "");
const squash = (text) => text.replace(/\s+/g, " ").trim();
const letters = (text) => text.replace(/[\s·•|/\\\-–—:;,()[\]{}<>"'“”‘’]/g, "").length;

/** 블록 하나의 글(안쪽 블록·누르는 것·숨긴 것은 빼고). <br> 은 줄 바꿈. */
function ownText(el) {
  let out = "";
  for (const child of el.children) {
    if (!isEl(child)) out += child;
    else if (child.tag === "br") out += "\n";
    // 꼬리표 사이는 한 칸 띄워 잇는다(칩·이름표가 붙어 한 문장처럼 보이지 않게. 글자 수는 빈칸을 빼고 센다).
    else if (INLINE.has(child.tag) && !SKIP.has(child.tag) && !hidden(child) && !exempt(child)) out += ` ${ownText(child)} `;
    else if (INLINE.has(child.tag) || SKIP.has(child.tag)) out += " ";
    else out += "\n"; // 안쪽 블록은 따로 센다(여기서는 문장 경계)
  }
  return out;
}

/** 이 요소 아래(누르는 것·숨긴 것 빼고)에 보이는 글이 있는가. */
function visibleText(el) {
  if (!isEl(el)) return squash(el);
  if (SKIP.has(el.tag) || hidden(el) || exempt(el)) return "";
  return squash(el.children.map(visibleText).join(" "));
}

// 문장 끝: 마침표·물음표·느낌표, 또는 "~요·~니다·~니까·~죠"(필요·중요·주요 같은 낱말 끝 "요"는 문장 끝이 아님).
const SENTENCE = /[^.!?。\n]*?(?:[.!?。]+(?=\s|$|["”’)])|(?:(?<![필중주])요|니다|니까|죠)(?=[\s"”’)]|$))/g;

/** 글 한 덩어리 → 설명 문장 목록. */
export function sentencesOf(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const clean = squash(line);
    if (!clean) continue;
    for (const m of clean.matchAll(SENTENCE)) {
      const s = m[0].trim();
      if (letters(s) >= MIN_CHARS && /[가-힣a-zA-Z]/.test(s)) out.push(s);
    }
  }
  return out;
}

/** 그림 아래 풀이로 볼 글인가: figcaption 이거나, 문장이거나, 범례·출처·쓰는 법 꼴. 짧은 이름표(카드 제목)는 아님. */
const CAPTION_WORDS = /누르면|눌러|끌면|올리면|출처|자료[:：]|기준|범례|=|©|ⓒ|CC BY|공공누리|가공|단순화|표시|뜻|색은|점은|선은|막대|그림은|지도는/;
function captionLike(text) {
  return letters(text) >= CAPTION_MIN && (CAPTION_WORDS.test(text) || sentencesOf(text).length > 0);
}

/** 어디 있든 풀이 꼴(copycheck.py 의 BAD 와 같은 목록). [정규식, 이름] */
export const HINTS = [
  [/누르면|눌러 보|눌러서|올리면|밀면/, "쓰는 법 안내"],
  [/출처|자료:|제공:|기준\)|기준$| 기준 ·|공식 안내/, "출처·기준 줄"],
  [/[가-힣A-Za-z0-9 ]{2,12} = [가-힣A-Za-z0-9]/, "범례 풀이"],
  [/위 막대|아래 막대|막대를|숫자 = |색 = |굵기 = /, "그림 풀이"],
  [/확인 중|발표 전이에요|정해지지 않/, "긴 상태 글"],
];
export function hintOf(text) {
  const t = squash(text);
  if (t.length < 4) return null;
  const why = HINTS.filter(([re]) => re.test(t)).map(([, name]) => name);
  return why.length ? why.join(" · ") : null;
}

/** HTML 한 쪽의 위반 수(+ 잡은 글). */
export function countHtml(html) {
  const root = parseHtml(html);
  const body = findTag(root, "body") ?? root;
  const found = { sentence: [], caption: [], hint: [] };
  const seenCaption = new Set();
  const captioned = new Set();

  const walk = (el, inCaption = false) => {
    if (SKIP.has(el.tag) || hidden(el) || exempt(el)) return;
    // 1) 설명 문장: 이 블록이 바로 가진 글
    if (!INLINE.has(el.tag)) for (const s of sentencesOf(ownText(el))) found.sentence.push(s);
    if (el.tag === "figcaption") addCaption(el); // 그림 풀이 칸은 어디 있든 풀이 글
    // 2) 그림 바로 아래: 그림(또는 그림이 마지막인 감싸개) 다음 형제. 지도 칸 안(지도 "위")의 짧은 한 줄은 보지 않는다(④-1 4).
    const kids = isFigure(el) ? [] : el.children.filter((child) => isEl(child) || squash(child));
    kids.forEach((child, index) => {
      if (!isEl(child) || !endsWithFigure(child)) return;
      const next = kids[index + 1];
      if (next) addCaption(next);
    });
    // 3) 어디 있든 풀이 꼴 글 조각(꼬리표 사이마다 한 조각 — copycheck.py 와 같이). 2)에서 센 칸 안은 빼고.
    const under = inCaption || captioned.has(el);
    for (const child of el.children) {
      if (isEl(child)) walk(child, under);
      else if (!under) { const why = hintOf(child); if (why) found.hint.push(`${squash(child).slice(0, 100)} ← ${why}`); }
    }
  };

  const addCaption = (node) => {
    if (seenCaption.has(node)) return;
    seenCaption.add(node);
    if (isEl(node) && (hidden(node) || exempt(node) || isFigure(node))) return;
    const text = visibleText(node);
    if (!text) return;
    if (isEl(node) && node.tag === "figcaption" ? letters(text) >= CAPTION_MIN : captionLike(text)) { found.caption.push(text.slice(0, 120)); captioned.add(node); }
  };

  walk(body);
  return { sentence: found.sentence.length, caption: found.caption.length, hint: found.hint.length, found };
}

function findTag(node, tag) {
  if (!isEl(node)) return null;
  if (node.tag === tag) return node;
  for (const child of node.children) { const hit = findTag(child, tag); if (hit) return hit; }
  return null;
}

/** 그림 자체이거나, 보이는 마지막 자식을 따라 내려가면 그림인 감싸개(글 없이 그림만 든 칸). */
function endsWithFigure(el) {
  if (hidden(el) || el.tag === "button" || el.tag === "a") return false;
  if (isFigure(el)) return true;
  const kids = el.children.filter((child) => isEl(child) ? !hidden(child) : squash(child));
  if (!kids.length || !isEl(kids[kids.length - 1])) return false;
  if (kids.some((child) => !isEl(child) || (!isFigure(child) && visibleText(child)))) return false; // 글이 섞인 카드는 그림 칸이 아님
  return endsWithFigure(kids[kids.length - 1]);
}

// ── 쪽 묶음 ──
function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const info = statSync(full);
    if (info.isDirectory()) walkFiles(full, out);
    else if (name.endsWith(".html")) out.push(full);
  }
  return out;
}

/** dist/static 의 파일 → 주소(/races/seoul/ · /404). */
export function routeOf(file, dist) {
  const rel = relative(dist, file).split(sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel.replace(/\.html$/, "")}`;
}

/** app 아래 모든 page.tsx → 주소 틀 목록([동적] 은 아무 한 칸). 정적 칸이 많은 틀이 먼저. */
export function pageTemplates(site = SITE) {
  const pages = [];
  const visit = (dir) => {
    for (const entry of readdirSync(join(site, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) visit(rel);
      else if (entry.name === "page.tsx") pages.push(rel);
    }
  };
  if (existsSync(join(site, "app"))) visit("app");
  return pages.map((page) => {
    const parts = dirname(page).split("/").slice(1).filter((part) => !/^\(.*\)$/.test(part));
    const name = `/${parts.join("/")}${parts.length ? "/" : ""}`;
    const body = parts.map((part) => (/^\[\[?\.\.\./.test(part) ? ".*" : /^\[.*\]$/.test(part) ? "[^/]+" : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("/");
    return { name, re: new RegExp(`^/${body}${body ? "/" : ""}$`), dynamic: parts.filter((part) => part.startsWith("[")).length };
  }).sort((a, b) => a.dynamic - b.dynamic || b.name.length - a.name.length);
}

export function groupOf(route, templates) {
  if (route === "/404" || route === "/404/") return "/404";
  return templates.find((template) => template.re.test(route))?.name ?? route;
}

export function scan({ dist = join(SITE, "dist", "static"), site = SITE } = {}) {
  if (!existsSync(dist)) throw new Error(`${relative(SITE, dist) || dist} 가 없어요. 먼저 빌드(npm run build && node scripts/prerender-static.mjs)`);
  const templates = pageTemplates(site);
  const groups = {};
  const pages = {};
  for (const file of walkFiles(dist)) {
    const route = routeOf(file, dist);
    if (PROSE_ROUTES.some((re) => re.test(route))) continue;
    const html = readFileSync(file, "utf8");
    if (!/<body[\s>]/i.test(html)) continue; // 검색 엔진 확인 파일 등
    const result = countHtml(html);
    const group = groupOf(route, templates);
    groups[group] ??= { pages: 0, ...Object.fromEntries(RULES.map((rule) => [rule, 0])) };
    groups[group].pages += 1;
    for (const rule of RULES) groups[group][rule] += result[rule];
    pages[route] = result;
  }
  return { groups, pages };
}

export function totals(groups) {
  const sum = { groups: 0, pages: 0, ...Object.fromEntries(RULES.map((rule) => [rule, 0])) };
  for (const counts of Object.values(groups)) { sum.groups += 1; sum.pages += counts.pages ?? 0; for (const rule of RULES) sum[rule] += counts[rule] ?? 0; }
  return sum;
}

/** 기준선과 견줌 → { worse: 늘어난 것, better: 줄어든 것(바닥선을 낮출 것) } */
/** 자료로 쪽 수가 늘고 주는 묶음(대회·코스 상세 등 주소에 [ ] 가 있는 것): 합계 대신 "쪽당 개수(소수 한 자리)"로 잰다.
 *  대회가 하나 늘었다고 합계가 늘어 빨강이 되지 않게(12/11 #139 CI). 틀에 문장 하나를 더하면 쪽당 1.0 이 늘어 그대로 잡는다. */
export const isDataGroup = (group) => group.includes("[");
const perPage = (count, pages) => Math.round(((count ?? 0) * 10) / Math.max(1, pages ?? 1));

export function compare(groups, baseline) {
  const worse = [];
  const better = [];
  for (const [group, counts] of Object.entries(groups)) {
    const base = baseline.groups?.[group];
    const rated = Boolean(base && isDataGroup(group) && base.pages);
    for (const rule of RULES) {
      const limit = base ? base[rule] ?? 0 : 0;
      const count = counts[rule] ?? 0;
      const now = rated ? perPage(count, counts.pages) : count;
      const cap = rated ? perPage(limit, base.pages) : limit;
      const extra = rated ? { perPage: now / 10, limitPerPage: cap / 10 } : {};
      if (now > cap) worse.push({ group, rule, count, limit, isNew: !base, ...extra });
      else if (base && now < cap) better.push({ group, rule, count, limit, ...extra });
    }
  }
  return { worse, better };
}

/** 바닥선 낮추기: 묶음마다 더 작은 값만(늘리지 못함). 처음 만들 때는 지금 값 전부. */
export function lowered(groups, old) {
  const out = {};
  if (!old) {
    for (const [group, counts] of Object.entries(groups)) if (RULES.some((rule) => counts[rule] > 0)) out[group] = { ...Object.fromEntries(RULES.map((rule) => [rule, counts[rule] ?? 0])), ...(isDataGroup(group) ? { pages: counts.pages } : {}) };
    return out;
  }
  for (const [group, base] of Object.entries(old.groups ?? {})) {
    const now = groups[group];
    if (!now) continue; // 없어진 묶음(주소가 바뀜): 뺀다 — 같은 이름으로 돌아오면 새 묶음처럼 0
    const rated = isDataGroup(group) && base.pages;
    const next = rated
      ? Object.fromEntries(RULES.map((rule) => [rule, perPage(now[rule], now.pages) < perPage(base[rule], base.pages) ? now[rule] ?? 0 : base[rule] ?? 0]))
      : Object.fromEntries(RULES.map((rule) => [rule, Math.min(base[rule] ?? 0, now[rule] ?? 0)]));
    if (isDataGroup(group)) next.pages = rated && RULES.every((rule) => next[rule] === (base[rule] ?? 0)) ? base.pages : now.pages;
    if (RULES.every((rule) => !next[rule])) continue; // 0 이 되면 목록에서 뺀다(새 묶음과 같이 0 강제)
    out[group] = next;
  }
  return out;
}

// ── 자료 파일(site/data) 글도 직접 훑는다(12/11 총괄): 쪽 묶음은 자료 묶음을 쪽당으로 보므로, 자료 파일 한 곳에 문장을 더한 것은
//    쪽 검사로 못 잡는다. 그래서 파일마다 "글 칸 안의 설명 문장·풀이 꼴 글" 합계를 바닥선으로 둔다(늘면 실패 · 줄기만).
//    묶음 이름은 "data:<파일>" — 정적 쪽처럼 합계 그대로 비교한다. 글이 본문인 파일(법 문서·사전 풀이)은 PROSE_ROUTES 처럼 뺀다.
export const PROSE_DATA = [
  /^legal\.ts$/, // 법 문서 본문(/terms/ 등은 PROSE_ROUTES 로 이미 뺌)
  /^dict\//, // 러닝 사전 낱말 풀이(낱말 쪽의 본문)
];
const DATA_DIR = join(SITE, "data");

/** 자료 파일 한 개의 글 칸들(.json 은 모든 문자열 값, .ts 는 따옴표·백틱 문자열 — 줄 주석은 뺌). */
export function dataStrings(source, isJson) {
  if (isJson) {
    const out = [];
    const walk = (value) => { if (typeof value === "string") out.push(value); else if (value && typeof value === "object") for (const item of Object.values(value)) walk(item); };
    walk(JSON.parse(source));
    return out;
  }
  const out = [];
  const code = source.replace(/^\s*\/\/.*$/gm, "");
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  let match;
  while ((match = re.exec(code))) out.push(match[1] ?? match[2] ?? match[3]);
  return out;
}

/** 자료 파일 글 세기: { "data:races.json": { pages: 0, sentence, caption: 0, hint } } (0 인 파일은 뺌). */
export function scanData({ dir = DATA_DIR } = {}) {
  const groups = {};
  const files = [];
  const walk = (folder) => { for (const name of readdirSync(folder, { withFileTypes: true })) { const path = join(folder, name.name); if (name.isDirectory()) walk(path); else if (/\.(json|ts)$/.test(name.name)) files.push(path); } };
  if (existsSync(dir)) walk(dir);
  for (const file of files.sort()) {
    const rel = relative(dir, file).split(sep).join("/");
    if (PROSE_DATA.some((re) => re.test(rel))) continue;
    let sentence = 0;
    let hint = 0;
    for (const text of dataStrings(readFileSync(file, "utf8"), file.endsWith(".json"))) { sentence += sentencesOf(text).length; if (hintOf(text)) hint += 1; }
    if (sentence || hint) groups[`data:${rel}`] = { pages: 0, sentence, caption: 0, hint };
  }
  return groups;
}

const LABEL = { sentence: "설명 문장", caption: "그림·지도 아래 풀이 글", hint: "풀이 꼴 글(쓰는 법·출처·기준·범례)" };

function main(argv) {
  const distArg = argv.indexOf("--dist");
  const dist = distArg >= 0 ? join(process.cwd(), argv[distArg + 1]) : join(SITE, "dist", "static");
  const { groups: pageGroups, pages } = scan({ dist });
  const groups = { ...pageGroups, ...scanData() };
  const sum = totals(groups);

  const showArg = argv.indexOf("--show");
  if (showArg >= 0) {
    const route = argv[showArg + 1];
    if (route?.startsWith("data:")) {
      const rel = route.slice(5);
      const file = join(DATA_DIR, rel);
      if (!existsSync(file)) { console.log(`${route} 자료 파일이 없어요(data: 뒤는 site/data 기준 경로)`); return 1; }
      for (const text of dataStrings(readFileSync(file, "utf8"), file.endsWith(".json"))) {
        const why = [sentencesOf(text).length ? "설명 문장" : "", hintOf(text) ?? ""].filter(Boolean).join(" · ");
        if (why) console.log(`  · [${why}] ${text.replace(/\s+/g, " ").slice(0, 160)}`);
      }
      return 0;
    }
    const hit = pages[route];
    if (!hit) { console.log(`${route} 쪽이 없어요(주소는 /today/ 꼴, 법 문서·안내 글은 세지 않음)`); return 1; }
    for (const rule of RULES) { console.log(`${LABEL[rule]} ${hit.found[rule].length}개`); for (const text of hit.found[rule]) console.log(`  · ${text}`); }
    return 0;
  }

  const old = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : null;
  if (argv.includes("--update")) {
    const next = lowered(groups, old);
    const data = {
      note: "check-copy 바닥선(쪽 묶음마다 상한, ④-1 글 규칙). --update 는 낮추기만 한다. 새 묶음은 목록에 넣지 않는다(0 강제).",
      minChars: MIN_CHARS,
      totals: totals(Object.fromEntries(Object.entries(next).map(([group, counts]) => [group, { pages: groups[group]?.pages ?? 0, ...counts }]))),
      groups: Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))),
    };
    writeFileSync(BASELINE, `${JSON.stringify(data, null, 2)}\n`);
    console.log(`바닥선을 썼어요: ${relative(SITE, BASELINE)} — 묶음 ${Object.keys(data.groups).length}개 · 설명 문장 ${data.totals.sentence} · 풀이 글 ${data.totals.caption} · 풀이 꼴 ${data.totals.hint}`);
    return 0;
  }
  const baseline = old ?? { groups: {} };
  const { worse, better } = compare(groups, baseline);
  if (argv.includes("--json")) {
    console.log(JSON.stringify({ totals: sum, baseline: baseline.totals ?? null, worse, better }, null, 2));
    return worse.length ? 1 : 0;
  }
  const b = baseline.totals;
  console.log(`check-copy: 쪽 ${sum.pages}개 · 묶음 ${sum.groups}개 · 설명 문장 ${sum.sentence}${b ? `(바닥선 ${b.sentence})` : ""} · 그림·지도 아래 풀이 글 ${sum.caption}${b ? `(바닥선 ${b.caption})` : ""} · 풀이 꼴 글 ${sum.hint}${b ? `(바닥선 ${b.hint ?? 0})` : ""}`);
  if (better.length) {
    console.log(`\n줄었어요(${better.length}곳) — 바닥선을 낮춰 주세요: node scripts/check-copy.mjs --update`);
    for (const p of better) console.log(`  ${p.group} · ${LABEL[p.rule]} ${p.perPage !== undefined ? `쪽당 ${p.limitPerPage} → ${p.perPage}` : `${p.limit} → ${p.count}`}`);
  }
  if (!worse.length) { console.log("통과 — 늘어난 설명 글이 없어요."); return 0; }
  console.log(`\n설명 글이 늘었어요(${worse.length}곳). 이름표 → 숫자·아이콘 → 눌렀을 때만 ⓘ 로 바꿔 주세요(④-1). 잡은 글 보기: node scripts/check-copy.mjs --show <주소>`);
  for (const p of worse) console.log(`  ${p.group} · ${LABEL[p.rule]} ${p.perPage !== undefined ? `쪽당 ${p.perPage}개 (바닥선 쪽당 ${p.limitPerPage})` : `${p.count}개 (${p.isNew ? "새 묶음은 0" : `바닥선 ${p.limit}`})`}`);
  return 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
