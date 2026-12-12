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
