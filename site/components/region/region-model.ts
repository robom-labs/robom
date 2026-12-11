// 동네 고르기 2판(v2 ⑯-3 · 판 Locate)의 계산만 모은 곳 — 화면 없이 시험한다(tests/region-pick.test.mjs).
// - 탭: [내 지역](현재 위치를 알 때만) [서울] [경기] [그 외](나머지 14곳 — 광주·전남은 한 칸).
// - 첫 탭: 위치를 알면 내 지역, 고른 동네가 있으면 그 동네가 든 탭, 아무것도 모르면 서울.
// - 줄 순서: 위치(또는 기준점)를 알면 가까운 순, 모르면 가나다.
// - 찾기: 두 글자부터. 시·군·구 이름 · "부산 해운대구" 같은 이름 · 시 안의 구·동네 별칭("분당" → 성남시).
import { REGIONS, SIDO, SIDO_NAMES, distanceKm, findRegion, type Region, type SidoName } from "@/data/regions";

export type RegionTab = "mine" | "seoul" | "gyeonggi" | "etc";
export type Point = { lat: number; lng: number };

export const TAB_LABEL: Record<RegionTab, string> = { mine: "내 지역", seoul: "서울", gyeonggi: "경기", etc: "그 외" };
/** 그 외 = 서울·경기를 뺀 시·도 14곳. */
export const OTHER_SIDO: readonly SidoName[] = SIDO_NAMES.filter((name) => name !== "서울" && name !== "경기");
/** 찾기는 이 글자 수부터. */
export const SEARCH_MIN = 2;
/** 내 지역 탭의 "근처" 개수. */
export const NEAR_COUNT = 3;

export function tabOf(region: Pick<Region, "sido"> | null | undefined): RegionTab | null {
  if (!region) return null;
  return region.sido === "서울" ? "seoul" : region.sido === "경기" ? "gyeonggi" : "etc";
}

/** 보이는 탭(내 지역은 현재 위치를 알 때만). */
export function tabsFor(hereKey: string | null): RegionTab[] {
  return hereKey && findRegion(hereKey) ? ["mine", "seoul", "gyeonggi", "etc"] : ["seoul", "gyeonggi", "etc"];
}

/** 처음 여는 탭: 현재 위치 → 고른 동네가 든 탭 → 서울. */
export function firstTab(hereKey: string | null, chosenKey: string | null): RegionTab {
  if (hereKey && findRegion(hereKey)) return "mine";
  return tabOf(findRegion(chosenKey)) ?? "seoul";
}

const collator = new Intl.Collator("ko");
const byName = (a: Region, b: Region) => collator.compare(a.city, b.city);

/** 가까운 순(기준점이 있을 때) 또는 가나다. */
export function sortRegions(list: readonly Region[], from: Point | null): Region[] {
  if (!from) return [...list].sort(byName);
  return [...list].sort((a, b) => distanceKm(from, a) - distanceKm(from, b) || byName(a, b));
}

/** 시·도 칩 순서(그 외 탭): 기준점이 있으면 가까운 순, 없으면 행정 순서 그대로. */
export function sortSido(list: readonly SidoName[], from: Point | null): SidoName[] {
  if (!from) return [...list];
  const center = (name: SidoName) => SIDO.find((item) => item.name === name)!;
  return [...list].sort((a, b) => distanceKm(from, center(a)) - distanceKm(from, center(b)));
}

export function regionsIn(sido: SidoName, from: Point | null): Region[] {
  return sortRegions(REGIONS.filter((item) => item.sido === sido), from);
}

/** 현재 위치 동네 가까이의 다른 동네(시·도가 달라도 됨). */
export function nearRegions(key: string, from: Point | null, count = NEAR_COUNT): Region[] {
  const here = findRegion(key);
  if (!here) return [];
  return sortRegions(REGIONS.filter((item) => item.key !== key), from ?? here).slice(0, count);
}

// 한 시 안의 구·널리 쓰는 동네 이름 → 그 시(사이트 동네는 시 단위). 찾기 전용, 화면에는 "성남시 · 분당구"처럼 같이 보인다.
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

export type SearchHit = { region: Region; /** 이름이 아니라 별칭으로 맞았을 때 그 별칭(화면에 같이 보임). */ via: string | null };

const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/** 두 글자부터 찾는다. 이름이 그 글자로 시작하는 것 → 이름 안에 든 것 → 별칭, 같은 무리 안에서는 가까운 순(또는 가나다). */
export function searchRegions(query: string, from: Point | null, limit = 8): SearchHit[] {
  const q = squash(query);
  if ([...q].length < SEARCH_MIN) return [];
  const rank = (region: Region): { score: number; via: string | null } | null => {
    const city = squash(region.city);
    const label = squash(region.label);
    if (city.startsWith(q)) return { score: 0, via: null };
    if (label.startsWith(q) || squash(region.sido).startsWith(q)) return { score: 1, via: null };
    if (city.includes(q) || label.includes(q)) return { score: 2, via: null };
    const alias = (ALIASES[region.key] ?? []).find((name) => squash(name).includes(q));
    return alias ? { score: 1, via: alias } : null;
  };
  const hits = REGIONS.flatMap((region) => { const r = rank(region); return r ? [{ region, ...r }] : []; });
  const order = new Map(sortRegions(hits.map((hit) => hit.region), from).map((region, index) => [region.key, index]));
  return hits
    .sort((a, b) => a.score - b.score || order.get(a.region.key)! - order.get(b.region.key)!)
    .slice(0, limit)
    .map(({ region, via }) => ({ region, via }));
}

/** "마포구로" · "애월읍으로" — 받침(ㄹ 빼고)이 있으면 "으로". */
export function withRo(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}(으)로`;
  const tail = code % 28;
  return `${word}${tail === 0 || tail === 8 ? "로" : "으로"}`;
}

/** 맨 아래 버튼 글자. 고른 게 없으면 "정하기"(잠김). */
export function confirmLabel(key: string | null) {
  const region = findRegion(key);
  return region ? `${withRo(region.city)} 정하기` : "정하기";
}
