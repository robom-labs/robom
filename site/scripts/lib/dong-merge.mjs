// 행정동 이름 묶기 규칙(REVISION §62-A ②, 19-D1). build-dong-shapes.mjs 와 시험(tests/dong-shapes.test.mjs)이 같이 쓴다.
// 이름을 지어내지 않는다: "같은 이름에 번호만 다른 동"만 한 줄로 묶고, 묶은 이름은 번호를 뺀 이름이다(12/12 총괄 결정).
// 묶음은 같은 시·군·구(일반구까지, sgg 코드 5자리) 안에서만 만든다.
//   1) 숫자 동        남산1동 · 남산2동 · 남산3동 · 남산4동 → 남산동
//   2) "제" 숫자 동   "제N"도 번호로 본다: 상일제1동 · 상일제2동 → 상일동, 가야제1동 · 가야2동 → 가야동
//                     단, "제"를 떼면 한 글자만 남는 곳은 "제"가 이름의 일부: 홍제1~3동 → 홍제동, 거제1~4동 → 거제동
//   3) 여러 번호 동   상계3·4동 · 두류1,2동 은 번호 한 묶음으로 본다(상계1동 … 상계3·4동 … → 상계동)
//   4) 번호 없는 같은 이름 동이 같은 구에 있으면 같이 묶는다: 신당동 + 신당5동 → 신당동, 중동 + 중1~4동 → 중동
//   안 묶는 것(공식 이름 그대로 한 줄):
//   5) 숫자+가 동     종로1·2·3·4가동 · 종로5·6가동 · 금호1가동 · 금호2·3가동 · 성수1가1동 · 수성2·3가동 · 용산2가동
//                     (번호를 빼면 공식에 없는 이름이 되므로)
//   6) 다른 이름을 이은 동(불로·봉무동 · 화수1·화평동 · 봉명2·송정동). 나눈 이름은 찾기 별칭.
//   7) 같은 이름의 짝이 없는 번호 동(왕십리2동 · 화수2동) — 묶을 것이 없음.
// 읍 · 면은 번호가 없어 그대로다.

/** 번호를 잇는 표(·, ㆍ, 쉼표, 마침표). */
const SEP = "[·ㆍ,.]";
const NUMBERED = new RegExp(`^(.+?)(제)?(\\d+(?:${SEP}\\d+)*)$`);
const GA = /\d가/; // 숫자+가(종로1가 …): 묶지 않음
const COMPOSITE = new RegExp(`${SEP}\\D`);

/** 묶을 수 있는 번호 동이면 묶음 밑이름("남산"), 아니면 null(숫자+가 동 · 이은 이름 · 번호 없는 이름). */
export function numberedBase(name) {
  if (!name.endsWith("동")) return null;
  const stem = name.slice(0, -1);
  if (COMPOSITE.test(stem) || GA.test(stem)) return null;
  const m = stem.match(NUMBERED);
  if (!m) return null;
  return m[2] && m[1].length < 2 ? `${m[1]}제` : m[1];
}

/** 다른 이름을 이은 동이면 나눈 이름들(화수1·화평동 → [화수1동, 화평동]), 아니면 null. */
export function compositeParts(name) {
  if (!name.endsWith("동")) return null;
  const stem = name.slice(0, -1);
  if (!COMPOSITE.test(stem)) return null;
  return stem.split(new RegExp(SEP)).map((s) => `${s}동`);
}

/**
 * 행정동 목록 → 묶음 목록. dongs: [{ code, name, sgg }] (code = 10자리 행정기관코드, sgg = 5자리 시·군·구 코드)
 * 돌려줌: [{ name, sgg, members: [dong…], rule }] — rule: "number"(묶음) | "plain" | "composite" | "ga"(숫자+가) | "single"
 */
export function groupDongs(dongs) {
  const byBase = new Map();
  for (const d of dongs) {
    const base = numberedBase(d.name);
    if (!base) continue;
    const k = `${d.sgg}|${base}`;
    if (!byBase.has(k)) byBase.set(k, { base, sgg: d.sgg, members: [] });
    byBase.get(k).members.push(d);
  }
  const groups = [];
  for (const d of dongs) {
    if (numberedBase(d.name)) continue;
    const k = d.name.endsWith("동") ? `${d.sgg}|${d.name.slice(0, -1)}` : null;
    if (k && byBase.has(k)) { byBase.get(k).members.push(d); continue; } // 규칙 4
    groups.push({ name: d.name, sgg: d.sgg, members: [d], rule: compositeParts(d.name) ? "composite" : /\d가/.test(d.name) ? "ga" : "plain" });
  }
  for (const g of byBase.values()) {
    if (g.members.length === 1) groups.push({ name: g.members[0].name, sgg: g.sgg, members: g.members, rule: "single" }); // 규칙 7
    else groups.push({ name: `${g.base}동`, sgg: g.sgg, members: g.members.sort((a, b) => a.code.localeCompare(b.code)), rule: "number" });
  }
  return groups;
}

/** 찾기 별칭: 묶인 원래 이름들 · 나눈 이름들(보이는 이름과 같은 것은 뺀다). */
export function aliasesOf(group) {
  const out = new Set();
  for (const m of group.members) {
    out.add(m.name);
    for (const p of compositeParts(m.name) ?? []) out.add(p);
  }
  out.delete(group.name);
  return [...out];
}
