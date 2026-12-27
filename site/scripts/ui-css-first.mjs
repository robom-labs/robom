// 오늘 화면만 그릴 때 드는 css 골라내기. 먼저 받는 js 와 첫 화면 글에 없는 이름만 쓰는 규칙을 뺀다(차례는 그대로).
// 빠진 것은 없어지지 않는다: 나중 묶음을 돌리기 전에 온전한 css 를 받아 바꿔 끼운다(ui-src/real-a.js 의 LATE).
import postcss from "postcss";

/** 괄호까지 짝을 맞춰 :not() · :is() · :where() · :has() 를 뺀다: 그 안의 이름은 없어도 규칙이 맞을 수 있다. */
export function bare(selector) {
  let out = "";
  for (let i = 0; i < selector.length; i++) {
    const hit = /^:(?:not|is|where|has)\(/.exec(selector.slice(i, i + 7));
    if (!hit) { out += selector[i]; continue; }
    let k = i + hit[0].length;
    for (let n = 1; n && k < selector.length; k++) n += selector[k] === "(" ? 1 : selector[k] === ")" ? -1 : 0;
    i = k - 1;
  }
  return out.replace(/"[^"]*"|'[^']*'/g, "");
}

/** texts 에 나오는 이름인지 보는 함수. `st${k}` 처럼 이어 붙이는 이름은 앞 토막만 맞아도 있는 것으로 본다. */
export function namesIn(texts) {
  const all = texts.join("\n"), words = new Set(all.match(/[\w-]+/g)), parts = new Set();
  for (const [, head] of all.matchAll(/([\w-]+)\$\{/g)) parts.add(head);
  for (const [, head] of all.matchAll(/([\w-]+)["'] ?\+/g)) parts.add(head);
  return (name) => words.has(name) || [...parts].some((head) => name.startsWith(head));
}

export function firstCss(css, texts) {
  const has = namesIn(texts), root = postcss.parse(css), used = new Set();
  root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes$/.test(rule.parent.name)) return;
    const keep = rule.selectors.filter((s) => [...bare(s).matchAll(/[.#]([A-Za-z_][\w-]*)/g)].every(([, name]) => has(name)));
    if (keep.length) rule.selectors = keep; else rule.remove();
  });
  root.walkDecls(/^animation(-name)?$/, (d) => { for (const w of d.value.match(/[\w-]+/g) ?? []) used.add(w); });
  root.walkAtRules(/keyframes$/, (at) => { if (!used.has(at.params) && !has(at.params)) at.remove(); });
  root.walkAtRules((at) => { if (at.nodes && !at.nodes.length) at.remove(); });
  return root.toString();
}
