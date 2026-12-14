// ㉒(REVISION §65-10 ①): open 단계에 "보이는 곳"에서 프리미엄 낱말 · 값을 찾는 눈. 정적 HTML 글만 읽는다(브라우저 없이).
// 보이는 곳 = 몸의 글자 · alt · aria-label · title · placeholder · 탭 제목(<title>) · 검색 · 공유 설명(meta description · og · twitter).
// 세지 않는 곳: <script>(ld+json 포함 — 화면에 안 보임) · <style> · <template> · 주석. hidden 칸 · <noscript> 는 보일 수 있으므로 센다.
// e2e-page-open.mjs(빌드 결과)와 tests/launch-phase.test.mjs(글 조각)가 같이 쓴다.

/** 찾는 말(§65-A ①). 값은 앞뒤에 숫자 · 쉼표가 붙지 않은 것만(대회 참가비 599,000원 같은 것을 잘못 잡지 않게). */
export const OPEN_FORBIDDEN = [
  { word: "프리미엄", re: /프리미엄/g },
  { word: "사전 체험", re: /사전\s*체험/g },
  { word: "곧 오픈", re: /곧\s*(정식\s*)?오픈/g },
  { word: "오픈하면 알림", re: /오픈하면\s*알림/g },
  ...["11,900", "59,900", "99,000", "129,000"].map((word) => ({ word, re: new RegExp(`(?<![\\d,])${word.replace(",", ",?")}(?![\\d])`, "g") })),
];

const decode = (text) => text
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));

const ATTRS = ["alt", "aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "title", "placeholder"];
const META_NAMES = /^(description|og:title|og:description|og:image:alt|twitter:title|twitter:description|twitter:image:alt)$/;

/** 쪽 HTML → 보이는 글 조각 목록 [{ where, text }]. */
export function visibleParts(html) {
  const parts = [];
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (title) parts.push({ where: "tab title", text: decode(title) });
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = tag[0].match(/\b(?:name|property)="([^"]+)"/i)?.[1];
    const content = tag[0].match(/\bcontent="([^"]*)"/i)?.[1];
    if (name && content && META_NAMES.test(name)) parts.push({ where: `meta ${name}`, text: decode(content) });
  }
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  for (const tag of body.matchAll(/<[a-z][^>]*>/gi)) {
    for (const attr of ATTRS) {
      const value = tag[0].match(new RegExp(`\\s${attr}="([^"]*)"`, "i"))?.[1];
      if (value) parts.push({ where: attr, text: decode(value) });
    }
  }
  const text = decode(body.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  if (text) parts.push({ where: "text", text });
  return parts;
}

/** 글 조각에서 찾는 말 → [{ word, where, near }]. near = 앞뒤 20자(어디인지 보이게). */
export function findForbidden(parts) {
  const hits = [];
  for (const { where, text } of parts) {
    for (const { word, re } of OPEN_FORBIDDEN) {
      for (const match of text.matchAll(re)) hits.push({ word, where, near: text.slice(Math.max(0, match.index - 20), match.index + match[0].length + 20) });
    }
  }
  return hits;
}

/** 이 쪽에서 /premium/ · /refund/ 로 가는 링크 수(들어오는 링크 0 · §65-10 ②). */
export function premiumLinks(html) {
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html).replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  return [...body.matchAll(/\shref="(\/premium\/|\/refund\/)[^"]*"/g)].map((match) => match[1]);
}

/** 22-W0 때부터 보던 표시(글자 그대로 · 쪽 HTML 전체에서 찾음). 아래 hiddenMarkers 가 이것도 그대로 본다. */
const RAW_MARKERS = ['class="sh-pm"', 'class="ui-pchip"', 'aria-label="프리미엄 전용 값"', 'class="ui-locked-value"'];
/** 가린 부품의 class 이름: 머리줄 프리미엄 버튼 · 프리미엄 칩 · 흐린 값 · 잠긴 분석 칸(흐림 · 사전 체험 줄). */
export const HIDDEN_CLASSES = ["sh-pm", "ui-pchip", "ui-locked", "ui-locked-value", "ins-locked", "ins-blur", "ins-tasting", "ins-unlock"];
/** 읽어 주는 글(aria-label · alt · title …)의 잠금 말: "프리미엄 전용 값" · "오늘 준비도 · 프리미엄 전용" · "예상 기록 · 프리미엄 전용". */
const HIDDEN_LABEL = /프리미엄\s*전용/;
const ATTR_RE = ATTRS.map((attr) => [attr, new RegExp(`\\s${attr}="([^"]*)"`, "i")]);

/**
 * 22-W0 · 22-P1 이 가린 부품 표시 → 찾은 것 글 목록(없으면 []). 어느 쪽에도 없어야 한다(ui-locked 는 다른 묶음 쪽에만 아직 남음).
 * class 는 이름 하나씩 본다 — class="ins-locked ins-fs" 처럼 다른 이름과 같이 있어도 잡는다(옛 검사는 class="…" 글자가 똑같을 때만 잡았다).
 * 읽어 주는 글은 "프리미엄 전용"이 들어 있으면 잡는다(옛 검사는 "프리미엄 전용 값" 하나만 잡았다).
 */
export function hiddenMarkers(html) {
  const found = new Set(RAW_MARKERS.filter((marker) => html.includes(marker)));
  const tags = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  for (const [tag] of tags.matchAll(/<[a-z][^>]*>/gi)) {
    for (const name of tag.match(/\sclass="([^"]*)"/i)?.[1].split(/\s+/) ?? []) {
      if (HIDDEN_CLASSES.includes(name)) found.add(`class="${name}"`);
    }
    for (const [attr, re] of ATTR_RE) {
      const value = tag.match(re)?.[1];
      if (value && HIDDEN_LABEL.test(decode(value))) found.add(`${attr}="${decode(value)}"`);
    }
  }
  return [...found];
}

/**
 * open 훑기 한 번: 쪽마다 찾는 말 · 링크 · 가린 부품 표시를 보고, 다른 묶음 몫(pending 줄)은 묶음별로 센다.
 * pages = [{ route, html }], exempt = [RegExp], pending = [{ routes: RegExp, owner, max }].
 * → { failures: [글], tally: Map(owner → { pages, words: { 낱말: 수 }, links }) }
 */
export function scanOpenPages(pages, { exempt = [], pending = [] } = {}) {
  const pendingOf = (route) => pending.find((row) => row.routes.test(route));
  const failures = [];
  const tally = new Map();
  for (const { route, html } of pages) {
    if (exempt.some((re) => re.test(route))) continue;
    const hits = findForbidden(visibleParts(html));
    const links = premiumLinks(html);
    const row = pendingOf(route);
    for (const marker of hiddenMarkers(html)) {
      if (!(marker.includes("ui-locked") && row)) failures.push(`${route}: ${marker}`);
    }
    if (!hits.length && !links.length) continue;
    if (row) {
      const count = tally.get(row.owner) ?? { pages: 0, words: {}, links: 0 };
      count.pages += 1;
      count.links += links.length;
      for (const hit of hits) count.words[hit.word] = (count.words[hit.word] ?? 0) + 1;
      tally.set(row.owner, count);
      continue;
    }
    for (const hit of hits.slice(0, 5)) failures.push(`${route}: "${hit.word}" (${hit.where}) … ${hit.near}`);
    for (const link of links) failures.push(`${route}: ${link} 로 가는 링크`);
  }
  return { failures, tally };
}

/**
 * 다른 묶음 몫이 적어 둔 한도(max)를 넘었는지(줄기만 · 모두 "<="). → 넘은 것 글 목록(없으면 []).
 * max = { pages, words: { 낱말: 수 }, links, perExtraPage? }. 적지 않은 낱말은 0.
 * perExtraPage = 쪽 수가 저절로 느는 묶음(대회 상세 · 대회 자료 자동 갱신)만: 늘어난 쪽마다 같은 틀 몫 { words, links } 를 더 허용.
 * 없으면 쪽 수도 늘 수 없다.
 */
export function pendingOver(owner, count, max) {
  const over = [];
  const extra = Math.max(0, count.pages - max.pages);
  if (extra && !max.perExtraPage) over.push(`${owner}: 쪽 ${count.pages} > ${max.pages}`);
  const per = max.perExtraPage ?? { words: {}, links: 0 };
  for (const [word, n] of Object.entries(count.words)) {
    const cap = (max.words[word] ?? 0) + extra * (per.words?.[word] ?? 0);
    if (n > cap) over.push(`${owner}: "${word}" ${n} > ${cap}`);
  }
  const linkCap = max.links + extra * (per.links ?? 0);
  if (count.links > linkCap) over.push(`${owner}: 링크 ${count.links} > ${linkCap}`);
  return over;
}
