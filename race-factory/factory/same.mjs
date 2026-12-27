// same.mjs — 이름이 달라도 같은 대회인지 가린다(새 대회 찾기에서 같은 대회가 두 번 들어가지 않게).
//
// 모음 사이트마다 이름이 다르다: "제3회 희망 청춘 런" = "낭만러너", "3·1절 108주년" = "3.1절 기념 인천".
// 거꾸로 이름이 비슷해도 다른 대회가 있다: "아산희망나눔"(3/21)과 "아산 이봉주 희망나눔"(5/16).
// 그래서 이름만 보지 않고 날짜 · 지역 · 주최 · 공식 주소를 함께 본다. 돌려주는 것:
//   same  — 이미 있는 대회. 넣지 않는다.
//   maybe — 같을 수도 있다(같은 날 같은 고장 등). 넣지 않고 「사람이 볼 것」으로 보낸다.
//   no    — 다른 대회.

const GENERIC = /울트라런|트레일워커|trailwalker|마라톤대회|하프마라톤|울트라마라톤|단축마라톤|건강마라톤|마라톤|대회|트레일러닝|트레일런닝|트레일런|트레일레이스|트레일|레이스|러닝|페스티벌|페스티발|페스타|축제|달리기|걷기|전국|국제|기념|함께하는|marathon|trail|running|run|race|festival|korea|하프|풀|런/gi;
const SEASON = /상반기|하반기|봄|여름|가을|겨울|시즌\s*\d+|season\s*\d+|\d+\s*차|\((?:토|일)\)|[토일]요일/gi;
const ORG_NOISE = /\(?(?:사|재|주|유)\)|사단법인|재단법인|주식회사|조직위원회|조직위|추진위원회|집행위원회|사무국|위원회|협회|연맹/g;

const flat = (text) => String(text ?? "").normalize("NFKC").toLowerCase().replace(/&amp;/g, "&");
const letters = (text) => text.replace(/[^\p{L}\p{N}]+/gu, "");

/** 이름에서 회차 · 연도 · 흔한 말을 뺀 알맹이. 다 빠지면 흔한 말만 남긴 이름. */
const cores = new Map();
export function nameCore(name, whole = false) {
  const key = `${whole ? 1 : 0}${name}`;
  if (!cores.has(key)) cores.set(key, makeCore(name, whole));
  return cores.get(key);
}
function makeCore(name, whole) {
  const bare = flat(name).replace(/[([【][^)\]】]*[)\]】]/g, " "); // 괄호 안은 덧붙인 말일 때가 많다
  const base = (!whole && letters(bare).length >= 3 ? bare : flat(name))
    .replace(/(?<![\d.])\d{1,3}(?:\.\d+)?\s*(?:km|k|킬로)(?![a-z])/g, " ")
    .replace(/제?\s*\d+\s*(?:회|주년)/g, " ").replace(/(?<!\d)20\d{2}\s*년?/g, " ")
    .replace(/3\s*[.·・ㆍ]\s*1\s*절|삼일절|3\s*[.·・ㆍ]\s*1(?!\d)/g, " 삼일 ").replace(/3\s*[.·・ㆍ]\s*15/g, " 삼일오 ")
    .replace(/\bin\b|\bwith\b|\bthe\b/g, " ");
  if (whole) return letters(base);
  const core = letters(base.replace(SEASON, " ").replace(GENERIC, " "));
  return core.length >= 2 ? core : letters(base);
}
/** 한 해에 여러 번 여는 대회의 몇 번째인지(상반기 · 시즌1 · 겨울 …). 둘 다 있고 다르면 다른 대회. */
export const seasonOf = (name) => [...new Set((flat(name).match(SEASON) ?? []).map((word) => word.replace(/[\s()]+/g, "").replace("season", "시즌").replace(/^([토일])요일$/, "$1")))].sort().join("+");

/** 두 글자씩 겹치는 만큼(0~1). */
export function likeness(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const pairs = (text) => Array.from({ length: Math.max(0, text.length - 1) }, (_, at) => text.slice(at, at + 2));
  const left = pairs(a);
  const right = pairs(b);
  if (!left.length || !right.length) return 0;
  const pool = [...right];
  let hit = 0;
  for (const pair of left) { const at = pool.indexOf(pair); if (at > -1) { pool.splice(at, 1); hit += 1; } }
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return Math.max((2 * hit) / (left.length + right.length), short.length >= 3 && long.includes(short) ? 0.7 : 0, short.length === 2 && long.includes(short) ? 0.35 : 0);
}

const editionOf = (name) => Number(/제?\s*(\d+)\s*회/.exec(flat(name))?.[1] ?? 0);
const orgCore = (org) => String(org ?? "").split(/[,/·&]|\s및\s/).map((one) => letters(flat(one).replace(ORG_NOISE, ""))).filter((one) => one.length >= 3);
const sameOrg = (a, b) => orgCore(a).some((one) => orgCore(b).some((two) => one === two || (Math.min(one.length, two.length) >= 4 && (one.includes(two) || two.includes(one)))));
const isTrail = (race) => /트레일|trail|산악|스카이/i.test(`${race.name} ${(race.distances ?? []).join(" ")}`);
const place = (race) => letters(flat(race.venue)).replace(/일원|일대|앞|광장|특설무대|특설|옆/g, "");
const samePlace = (a, b) => likeness(place(a), place(b)) >= 0.6;
const cityOf = (race) => String(race.city ?? "").replace(/(시|군|구)$/, "");
/** 고장: 둘 다 알 때만 가른다. 시·군까지 알면 시·군으로, 아니면 시·도로. 이름에 그 고장이 적혀 있어도 같은 고장. */
function region(a, b) {
  if (a.sido && b.sido && a.sido !== b.sido) return "far";
  const [one, two] = [cityOf(a), cityOf(b)];
  if (one && two) return one === two ? "near" : "far";
  if ((one && flat(`${b.name} ${b.venue ?? ""}`).includes(one)) || (two && flat(`${a.name} ${a.venue ?? ""}`).includes(two))) return "near";
  if (a.sido === "세종" && b.sido === "세종") return "near"; // 시군구가 없는 곳
  return a.sido && b.sido ? "wide" : "unknown";
}
export function siteKey(url) {
  try { const at = new URL(url); return `${at.hostname.replace(/^www\./, "")}${at.pathname.replace(/\/(?:index\.\w+|main\.\w+)?$/, "")}${at.search}`.toLowerCase(); } catch { return ""; }
}
const hostKey = (url) => siteKey(url).split("/")[0];

/** 우리 자료에서 대회 하나만 쓰는 홈페이지(여러 대회가 함께 쓰는 주최 사이트는 뺀다). */
export function ownHosts(races) {
  const owner = new Map();
  for (const race of races) for (const host of new Set([race.official_url, race.registration_url].map(hostKey).filter(Boolean))) owner.set(host, owner.has(host) && owner.get(host) !== race.id ? null : race.id);
  return new Map([...owner].filter(([, id]) => id));
}

/** 날짜 없는 대회는 지난 대회가 열린 때로 어림한다. 두 때가 한 해 안에서 며칠 떨어졌나(모르면 null). */
function seasonGap(a, b) {
  const day = (race) => { const iso = race.date ?? race.prev_edition?.date; return iso ? Math.floor((Date.parse(`2028-${iso.slice(5, 10)}`) - Date.parse("2028-01-01")) / 86_400_000) : null; };
  const [one, two] = [day(a), day(b)];
  if (one === null || two === null) return null;
  const gap = Math.abs(one - two);
  return Math.min(gap, 366 - gap);
}

export function sameRace(a, b, hosts = new Map()) {
  const dayGap = a.date && b.date ? Math.abs(Date.parse(a.date) - Date.parse(b.date)) / 86_400_000 : null;
  const like = likeness(nameCore(a.name), nameCore(b.name));
  const whole = likeness(nameCore(a.name, true), nameCore(b.name, true)); // 흔한 말까지 넣은 이름: 같은 날에만 본다
  const where = region(a, b);
  const [one, two] = [seasonOf(a.name), seasonOf(b.name)];
  const otherSeason = one && two && one !== two;
  const urls = (race) => [race.official_url, race.registration_url].filter(Boolean);
  const sameSite = urls(a).some((left) => urls(b).some((right) => siteKey(left) === siteKey(right) || (hostKey(left) === hostKey(right) && (hosts.get(hostKey(left)) === a.id || hosts.get(hostKey(left)) === b.id))));

  const orgs = sameOrg(a.organizer, b.organizer);
  const otherKind = isTrail(a) !== isTrail(b); // 같은 고장 이름을 쓰는 로드 대회와 트레일 대회

  const [first, second] = [editionOf(a.name), editionOf(b.name)];
  const otherEdition = first > 0 && second > 0 && first !== second; // 다음 회차일 수도, 다른 대회일 수도

  const sameHost = urls(a).some((left) => urls(b).some((right) => hostKey(left) === hostKey(right)));

  if (dayGap === 0 || dayGap === 1) { // 이틀 여는 대회는 하루 다르게 적히곤 한다
    if (dayGap === 1 && otherSeason) return "no"; // (토) · (일)
    if (where === "far") return like >= 0.8 || sameSite ? "maybe" : "no";
    if (otherSeason || otherEdition) return like >= 0.3 || where === "near" || sameSite ? "maybe" : "no";
    if (dayGap === 1) return sameSite || like === 1 ? "same" : like >= 0.3 || whole >= 0.4 || sameHost ? "maybe" : "no";
    if (sameSite || like >= 0.8 || (where === "near" && whole >= 0.65)) return "same";
    if (like >= 0.5 && !otherKind) return "same";
    if (orgs || samePlace(a, b)) return "same";
    if (where === "near" || like >= 0.3 || whole >= 0.5 || sameHost) return "maybe";
    return where === "wide" && !a.city !== !b.city ? "maybe" : "no";
  }
  if (otherSeason) return "no";
  if (where === "far") return like === 1 && nameCore(a.name).length >= 3 ? "maybe" : "no"; // 고장을 다르게 적은 것일 수 있다(광주 · 전남)
  const season = seasonGap(a, b);
  if (!a.date && !b.date && season === 0 && where === "near" && like >= 0.5 && !otherEdition) return "same"; // 둘 다 올해 날짜는 없고 지난 대회가 같은 날
  const known = orgs || (sameSite && like >= 0.5) || ((!orgCore(a.organizer).length || !orgCore(b.organizer).length) && where !== "wide");
  if (like >= 0.8 && known && !otherKind && !otherEdition && (season === null || season <= 60)) return "same"; // 날짜가 바뀌었거나 아직 없음
  if (like >= 0.8 || (where === "near" && (sameSite || (sameHost && whole >= 0.4) || whole >= 0.65)) || (sameSite && like >= 0.3) || (like >= 0.6 && where === "near")) return "maybe";
  return "no";
}

/** 이미 있는 대회 가운데 가장 가까운 것. { verdict, race } */
export function findSame(candidate, races, hosts = ownHosts(races)) {
  let maybe = null;
  for (const race of races) {
    const verdict = sameRace(candidate, race, hosts);
    if (verdict === "same") return { verdict, race };
    if (verdict === "maybe") maybe ??= race;
  }
  return maybe ? { verdict: "maybe", race: maybe } : { verdict: "no", race: null };
}
