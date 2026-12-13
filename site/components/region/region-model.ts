// 동네 고르기 3판(⑲ 62-3 · 판 Locate)의 계산만 모은 곳 — 화면 없이 시험한다(tests/region-pick.test.mjs).
// 자동완성(두 글자부터 · 띄어쓰기와 "시/구/동" 꼬리는 없어도 맞음):
//   "대구"        → 대구의 구·군 전부(위치를 알면 가까운 순, 모르면 가나다) · 누르면 "대구 중구 "로 채우고 동 줄로
//   "대구 중구"   → 맨 위 "중구 전체" + 그 구의 동만
//   "구로"        → 구(구로구) → 동(구로동) → 이름에 "구로"가 든 다른 곳
//   "남산"        → 여러 시·도의 남산동 · 남산면(가까운 순)
//   "분당"·"판교"  → 시 안의 구 · 별칭
//   "ㄱㄹ"        → 첫소리(구로구 · 구리시 · 계룡시 …)
// 동 목록(lib/dong-data)이 없으면 시·군·구 줄만 나온다(동을 지어내지 않음).
import { REGIONS, SIDO, SIDO_NAMES, distanceKm, type Region, type SidoName } from "@/data/regions";
import type { Dong } from "@/lib/dong-data";

export type Point = { lat: number; lng: number };

/** 찾기는 이 글자 수부터. */
export const SEARCH_MIN = 2;
/** 한 번에 보이는 줄 수(나머지는 [더 보기]). */
export const PAGE = 8;
/** 시·도 칩: 서울 · 경기 먼저, 나머지 14곳은 [그 외]. */
export const FIRST_SIDO: readonly SidoName[] = ["서울", "경기"];
export const OTHER_SIDO: readonly SidoName[] = SIDO_NAMES.filter((name) => !FIRST_SIDO.includes(name));

// 한 시 안의 구 · 널리 쓰는 동네 이름 → 그 시(사이트 동네는 시 단위). 찾기 전용, 화면에는 "성남시 · 분당구"처럼 같이 보인다.
const ALIASES: Record<string, readonly string[]> = {
  "경기 수원시": ["장안구", "권선구", "팔달구", "영통구", "광교"],
  "경기 성남시": ["수정구", "중원구", "분당구", "판교", "위례"],
  "경기 안양시": ["만안구", "동안구", "평촌"],
  "경기 안산시": ["상록구", "단원구"],
  "경기 고양시": ["덕양구", "일산동구", "일산서구", "일산", "화정"],
  "경기 용인시": ["처인구", "기흥구", "수지구", "동백"],
  "경기 화성시": ["동탄", "봉담"],
  "경기 부천시": ["중동", "상동"],
  "경기 남양주시": ["다산", "별내"],
  "경기 파주시": ["운정"],
  "경기 하남시": ["미사"],
  "경기 시흥시": ["배곧"],
  "경기 평택시": ["고덕"],
  "충북 청주시": ["상당구", "서원구", "흥덕구", "청원구", "오창", "오송"],
  "충남 천안시": ["동남구", "서북구"],
  "전북 전주시": ["완산구", "덕진구"],
  "경남 창원시": ["의창구", "성산구", "마산합포구", "마산회원구", "진해구", "마산", "진해"],
  "경북 포항시": ["포항 남구", "포항 북구"],
  "세종 세종시": ["조치원"],
};

// ── 글자 다듬기 ──
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
export const squash = (text: string) => text.normalize("NFC").replace(/\s+/g, "").toLowerCase();
/** "중구" → "중", "남산동" → "남산" (꼬리 한 글자). 두 글자 이름만 꼬리를 뗀다. */
export const bare = (name: string) => (name.length >= 2 ? name.replace(/(시|군|구|읍|면|동)$/, "") : name);
/** 첫소리: "구로구" → "ㄱㄹㄱ". 한글이 아니면 그대로. */
export function initials(text: string) {
  return [...squash(text)].map((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    return code >= 0 && code <= 11171 ? CHO[Math.floor(code / 588)] : ch;
  }).join("");
}
/** 첫소리만 친 글(ㄱㄹ)인가. */
export const isInitials = (text: string) => /^[ㄱ-ㅎ]+$/.test(squash(text));

/** 줄 안에서 맞은 글자 자리(굵게): [앞, 맞은 것, 뒤]. 띄어쓰기는 건너뛰고 견준다. 첫소리도 맞춘다. */
export function mark(text: string, query: string): [string, string, string] {
  const q = squash(query);
  if (!q) return [text, "", ""];
  const chars: { ch: string; at: number }[] = [];
  [...text].forEach((ch, at) => { if (!/\s/.test(ch)) chars.push({ ch, at }); });
  const flat = chars.map((item) => item.ch).join("").toLowerCase();
  const target = isInitials(q) ? initials(flat) : flat;
  const index = target.indexOf(q);
  if (index < 0) return [text, "", ""];
  const all = [...text];
  const from = chars[index].at;
  const to = chars[index + [...q].length - 1].at + 1;
  return [all.slice(0, from).join(""), all.slice(from, to).join(""), all.slice(to).join("")];
}

// ── 줄 ──
export type Row =
  /** 시·군·구 줄: 누르면 동 줄로(동 목록이 있을 때) · 없으면 바로 고정. via = 별칭으로 맞았을 때 그 별칭. */
  | { kind: "gu"; region: Region; via: string | null; km: number | null }
  /** "중구 전체": 동 없이 그 구로 고정. */
  | { kind: "all"; region: Region }
  /** 동 줄: 누르면 고정. */
  | { kind: "dong"; region: Region; dong: Dong; km: number | null };

export type Search = { step: "none" | "mixed" | "sido" | "gu"; rows: Row[]; region: Region | null };

const collator = new Intl.Collator("ko");
const kmFrom = (from: Point | null, at: Point) => (from ? distanceKm(from, at) : null);

/** 가까운 순(기준점이 있을 때) 또는 가나다. */
export function sortRegions(list: readonly Region[], from: Point | null): Region[] {
  const byName = (a: Region, b: Region) => collator.compare(a.label, b.label);
  if (!from) return [...list].sort(byName);
  return [...list].sort((a, b) => distanceKm(from, a) - distanceKm(from, b) || byName(a, b));
}

function sortDongs(list: readonly Dong[], from: Point | null): Dong[] {
  const byName = (a: Dong, b: Dong) => collator.compare(a.name, b.name) || collator.compare(a.key, b.key);
  if (!from) return [...list].sort(byName);
  return [...list].sort((a, b) => distanceKm(from, a) - distanceKm(from, b) || byName(a, b));
}

/** 시·도 칩 순서(그 외): 기준점이 있으면 가까운 순, 없으면 행정 순서 그대로. */
export function sortSido(list: readonly SidoName[], from: Point | null): SidoName[] {
  if (!from) return [...list];
  const center = (name: SidoName) => SIDO.find((item) => item.name === name)!;
  return [...list].sort((a, b) => distanceKm(from, center(a)) - distanceKm(from, center(b)));
}

const regionByKey = new Map(REGIONS.map((region) => [region.key, region]));
const guRow = (region: Region, from: Point | null, via: string | null = null): Row => ({ kind: "gu", region, via, km: kmFrom(from, region) });
const dongRow = (dong: Dong, from: Point | null): Row | null => {
  const region = regionByKey.get(dong.key);
  return region ? { kind: "dong", region, dong, km: kmFrom(from, dong) } : null;
};
const rowsOf = (dongs: readonly Dong[], from: Point | null) => sortDongs(dongs, from).map((dong) => dongRow(dong, from)).filter((row): row is Row => Boolean(row));

/** 동 이름이 그 글로 시작하는가(별칭 "남산1동" 포함). */
const dongStarts = (dong: Dong, q: string) => squash(dong.name).startsWith(q) || dong.aliases.some((alias) => squash(alias).startsWith(q));
const dongHas = (dong: Dong, q: string) => squash(dong.name).includes(q);

/** 시·도 이름(또는 정식 이름)으로 시작하면 그 시·도와 나머지 글. */
function splitSido(q: string): { sido: SidoName; rest: string } | null {
  for (const item of SIDO) {
    for (const word of [squash(item.fullName), squash(item.name)]) {
      if (q.startsWith(word)) return { sido: item.name, rest: q.slice(word.length) };
    }
  }
  return null;
}

/** 구 이름(꼬리 있어도 없어도)으로 시작하면 그 구와 나머지 글. 같은 이름 구가 여럿이면 모두. */
function splitGu(q: string, list: readonly Region[]): { region: Region; rest: string }[] {
  const out: { region: Region; rest: string }[] = [];
  for (const region of list) {
    const city = squash(region.city);
    if (q === city || q === bare(city)) out.push({ region, rest: "" });
    else if (q.startsWith(city) && q.length > city.length) out.push({ region, rest: q.slice(city.length) });
  }
  return out;
}

/** 자동완성. dongs = 동 목록(없으면 null → 시·군·구만). from = 기준점(없으면 가나다). */
export function searchPlaces(query: string, dongs: readonly Dong[] | null, from: Point | null): Search {
  const q = squash(query);
  if ([...q].length < SEARCH_MIN) return { step: "none", rows: [], region: null };
  const list = dongs ?? [];

  // ① 시·도로 시작: "대구" → 구·군 전부 / "대구 중구" → 그 구 전체 + 동 / "대구 중구 남산" → 그 구의 남산…
  const sido = splitSido(q);
  if (sido) {
    const inSido = REGIONS.filter((region) => region.sido === sido.sido);
    if (!sido.rest) return { step: "sido", rows: sortRegions(inSido, from).map((region) => guRow(region, from)), region: null };
    const gu = splitGu(sido.rest, inSido)[0];
    if (gu) {
      const own = list.filter((dong) => dong.key === gu.region.key);
      const picked = gu.rest ? own.filter((dong) => dongStarts(dong, gu.rest) || dongHas(dong, gu.rest)) : own;
      return { step: "gu", rows: [...(gu.rest ? [] : [{ kind: "all" as const, region: gu.region }]), ...rowsOf(picked, from)], region: gu.region };
    }
    // 시·도 + 구 앞글자("대구 달") 또는 시·도 + 동("서울 남산")
    const guHits = sortRegions(inSido.filter((region) => squash(region.city).startsWith(sido.rest)), from).map((region) => guRow(region, from));
    const dongHits = rowsOf(list.filter((dong) => regionByKey.get(dong.key)?.sido === sido.sido && dongStarts(dong, sido.rest)), from);
    // 아무것도 없으면("부산진구" = 부산 + "진구") 시·도로 자르지 않고 한 낱말로 다시 찾는다.
    if (guHits.length || dongHits.length) return { step: "mixed", rows: [...guHits, ...dongHits], region: null };
  }

  // ② 첫소리(ㄱㄹ): 구 → 동
  if (isInitials(q)) {
    const guHits = sortRegions(REGIONS.filter((region) => initials(region.city).startsWith(q)), from).map((region) => guRow(region, from));
    const dongHits = rowsOf(list.filter((dong) => initials(dong.name).startsWith(q)), from);
    return { step: "mixed", rows: [...guHits, ...dongHits], region: null };
  }

  // ③ 구 이름 + 동("구로구 구로", "중구 남산"): 그 구의 동 먼저
  const inGu = splitGu(q, REGIONS).filter((item) => item.rest);
  const guDong = inGu.flatMap((item) => list.filter((dong) => dong.key === item.region.key && (dongStarts(dong, item.rest) || dongHas(dong, item.rest))));

  // ④ 한 낱말: 구로 시작 → 별칭 → 동으로 시작 → 이름에 든 곳
  type Scored = { row: Row; score: number };
  const scored: Scored[] = [];
  for (const region of REGIONS) {
    const city = squash(region.city);
    if (city.startsWith(q) || squash(region.label).startsWith(q)) { scored.push({ row: guRow(region, from), score: 0 }); continue; }
    const alias = (ALIASES[region.key] ?? []).find((name) => squash(name).startsWith(q)) ?? (ALIASES[region.key] ?? []).find((name) => squash(name).includes(q));
    if (alias) { scored.push({ row: guRow(region, from, alias), score: 1 }); continue; }
    if (city.includes(q)) scored.push({ row: guRow(region, from), score: 3 });
  }
  for (const dong of list) {
    const row = dongRow(dong, from);
    if (!row) continue;
    if (dongStarts(dong, q)) scored.push({ row, score: 2 });
    else if (dongHas(dong, q)) scored.push({ row, score: 3 });
  }
  const km = (row: Row) => (row.kind === "all" ? 0 : row.km ?? 0);
  const name = (row: Row) => (row.kind === "dong" ? row.dong.name : row.region.label);
  scored.sort((a, b) => a.score - b.score || (from ? km(a.row) - km(b.row) : 0) || collator.compare(name(a.row), name(b.row)));
  const seen = new Set<string>();
  const rows = [...rowsOf(guDong, from), ...scored.map((item) => item.row)].filter((row) => {
    const id = row.kind === "dong" ? `d:${row.dong.id}` : `${row.kind}:${row.region.key}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  return { step: "mixed", rows, region: null };
}

/** 구 줄을 눌렀을 때 찾기 칸에 채울 글("대구 중구 "). */
export const fillFor = (region: Region) => `${region.label} `;

/** 줄 앞 작은 딱지: 구 · 군 · 시 · 읍 · 동 · 면 · 가. */
export function tagOf(row: Row) {
  if (row.kind === "all") return "전";
  const name = row.kind === "dong" ? row.dong.name : row.region.city;
  const last = name.slice(-1);
  return /[시군구읍면동가리]/.test(last) ? last : row.kind === "dong" ? "동" : "구";
}

/** "마포구로" · "애월읍으로" — 받침(ㄹ 빼고)이 있으면 "으로". */
export function withRo(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}(으)로`;
  const tail = code % 28;
  return `${word}${tail === 0 || tail === 8 ? "로" : "으로"}`;
}

/** 거리 글: 10km 아래는 소수 한 자리. */
export const kmText = (km: number) => (km < 10 ? km.toFixed(1) : String(Math.round(km)));
