// "자료로만 있는 곳"(가벼운 카드, v2 6+7 2차 · D2): 공공데이터포털 · OpenStreetMap 자료로만 아는 달리기 장소. 사람이 검수한 코스(places.ts)와 따로 둔다.
// 파일은 scripts/build-data-places.mjs 가 만든다 — 공공(data/d2-places) · OSM(data/osm-places, ODbL)이 저마다 시·도 파일, 선은 0.2도 칸 파일.
// 화면은 필요한 시·도 · 칸만 받는다(build/data-places-plugin.ts). 첫 화면에는 목록(시·도마다 수 · 범위 · 종류 수, data-places-index.json)만 싣는다.
// 달리는 방향은 없다(공식 차례가 없는 선 — 화살표를 그리지 않음).
import loaders from "virtual:data-places";
import index from "./data-places-index.json";
import type { PlaceKind } from "./places";
import type { SidoName } from "./regions";

export type DataTier = "public" | "osm";
/** 출처 열쇠: bf 무장애나눔길 · nf 국가숲길 · os 오감만족 숲길 · pk 도시공원 표준데이터 · tr OSM 트랙 · rt OSM 걷기 노선 · op OSM 공원 · hg OSM 한강 강변. */
export type DataSourceKey = "bf" | "nf" | "os" | "pk" | "tr" | "rt" | "op" | "hg";
export type DataSource = { org?: string; dataset: string; url: string; licence: string; modified?: string };

/** 가벼운 카드 한 장(사진 · 조건 없음). */
export type DataPlace = {
  id: string;
  name: string;
  kind: PlaceKind;
  sido: SidoName;
  city: string;
  lat: number;
  lng: number;
  src: DataSourceKey;
  tier: DataTier;
  km?: number;
  loop?: boolean;
  addr?: string;
  /** 도시공원 표준데이터의 관리 기관. */
  org?: string;
  /** 수정일이 3년 넘은 자료. */
  old?: boolean;
  /** 선이 공원 경계(둘레)라 실제 산책로와 다를 수 있음. */
  edge?: boolean;
  /** 공원 경계선의 길이(km). 경계를 따라 달릴 길이 있는지 근거가 없어 km 를 비운 곳에만 있음 — "한 바퀴"나 코스 길이로 쓰지 않는다. */
  edgeKm?: number;
  /** 선이 있음(lines/<칸>.json). */
  line?: boolean;
};
/** 검수한 곳 200m 안이라 그 카드의 "다른 자료" 줄로 붙은 자료. */
export type DataAttach = Pick<DataPlace, "id" | "name" | "kind" | "src" | "km" | "loop" | "org" | "old" | "edge" | "edgeKm"> & { tier: DataTier };
export type DataLine = { path: [number, number][]; pieces?: [number, number][][]; cut?: boolean; osmWays?: number[] };

type PointFile = { sources: Partial<Record<DataSourceKey, DataSource>>; places: Omit<DataPlace, "tier">[]; attach: Record<string, Omit<DataAttach, "tier">[]> };
type LineFile = { lines: Record<string, DataLine> };
type Loaders = {
  points: Partial<Record<string, Partial<Record<DataTier, () => Promise<{ default: PointFile }>>>>>;
  lines: Record<DataTier, Record<string, () => Promise<{ default: LineFile }>>>;
};
const LOAD = loaders as unknown as Loaders;

export type DataIndexEntry = { public: number; osm: number; kinds: Partial<Record<PlaceKind, number>>; bbox: [number, number, number, number] };
export const DATA_INDEX = index.sido as unknown as Readonly<Partial<Record<SidoName, DataIndexEntry>>>;
export const DATA_AS_OF = index.asOf;
const CELL = index.cell;
/** 자료가 있는 시·도. */
export const DATA_SIDO = Object.keys(DATA_INDEX) as SidoName[];
/** 그 시·도 자료 카드 수(공공 + OSM). */
export const dataCount = (sido: string) => { const entry = DATA_INDEX[sido as SidoName]; return entry ? entry.public + entry.osm : 0; };

export const OSM_ATTRIBUTION = "© OpenStreetMap 기여자";
export const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";
/** OSM 선을 그릴 때 지도 출처 줄에 더하는 글. */
export const DATA_LINE_CREDIT: Readonly<Record<DataTier, string>> = { osm: "자료 © OpenStreetMap 기여자(ODbL)", public: "자료 공공데이터포털" };

export type DataSido = { places: DataPlace[]; attach: Record<string, DataAttach[]>; sources: Record<DataTier, Partial<Record<DataSourceKey, DataSource>>> };
const EMPTY: DataSido = { places: [], attach: {}, sources: { public: {}, osm: {} } };

const asked = new Map<string, Promise<DataSido>>();
/** 그 시·도 자료(공공 + OSM, 한 번만 받는다). 없는 시·도면 빈 묶음. */
export function loadDataSido(sido: string): Promise<DataSido> {
  const load = LOAD.points[sido];
  if (!load) return Promise.resolve(EMPTY);
  let pending = asked.get(sido);
  if (!pending) {
    const tiers = (["public", "osm"] as const).filter((tier) => load[tier]);
    pending = Promise.all(tiers.map((tier) => load[tier]!().then((module) => ({ tier, file: module.default })))).then((parts) => {
      const out: DataSido = { places: [], attach: {}, sources: { public: {}, osm: {} } };
      for (const { tier, file } of parts) {
        out.sources[tier] = file.sources;
        for (const place of file.places) out.places.push({ ...place, tier });
        for (const [id, list] of Object.entries(file.attach)) (out.attach[id] ??= []).push(...list.map((item) => ({ ...item, tier })));
      }
      return out;
    });
    pending.catch(() => asked.delete(sido));
    asked.set(sido, pending);
  }
  return pending;
}

/** 범위 [남, 서, 북, 동]에 걸치는 시·도(자료가 있는 곳만). */
export function dataSidoIn(bounds: readonly [number, number, number, number], margin = 0): SidoName[] {
  const [s, w, n, e] = bounds;
  return DATA_SIDO.filter((sido) => {
    const [bs, bw, bn, be] = DATA_INDEX[sido]!.bbox;
    return bs <= n + margin && bn >= s - margin && bw <= e + margin && be >= w - margin;
  });
}

const cellOf = (lat: number, lng: number) => `${Math.floor(lat / CELL)}_${Math.floor(lng / CELL)}`;
/** 범위에 걸치는 선 칸 이름(있는 칸만). 선은 카드 점이 든 칸에 있어, 범위를 조금 넓혀 본다. */
export function dataCellsIn(bounds: readonly [number, number, number, number], margin = 0.1) {
  const [s, w, n, e] = bounds;
  const out: { tier: DataTier; cell: string }[] = [];
  for (let i = Math.floor((s - margin) / CELL); i <= Math.floor((n + margin) / CELL); i += 1) {
    for (let j = Math.floor((w - margin) / CELL); j <= Math.floor((e + margin) / CELL); j += 1) {
      for (const tier of ["public", "osm"] as const) if (LOAD.lines[tier][`${i}_${j}`]) out.push({ tier, cell: `${i}_${j}` });
    }
  }
  return out;
}
/** 그 카드 선이 든 칸. */
export const dataCellOf = (place: Pick<DataPlace, "lat" | "lng" | "tier">) => ({ tier: place.tier, cell: cellOf(place.lat, place.lng) });

const linesAsked = new Map<string, Promise<Record<string, DataLine>>>();
/** 선 칸 하나(한 번만 받는다). */
export function loadDataLines({ tier, cell }: { tier: DataTier; cell: string }): Promise<Record<string, DataLine>> {
  const key = `${tier}:${cell}`;
  const load = LOAD.lines[tier][cell];
  if (!load) return Promise.resolve({});
  let pending = linesAsked.get(key);
  if (!pending) {
    pending = load().then((module) => module.default.lines);
    pending.catch(() => linesAsked.delete(key));
    linesAsked.set(key, pending);
  }
  return pending;
}

/** 출처 한 줄(ⓘ 안): "무장애나눔길 · 한국산림복지진흥원 · 공공데이터포털" / "도시공원 · 경기도 평택시 · 공공데이터포털" / "© OpenStreetMap 기여자 · ODbL". */
export function dataSourceLine(item: Pick<DataPlace, "src" | "tier" | "org">, sources: DataSido["sources"]) {
  if (item.tier === "osm") return { text: `${OSM_ATTRIBUTION} · ODbL`, url: OSM_COPYRIGHT };
  const source = sources.public[item.src];
  if (!source) return { text: "공공데이터포털", url: "https://www.data.go.kr/" };
  const dataset = source.dataset.replace(/^[^_]+_/, "");
  return { text: [dataset, item.org ?? source.org, "공공데이터포털"].filter(Boolean).join(" · "), url: source.url };
}
