"use client";
// 러닝 코스 찾기(REVISION §54, LAYOUT_MAP 8 틀 C 전체 폭): 위 띠(제목 · 내 위치 줄 · 시·도 칩) → 왼쪽 목록 칸 400px(검색·종류 칩·길이 칩·개수·카드)
// + 가운데 지도 + 지도 위 오른쪽에 뜬 고른 코스 칸 360px. 휴대폰은 위치 줄 → 지도 → 칩 → 카드(20곳씩 더 보기), 지도 핀을 누르면 지도 아래쪽 작은 카드.
// - 내 위치 먼저(§47 규칙, 좌표는 이 화면 메모리에만): 내 위치 → 고른 동네 → 서울 순서로 기준점을 잡고, 목록은 그곳에서 가까운 순.
// - 지도를 끌거나 확대해도 목록은 그대로. 지도가 움직이면 "이 지역에서 다시 찾기"가 뜨고, 누를 때만 지도 안 코스로 목록을 바꾼다(네이버 지도처럼).
// - 카드는 모든 곳이 같은 틀: 사진 · 이름 · 종류·지역 · 코스 길이 · 한 줄 설명(data/place-summary.ts) · 거리.
// - 화면 아래 작은 글(자료 기준일·후기 준비 중·출처·빠진 곳 알려 주기)은 두지 않는다 → 설정 맨 아래 "자료 안내"(NIGHT_UPGRADE 자료 안내 모음).
//   지도·사진 저작권 표시만 그 자리에 작게(네이버 지도 바닥 · 코스 선 출처 · 사진 아래 한 줄).
// 지도는 네이버 지도 JS v3(WebMap, 눈에 띄는 핀 bold · 내 위치 점 me). 열쇠가 없거나 못 불러오면 그린 지도(SVG)로 대신한다.
// 대개편 6+7 1단계(보일 때만 받기): 카드 값(길이·한 줄 설명·작은 사진·편의 점)은 page.tsx 가 서버에서 만들어 넘긴다(card-data.ts).
//   고른 코스 칸(사진·안내·코스 칸)은 처음 고를 때 늦게 받고(그동안 뼈대), 코스 선은 고른 곳의 시·도 몫만 받는다(v2 6+7 1차:
//   data/place-lines.ts — 선 600줄을 통째로 싣지 않음). 지도를 14배율 넘게 당기면 화면 안 시·도 몫을 받는다("코스 선" 층).
//   고른 코스 칸의 사진 · 안내도 고른 곳의 시·도 몫만 받는다(v2 6+7 2차: data/place-panel.ts — 사진 출처 1MB · 안내 337KB 를 통째로 싣지 않음).
// v2 6+7 2차 두 등급(보드 Places): 검수한 코스(사진 · 조건 · 선) + 자료로만 있는 곳(공공 · OSM, data/data-places.ts — 이름 · 종류 · 길이 · 주소 ·
//   "검수 전", 선은 옅게 · 방향 없음). 같은 카드 틀 · 같은 지도. 자료는 목록 범위의 시·도와 지도에 보이는 시·도만 받고(첫 화면엔 시·도별 수만),
//   선은 15배율부터 화면 안 칸만 받는다. 목록은 검수 → 자료 차례, [전체 · 검수 · 자료] 칩으로 거른다.
import { useUnits } from "@/lib/prefs/display";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconClose, IconPin, IconPlaces, IconRoute, IconSearch } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { A, Button, EmptyState, FilterChip } from "@/components/ui";
import { KOREA_MAP_CREDIT } from "@/components/KoreaMap";
import { Skeleton, SkeletonBox } from "@/components/ui/ds";
import { WebMap, type MapFrame, type MapHandle, type MapLine, type MapPin, type MapViewState } from "@/components/WebMap";
import { boundsOf, inBounds, parseViewQuery, searchAreaOf, viewQuery, type MapBounds } from "@/components/map/lod";
import { placeArea, placesOn, type Place, type PlaceKind } from "@/data/places";
import { LINE_CREDIT, loadSidoLines, type PlaceLine } from "@/data/place-lines";
import { loadSidoPanel, type PanelSido } from "@/data/place-panel";
import { DATA_INDEX, DATA_LINE_CREDIT, DATA_SIDO, dataCellOf, dataCellsIn, dataSidoIn, dataSourceLine, loadDataLines, loadDataSido, type DataLine, type DataPlace, type DataSido } from "@/data/data-places";
import { distanceKm, REGIONS, SIDO, sidoByName, type SidoName } from "@/data/regions";
import { useLocation, useRegion } from "@/lib/region-store";
import { useBasePoint } from "@/lib/here";
import { useToday } from "@/lib/use-today";
import { KIND_COLOR, KIND_FILTERS, KIND_GLYPH, KindIcon, KindLabel, kindFilter, kindIconOf, type KindFilterId } from "./kinds";
import { courseLine, type LengthBand, type PlaceCardData } from "./card-types";
import { naverRouteUrl } from "./naver-route";
import { PlaceThumb } from "./thumb";
import { CourseLenText, LengthLine } from "./units";
import { locateHere, useHere } from "./use-here";
import { useRegionChosen } from "./use-region-chosen";

/** 목록을 무엇으로 잡았나: 기준점 가까운 곳 · 지도에서 다시 찾은 지역 · 시·도 칩 · 전국. */
type Mode =
  | { type: "near" }
  | { type: "area"; bounds: MapBounds; center: { lat: number; lng: number }; fit?: boolean }
  | { type: "sido"; sido: SidoName }
  | { type: "korea" };
type Row = { place: Place; km: number };
/** 자료로만 있는 곳 한 줄. */
type DataRow = { place: DataPlace; km: number };
/** 목록 등급 칩: 전체 · 검수한 코스 · 자료로만 있는 곳. */
type Tier = "all" | "checked" | "data";
const TIERS: readonly { id: Tier; label: string }[] = [{ id: "all", label: "전체" }, { id: "checked", label: "검수" }, { id: "data", label: "자료" }];
/** 자료 카드의 길이 칩(검수 코스와 같은 기준: 한 번 달리는 거리 = 한 바퀴 또는 왕복). 길이를 모르면 null. */
function dataBand(place: DataPlace): LengthBand | null {
  if (!place.km) return null;
  const run = place.loop ? place.km : place.km * 2;
  return run < 3 ? "short" : run <= 5 ? "mid" : "long";
}
const isDataRow = (row: Row | DataRow): row is DataRow => "tier" in row.place;

/** 기준점 둘레 r km 범위. */
function around(point: { lat: number; lng: number }, km: number): MapBounds {
  const dLat = km / 111.32;
  const dLng = km / (111.32 * Math.cos((point.lat * Math.PI) / 180));
  return [point.lat - dLat, point.lng - dLng, point.lat + dLat, point.lng + dLng];
}
/** 지도가 따라가는 자리(다시 찾기로 목록만 바뀌어도 지도는 그대로 두려고 목록 범위와 따로 둔다). */
type Base = { type: "near" } | { type: "sido"; sido: SidoName } | { type: "korea" };

/** 고른 코스 칸(사진·안내·코스 칸 — 사진 출처·코스 선·안내 자료가 함께 실린 묶음)은 처음 고를 때 받는다. 카드에 손이 가면 미리 받기 시작. */
const loadPanel = () => import("./PlacePanel");
const PlaceDetail = lazy(() => loadPanel().then((module) => ({ default: module.PlaceDetail })));
/** 자료 카드 칸(가벼운 칸)도 처음 고를 때 받는다(첫 화면 스크립트를 늘리지 않게). */
const loadDataPanel = () => import("./DataPanel");
const DataDetail = lazy(() => loadDataPanel().then((module) => ({ default: module.DataDetail })));

/** 고른 코스 칸을 받는 동안의 뼈대(같은 자리·비슷한 높이). 진짜 칸(.pl-panel·.pl-inline)과 이름을 나눠 둔다 — 뼈대를 칸으로 잘못 알지 않게. */
function DetailSkeleton({ variant }: { variant: "panel" | "sheet" | "inline" }) {
  return (
    <div className="pl-skel" data-skel={variant}>
      <SkeletonBox ratio="16 / 10" label="고른 코스 불러오는 중" />
      <Skeleton lines={4} label="코스 안내 불러오는 중" />
    </div>
  );
}

/** 위치도 동네도 없을 때의 기준점(서울시청). */
const SEOUL = { lat: 37.5665, lng: 126.978 };
/** 가까운 곳 목록: 기준점에서 이 거리 안, 그래도 적으면 가까운 순으로 이만큼은 채운다. */
const NEAR_KM = 20;
const NEAR_MIN = 10;
const PAGE = 20;
const noopSubscribe = () => () => {};

/** 브라우저에서 하이드레이션이 끝났는지(서버 렌더와 첫 렌더는 false). */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** 화면 폭 조건이 맞는지(서버 렌더와 첫 렌더는 false = 휴대폰 모양). */
function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/** 좌표에서 가장 가까운 시·군·구 이름("마포구"). */
function nearestCity(point: { lat: number; lng: number }) {
  let best = REGIONS[0];
  let bestD = Infinity;
  for (const region of REGIONS) {
    const d = distanceKm(region, point);
    if (d < bestD) { bestD = d; best = region; }
  }
  return best;
}

/** 사람이 지도를 움직였는지(가운데가 지도 폭의 15% 넘게 옮겨졌거나 배율이 바뀜). */
function movedFrom(a: MapViewState, b: MapViewState) {
  if (Math.abs(a.view.zoom - b.view.zoom) >= 0.6) return true;
  const [s, w, n, e] = a.bounds;
  return Math.abs(a.view.lat - b.view.lat) > (n - s) * 0.15 || Math.abs(a.view.lng - b.view.lng) > (e - w) * 0.15;
}

/** 범위를 가운데 기준으로 k 배. */
function grow(bounds: MapBounds, k: number): MapBounds {
  const [s, w, n, e] = bounds;
  const cy = (s + n) / 2, cx = (w + e) / 2, hy = ((n - s) / 2) * k, hx = ((e - w) / 2) * k;
  return [cy - hy, cx - hx, cy + hy, cx + hx];
}

export type PlacesBrowserProps = {
  /** 곳마다 카드 값(서버에서 만든 것, card-data.ts). */
  cards: Readonly<Record<string, PlaceCardData>>;
  /** 길이 칩(3km 미만 · 3~5km · 5km 이상). */
  lengths: readonly { id: LengthBand; label: string }[];
  /** 그린 지도일 때 목록 아래 적는 코스 선 출처 한 줄. */
  courseCredit: string;
};

export function PlacesBrowser({ cards, lengths, courseCredit }: PlacesBrowserProps) {
  const units = useUnits();
  const region = useRegion();
  const located = useLocation().status === "on";
  // 직접 고른 동네나 찾은 현재 위치가 있으면 그 동네에서, 아니면 전국에서 시작한다.
  const chosen = useRegionChosen() || located;
  const hydrated = useHydrated();
  const here = useHere();
  // 기준점 4단(⑲ 62-A ③ · lib/here useBasePoint): 지금 위치로 보는 중 → 내 동의 가운데 → 시·군·구 가운데.
  const basePoint = useBasePoint();
  const wide = useMedia("(min-width: 768px)");
  const desk = useMedia("(min-width: 1200px)");

  // 사람이 위 알약·동네 고르기로 동네를 바꾸면, 그 동네가 내 위치보다 먼저(내 위치 켜기를 다시 누를 때까지).
  const [preferRegion, setPreferRegion] = useState(false);
  // 들어올 때 저장돼 있던 동네(첫 하이드레이션 뒤 값)는 "바꾼 것"이 아니다 → null 로 시작해 첫 값을 기억만 한다.
  const regionKey = useRef<string | null>(null);
  const [mode, setMode] = useState<Mode>({ type: "near" });
  const [base, setBase] = useState<Base>({ type: "near" });
  const [nearN, setNearN] = useState(0);

  const me = here.status === "on" && here.lat !== null && here.lng !== null ? { lat: here.lat, lng: here.lng } : null;
  const useMe = Boolean(me) && !preferRegion;
  const regionOn = hydrated && chosen;
  const origin = useMemo(
    () => (useMe && here.lat !== null && here.lng !== null ? { lat: here.lat, lng: here.lng } : regionOn ? { lat: (basePoint ?? region).lat, lng: (basePoint ?? region).lng } : SEOUL),
    [useMe, here.lat, here.lng, regionOn, basePoint, region],
  );
  const originName = useMe ? "내 위치" : regionOn ? region.label : "서울";
  /** 거리를 카드에 적을지(기준점이 사람 것일 때만 — 정하지 않은 서울시청 기준 거리는 적지 않는다). */
  const showKm = useMe || regionOn;

  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<readonly KindFilterId[]>([]);
  const [length, setLength] = useState<LengthBand | null>(null);
  const [loopOnly, setLoopOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 휴대폰에서 지도 핀으로 고른 곳(지도 아래쪽 작은 카드).
  const [peekId, setPeekId] = useState<string | null>(null);
  // 고른 코스: "코스 전체 보기"(누를 때마다 n 이 늘어 다시 맞춤) · "크게 보기"(지도만 화면 가득, §15-23).
  const [courseFit, setCourseFit] = useState<{ id: string; n: number } | null>(null);
  const [big, setBig] = useState(false);
  // 동네를 바꾸면 그 동네 가까운 곳으로(그 동네가 내 위치보다 먼저).
  useEffect(() => {
    if (!hydrated) return;
    if (regionKey.current === null) { regionKey.current = region.key; return; }
    if (regionKey.current !== region.key) {
      regionKey.current = region.key;
      const timer = window.setTimeout(() => { setPreferRegion(true); setMode({ type: "near" }); setBase({ type: "near" }); setCourseFit(null); setNearN((n) => n + 1); }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [hydrated, region.key]);
  const bigBarRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const regionsRef = useRef<HTMLDivElement>(null);

  // 코스 선: 고른 곳 · 당겨 본 곳의 시·도 몫만 받는다(받은 시·도는 모아 둔다). 받으면 고른 코스 선·"코스 선" 층이 그려진다.
  const [courses, setCourses] = useState<Readonly<Record<string, PlaceLine>>>({});
  const sidoAsked = useRef(new Set<string>());
  const needLines = useCallback((sidos: Iterable<string>) => {
    for (const sido of sidos) {
      if (sidoAsked.current.has(sido)) continue;
      sidoAsked.current.add(sido);
      loadSidoLines(sido).then((lines) => setCourses((prev) => ({ ...prev, ...lines }))).catch(() => { sidoAsked.current.delete(sido); });
    }
  }, []);
  const courseOf = useCallback((id: string): PlaceLine | null => courses[id] ?? null, [courses]);
  const cardOf = useCallback((id: string): PlaceCardData | undefined => cards[id], [cards]);
  // 고른 코스 칸의 사진 · 안내: 고른 곳의 시·도 몫만 받는다(받은 시·도는 모아 둔다).
  const [panels, setPanels] = useState<Readonly<Record<string, PanelSido>>>({});
  const panelAsked = useRef(new Set<string>());
  const needPanel = useCallback((sidos: Iterable<string>) => {
    for (const sido of sidos) {
      if (panelAsked.current.has(sido)) continue;
      panelAsked.current.add(sido);
      loadSidoPanel(sido).then((panel) => { if (panel) setPanels((prev) => ({ ...prev, [sido]: panel })); }).catch(() => { panelAsked.current.delete(sido); });
    }
  }, []);
  // 자료로만 있는 곳: 받은 시·도 자료(공공 + OSM)와 받은 선 칸(15배율부터 화면 안 칸만).
  const [dataSidos, setDataSidos] = useState<Readonly<Record<string, DataSido>>>({});
  const dataAsked = useRef(new Set<string>());
  const needData = useCallback((sidos: Iterable<string>) => {
    for (const sido of sidos) {
      if (dataAsked.current.has(sido) || !DATA_INDEX[sido as SidoName]) continue;
      dataAsked.current.add(sido);
      loadDataSido(sido).then((got) => setDataSidos((prev) => ({ ...prev, [sido]: got }))).catch(() => { dataAsked.current.delete(sido); });
    }
  }, []);
  const [dataLines, setDataLines] = useState<Readonly<Record<string, DataLine>>>({});
  const cellAsked = useRef(new Set<string>());
  const needCells = useCallback((cells: Iterable<ReturnType<typeof dataCellOf>>) => {
    for (const cell of cells) {
      const key = `${cell.tier}:${cell.cell}`;
      if (cellAsked.current.has(key)) continue;
      cellAsked.current.add(key);
      loadDataLines(cell).then((got) => setDataLines((prev) => ({ ...prev, ...got }))).catch(() => { cellAsked.current.delete(key); });
    }
  }, []);
  const [tier, setTier] = useState<Tier>("all");
  const dataAll = useMemo(() => Object.values(dataSidos).flatMap((got) => got.places), [dataSidos]);
  const dataById = useMemo(() => new Map(dataAll.map((place) => [place.id, place])), [dataAll]);

  // 선이 있는 곳인데 그 시·도 선을 아직 받는 중이거나, 그 시·도 사진 · 안내를 받는 중이면 고른 곳 칸 대신 뼈대(코스 칸·사진이 늦게 바뀌지 않게).
  const lineWait = (place: Place) => (Boolean(cards[place.id]?.line) && !courses[place.id]) || !panels[place.sido];

  // 지도: 지금 자리(다시 찾기에 씀)와 "움직였나".
  const [mapState, setMapState] = useState<MapViewState | null>(null);
  const [moved, setMoved] = useState(false);
  const lastView = useRef<MapViewState | null>(null);
  // 누르는 순간 지도의 지금 자리를 읽는 길(멈춤 알림은 지도가 멈추고 조금 뒤에 온다).
  const mapApi = useRef<MapHandle>(null);
  const touched = useRef(false);
  const expectMove = useRef(true);
  // 주소의 ?c=&z=: 들어올 때 한 번 읽는다(공유한 지도 자리 → 그 지역으로 찾기).
  const [initialSearch] = useState(() => (typeof window === "undefined" ? "" : window.location.search));
  const urlView = useMemo(() => (hydrated ? parseViewQuery(initialSearch) : null), [hydrated, initialSearch]);
  const urlPending = useRef(true);

  // 철 따라 실내인 곳(겨울 비닐하우스 트랙)은 오늘 날짜로 종류를 정한다(서버 렌더는 자료 기준일).
  const today = useToday();
  const places = useMemo(() => placesOn(today), [today]);
  const sidoOf = useCallback((id: string) => { const data = dataById.get(id); return data ? [data.sido] : places.filter((place) => place.id === id).map((place) => place.sido); }, [places, dataById]);
  const rows = useMemo<Row[]>(() => places.map((place) => ({ place, km: distanceKm(origin, place) })), [places, origin]);
  const needle = squash(query);
  const searched = useMemo(() => (needle ? rows.filter(({ place }) => squash(`${place.name}${place.sido}${place.city}${place.kind}${kindFilter(place.kind).id}`).includes(needle)) : rows), [rows, needle]);
  // 길이 칩(한 번 달리는 거리 = 한 바퀴 또는 왕복). 실내(선 없음)는 길이 칩을 고르면 빠진다.
  const sized = useMemo(() => {
    if (!length && !loopOnly) return searched;
    return searched.filter(({ place }) => {
      const card = cardOf(place.id);
      if (!card?.band) return false;
      if (loopOnly && !card.len?.loop) return false;
      return length ? card.band === length : true;
    });
  }, [searched, length, loopOnly, cardOf]);
  // 종류까지 거른 것(지역은 아직 안 거름): 시·도 칩의 숫자와 지도 핀에 쓴다.
  const pool = useMemo(() => (kinds.length ? sized.filter(({ place }) => kinds.includes(kindFilter(place.kind).id)) : sized), [sized, kinds]);
  // 자료로만 있는 곳도 같은 거르기(검색 · 길이 · 한 바퀴 · 종류). 길이를 모르는 곳은 길이 칩을 고르면 빠진다.
  const dataRows = useMemo<DataRow[]>(() => dataAll.map((place) => ({ place, km: distanceKm(origin, place) })), [dataAll, origin]);
  const dataSized = useMemo(() => dataRows.filter(({ place }) => {
    if (needle && !squash(`${place.name}${place.sido}${place.city}${place.kind}${kindFilter(place.kind).id}`).includes(needle)) return false;
    if (loopOnly && !(place.loop && place.km)) return false;
    return length ? dataBand(place) === length : true;
  }), [dataRows, needle, loopOnly, length]);
  const dataPool = useMemo(() => (kinds.length ? dataSized.filter(({ place }) => kinds.includes(kindFilter(place.kind).id)) : dataSized), [dataSized, kinds]);
  // 목록 범위의 자료 시·도: 가까운 곳 = 기준점 20km 안에 걸치는 시·도, 이 지역 = 그 범위, 시·도 = 그 시·도, 전국 · 검색 = 전부.
  // 지도만 움직여서 받은 시·도는 지도 점에만 쓴다(목록은 다시 찾기 전까지 그대로).
  const scopeSidos = useMemo<readonly string[]>(() => {
    if (needle || mode.type === "korea") return DATA_SIDO;
    if (mode.type === "sido") return DATA_INDEX[mode.sido] ? [mode.sido] : [];
    if (mode.type === "area") return dataSidoIn(mode.bounds);
    return dataSidoIn(around(origin, NEAR_KM));
  }, [needle, mode, origin]);
  // 첫 그림이 뜬 뒤 쉬는 틈에 받는다(첫 화면에 싣지 않음).
  useEffect(() => {
    if (!hydrated || !scopeSidos.length) return;
    // 웹킷에는 requestIdleCallback 이 없다 → 잠깐 뒤에.
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(() => needData(scopeSidos), { timeout: 1500 }) : window.setTimeout(() => needData(scopeSidos), 300);
    return () => { if (idle) window.cancelIdleCallback(handle); else window.clearTimeout(handle); };
  }, [hydrated, scopeSidos, needData]);
  const dataPending = scopeSidos.some((sido) => !dataSidos[sido]);

  // 지금 목록의 범위(종류 거르기 전): 가까운 곳 · 이 지역 · 시·도 · 전국.
  const scopeOf = useCallback((list: readonly Row[]): Row[] => {
    const byKm = (a: Row, b: Row) => a.km - b.km || a.place.name.localeCompare(b.place.name, "ko");
    if (mode.type === "near") {
      const sorted = [...list].sort(byKm);
      const inside = sorted.filter((row) => row.km <= NEAR_KM);
      return inside.length >= NEAR_MIN ? inside : sorted.slice(0, NEAR_MIN);
    }
    if (mode.type === "sido") return list.filter(({ place }) => place.sido === mode.sido).sort(byKm);
    if (mode.type === "korea") return [...list].sort(byKm);
    const inside = list.filter(({ place }) => inBounds(place, mode.bounds));
    // 내 위치(기준점)가 그 지역 안이면 거기서, 아니면 지도 가운데에서 가까운 순.
    if (inBounds(origin, mode.bounds)) return inside.sort(byKm);
    const center = mode.center;
    return inside.map((row) => ({ ...row, d: distanceKm(center, row.place) })).sort((a, b) => a.d - b.d).map(({ d: _d, ...row }) => row); // eslint-disable-line @typescript-eslint/no-unused-vars
  }, [mode, origin]);
  // 검색어가 있으면 지역과 상관없이 전국에서 찾는다(가까운 순).
  const scoped = useMemo(() => (needle ? [...sized].sort((a, b) => a.km - b.km) : scopeOf(sized)), [needle, scopeOf, sized]);
  const list = useMemo(() => (kinds.length ? scoped.filter(({ place }) => kinds.includes(kindFilter(place.kind).id)) : scoped), [scoped, kinds]);
  // 자료 목록: 목록 범위 시·도에서 받은 것만, 범위 규칙은 검수 목록과 같게(가까운 곳은 20km 안만 — 모자라도 채우지 않음).
  const dataScoped = useMemo<DataRow[]>(() => {
    const inScope = new Set(scopeSidos);
    const rows = dataSized.filter(({ place }) => inScope.has(place.sido));
    const byKm = (a: DataRow, b: DataRow) => a.km - b.km || a.place.name.localeCompare(b.place.name, "ko");
    if (needle || mode.type === "korea") return rows.sort(byKm);
    if (mode.type === "near") return rows.filter((row) => row.km <= NEAR_KM).sort(byKm);
    if (mode.type === "sido") return rows.filter(({ place }) => place.sido === mode.sido).sort(byKm);
    const inside = rows.filter(({ place }) => inBounds(place, mode.bounds));
    if (inBounds(origin, mode.bounds)) return inside.sort(byKm);
    const center = mode.center;
    return inside.map((row) => ({ row, d: distanceKm(center, row.place) })).sort((a, b) => a.d - b.d).map(({ row }) => row);
  }, [dataSized, scopeSidos, needle, mode, origin]);
  const dataList = useMemo(() => (kinds.length ? dataScoped.filter(({ place }) => kinds.includes(kindFilter(place.kind).id)) : dataScoped), [dataScoped, kinds]);
  const kindOn = useCallback((kind: PlaceKind) => !kinds.length || kinds.includes(kindFilter(kind).id), [kinds]);
  /** 아직 받는 중인 시·도는 목록 파일(시·도별 수 · 종류 수)로 센다 — 길이 · 검색 거르기가 없을 때만(그 밖엔 받은 것만). */
  const indexCount = useCallback((sido: string) => {
    const entry = DATA_INDEX[sido as SidoName];
    if (!entry || needle || length || loopOnly) return 0;
    return Object.entries(entry.kinds).reduce((n, [kind, count]) => n + (kindOn(kind as PlaceKind) ? count ?? 0 : 0), 0);
  }, [needle, length, loopOnly, kindOn]);
  const dataCount = useMemo(() => {
    if (!dataPending || (mode.type !== "sido" && mode.type !== "korea") || needle) return dataList.length;
    return scopeSidos.reduce((n, sido) => n + (dataSidos[sido] ? dataList.filter(({ place }) => place.sido === sido).length : indexCount(sido)), 0);
  }, [dataPending, mode, needle, dataList, scopeSidos, dataSidos, indexCount]);
  // 등급 칩(전체 · 검수 · 자료): 목록은 검수한 코스 먼저, 그다음 자료.
  const withData = tier !== "checked";
  const withChecked = tier !== "data";
  const rowsShown = useMemo<(Row | DataRow)[]>(() => [...(withChecked ? list : []), ...(withData ? dataList : [])], [withChecked, withData, list, dataList]);
  const total = (withChecked ? list.length : 0) + (withData ? dataCount : 0);
  const tiersOn = dataCount > 0 || tier !== "all";
  const shown = rowsShown.slice(0, limit);
  const perSido = useMemo(() => {
    const counts = new Map<string, number>();
    if (withChecked) for (const { place } of pool) counts.set(place.sido, (counts.get(place.sido) ?? 0) + 1);
    if (withData) {
      for (const sido of DATA_SIDO) if (!dataSidos[sido]) counts.set(sido, (counts.get(sido) ?? 0) + indexCount(sido));
      for (const { place } of dataPool) counts.set(place.sido, (counts.get(place.sido) ?? 0) + 1);
    }
    return counts;
  }, [withChecked, withData, pool, dataPool, dataSidos, indexCount]);
  // 종류 칩의 숫자: 지금 목록 범위 안에서 칩마다 몇 곳인지(자료는 받는 중이면 목록 파일로).
  const perKind = useMemo(() => {
    const counts = new Map<KindFilterId, number>();
    const add = (kind: PlaceKind, n = 1) => { const id = kindFilter(kind).id; counts.set(id, (counts.get(id) ?? 0) + n); };
    if (withChecked) for (const { place } of scoped) add(place.kind);
    if (withData) {
      for (const { place } of dataScoped) add(place.kind);
      if (!needle && !length && !loopOnly && (mode.type === "sido" || mode.type === "korea")) {
        for (const sido of scopeSidos) if (!dataSidos[sido]) for (const [kind, n] of Object.entries(DATA_INDEX[sido as SidoName]?.kinds ?? {})) add(kind as PlaceKind, n ?? 0);
      }
    }
    return counts;
  }, [withChecked, withData, scoped, dataScoped, needle, length, loopOnly, mode, scopeSidos, dataSidos]);
  const selected = withChecked ? pool.find(({ place }) => place.id === selectedId) ?? null : null;
  const peek = peekId && withChecked ? pool.find(({ place }) => place.id === peekId) ?? null : null;
  const selectedData = selectedId && withData ? dataPool.find(({ place }) => place.id === selectedId) ?? null : null;
  const peekData = peekId && withData ? dataPool.find(({ place }) => place.id === peekId) ?? null : null;
  const sourceOf = useCallback((place: DataPlace) => dataSourceLine(place, dataSidos[place.sido]?.sources ?? { public: {}, osm: {} }), [dataSidos]);
  // 검수한 곳 200m 안의 자료(그 카드의 "다른 자료" 줄).
  const othersOf = useCallback((place: Place) => {
    const got = dataSidos[place.sido];
    return (got?.attach[place.id] ?? []).map((item) => ({ ...item, source: dataSourceLine(item, got!.sources) }));
  }, [dataSidos]);

  // 지도에는 거른 장소 전부(배율에 맞춰 시·도 동그라미·묶음·핀). 핀 색·그림 = 종류 칩 색·그림.
  // 자료로만 있는 곳은 그림 없는 작은 점(같은 종류 색), 이름표는 검수한 곳 다음.
  const pins = useMemo<MapPin[]>(() => [
    ...(withChecked ? pool.map(({ place }) => ({
      id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, group: place.sido, rank: cardOf(place.id)?.line ? 1 : 0,
      color: KIND_COLOR[kindIconOf(place.kind)], glyph: KIND_GLYPH[kindIconOf(place.kind)], amenities: cardOf(place.id)?.amen,
    })) : []),
    ...(withData ? dataPool.map(({ place }) => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, group: place.sido, rank: -1, color: KIND_COLOR[kindIconOf(place.kind)] })) : []),
  ], [withChecked, withData, pool, dataPool, cardOf]);
  // 장소 선은 공식 달리는 차례가 없어 direction 을 넣지 않는다(선만, 화살표 없음 — data/place-lines.ts). 자료 선은 옅게(faint, 조각마다 "<id>~n").
  const lines = useMemo<MapLine[]>(() => [
    ...(withChecked ? pool.flatMap(({ place }) => { const course = courses[place.id]; return course ? [{ id: place.id, path: course.path, credit: LINE_CREDIT[course.origin] }] : []; }) : []),
    ...(withData ? dataPool.flatMap(({ place }) => {
      const line = place.line ? dataLines[place.id] : undefined;
      return line ? [line.path, ...(line.pieces ?? [])].map((path, n) => ({ id: n ? `${place.id}~${n}` : place.id, path, credit: DATA_LINE_CREDIT[place.tier], faint: true })) : [];
    }) : []),
  ], [withChecked, withData, pool, dataPool, courses, dataLines]);

  const filtered = Boolean(needle) || kinds.length > 0 || Boolean(length) || loopOnly;
  /** 자료 카드를 고르면 그 선 칸을, 검수한 곳을 고르면 그 시·도 자료("다른 자료")를 받는다. */
  const needFor = useCallback((id: string) => {
    const data = dataById.get(id);
    if (data) { if (data.line) needCells([dataCellOf(data)]); return; }
    needLines(sidoOf(id));
    needPanel(sidoOf(id));
    needData(sidoOf(id));
  }, [dataById, needCells, needLines, needPanel, needData, sidoOf]);
  const clearFilters = () => { setQuery(""); setKinds([]); setLength(null); setLoopOnly(false); };
  const chooseScope = useCallback((next: SidoName | "전국") => {
    const scope: Base = next === "전국" ? { type: "korea" } : { type: "sido", sido: next };
    setMode(scope);
    setBase(scope);
    setNearN((n) => n + 1);
    setLimit(PAGE); setSelectedId(null); setPeekId(null); setCourseFit(null);
    // 휴대폰에서는 지도가 쪽 위에 있으니 지역을 바꾸면 위로 올라가 지도부터 보이게 한다.
    if (!window.matchMedia("(min-width: 768px)").matches) window.scrollTo({ top: 0 });
  }, []);
  const goNear = useCallback((locate: boolean) => {
    if (locate) { setPreferRegion(false); locateHere(true); }
    setMode({ type: "near" });
    setBase({ type: "near" });
    setNearN((n) => n + 1);
    setLimit(PAGE); setSelectedId(null); setPeekId(null); setCourseFit(null);
  }, []);
  const toggleKind = (kind: KindFilterId) => { setKinds((prev) => (prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind])); setLimit(PAGE); };

  // 이 지역에서 다시 찾기: 지금 지도 안 코스로 목록을 바꾼다.
  // 옮긴 직후 눌러도 그 전 자리가 아니라 지금 보이는 자리로 찾는다.
  const searchHere = useCallback(() => {
    const area = searchAreaOf(mapApi.current?.view(), mapState);
    if (!area) return;
    setMode({ type: "area", bounds: area.bounds, center: { lat: area.view.lat, lng: area.view.lng } });
    lastView.current = area;
    setMoved(false);
    setLimit(PAGE); setSelectedId(null); setPeekId(null);
  }, [mapState]);

  const selectFromMap = useCallback((id: string) => {
    needFor(id);
    expectMove.current = true;
    setSelectedId(id);
    if (!window.matchMedia("(min-width: 768px)").matches) { setPeekId(id); return; }
    // 지도에서 고르면 목록의 그 카드가 보이게(목록에 있으면).
    requestAnimationFrame(() => cardRefs.current.get(id)?.scrollIntoView({ block: "nearest" }));
  }, [needFor]);
  const selectFromList = (id: string, on: boolean) => {
    needFor(id);
    expectMove.current = true;
    setPeekId(null);
    setSelectedId(on ? null : id);
    // 넓은 화면: 고르면 그 코스가 지도에 다 보이게.
    const card = cardOf(id);
    if (!on && wide && (card?.line || card?.indoor || dataById.get(id)?.line)) setCourseFit((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));
  };

  // 지도 자리. key 가 바뀔 때만 지도가 옮겨 간다(다시 찾기·거르기는 지도를 옮기지 않는다: 지도는 목록 범위(mode)가 아니라 base 를 따른다).
  const frame = useMemo<MapFrame>(() => {
    if (mode.type === "area" && mode.fit) return { key: `area:${nearN}`, bounds: mode.bounds };
    const dataLine = courseFit ? dataLines[courseFit.id] : undefined;
    const fitPath = courseFit ? courseOf(courseFit.id)?.path ?? (dataLine ? [dataLine.path, ...(dataLine.pieces ?? [])].flat() : null) : null;
    if (courseFit && fitPath) return { key: `course:${courseFit.id}:${courseFit.n}`, bounds: boundsOf(fitPath.map(([lat, lng]) => ({ lat, lng })), 0.0015) ?? undefined, maxZoom: 17 };
    // 선이 있는 코스인데 아직 선을 받는 중이면 그 자리로 먼저(받으면 key 가 바뀌어 코스 전체로 맞춘다).
    const waiting = courseFit && !fitPath && (cardOf(courseFit.id)?.line || dataById.get(courseFit.id)?.line);
    const indoor = courseFit ? places.find((place) => place.id === courseFit.id) ?? dataById.get(courseFit.id) : undefined;
    if (courseFit && indoor) return { key: `course:${courseFit.id}:${courseFit.n}${waiting ? ":wait" : ""}`, view: { lat: indoor.lat, lng: indoor.lng, zoom: waiting ? 15 : 17 } };
    if (base.type === "korea") return { key: `korea:${nearN}`, korea: true };
    if (base.type === "sido") return { key: `sido:${base.sido}:${nearN}`, bounds: boundsOf(places.filter((place) => place.sido === base.sido)) ?? undefined, maxZoom: 13 };
    // 가까운 곳: 공유 주소로 들어왔으면 그 자리, 아니면 기준점 + 가까운 코스 몇 곳이 보이게(배율 11~14).
    if (urlView && nearN === 0) return { key: "url", view: urlView };
    const start: MapFrame = { key: "start", view: { lat: SEOUL.lat, lng: SEOUL.lng, zoom: 12 } };
    if (!hydrated) return start;
    // 위치를 묻는 동안은 서울에 머문다(답이 오면 그때 한 번 옮긴다).
    if (here.status === "asking" && !preferRegion && !regionOn) return start;
    const near = rows.slice().sort((a, b) => a.km - b.km).slice(0, 6).map((row) => row.place);
    return { key: `near:${origin.lat},${origin.lng}:${nearN}`, bounds: boundsOf([origin, ...near], 0.004) ?? undefined, maxZoom: 14 };
  }, [courseFit, courseOf, cardOf, dataLines, dataById, places, mode, base, nearN, urlView, hydrated, here.status, preferRegion, regionOn, rows, origin]);
  useEffect(() => { expectMove.current = true; }, [frame.key]);

  // 지도가 멈추면: 주소에 자리 저장, 사람이 옮겼으면 "이 지역에서 다시 찾기".
  // 내 위치(현재 위치)를 기준으로 맞춘 지도(가까운 곳 + 내 위치)는 가운데가 내 위치 근처라 주소에 적지 않고 지운다 — 위치는 이 브라우저 안에만(복사·공유한 주소에 안 실림).
  // 장소·시·도·전국·코스·공유 주소로 맞춘 지도는 공개 자료 자리라 그대로 적는다.
  const viewFromMe = useMe && frame.key.startsWith("near:");
  const urlTimer = useRef(0);
  const dataTimer = useRef(0);
  const onMapView = useCallback((next: MapViewState) => {
    setMapState(next);
    // 코스 선이 보이는 배율 가까이(14~)면 화면 안 장소들의 시·도 선을 받아 둔다.
    if (next.view.zoom >= 14) needLines(new Set(places.filter((place) => inBounds(place, next.bounds)).map((place) => place.sido)));
    // 자료: 묶음 배율(9~)부터 화면에 걸치는 시·도 점, 15배율부터 화면 안 선 칸(잠깐 멈춘 뒤 — 끄는 동안 받지 않게).
    window.clearTimeout(dataTimer.current);
    dataTimer.current = window.setTimeout(() => {
      if (next.view.zoom >= 9) needData(dataSidoIn(next.bounds));
      if (next.view.zoom >= 15) needCells(dataCellsIn(next.bounds));
    }, 600);
    window.clearTimeout(urlTimer.current);
    urlTimer.current = window.setTimeout(() => {
      const url = `${window.location.pathname}${viewFromMe ? "" : `?${viewQuery(next.view)}`}${window.location.hash}`;
      if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, "", url);
    }, 250);
    if (frame.key === "url" && urlPending.current) {
      // 공유 주소로 들어오면 그 지도 안 코스로 바로 찾는다.
      urlPending.current = false;
      expectMove.current = false;
      lastView.current = next;
      setMode({ type: "area", bounds: next.bounds, center: { lat: next.view.lat, lng: next.view.lng } });
      return;
    }
    if (expectMove.current || !lastView.current) {
      // 처음 멈춤이라도 그사이 사람이 지도를 만졌으면(자리 알림보다 손이 빨랐으면) 사람이 옮긴 것.
      const byHand = !expectMove.current && touched.current;
      expectMove.current = false;
      touched.current = false;
      lastView.current = next;
      setMoved(byHand);
      return;
    }
    if (movedFrom(lastView.current, next)) setMoved(true);
  }, [frame.key, needLines, needData, needCells, places, viewFromMe]);
  useEffect(() => () => { window.clearTimeout(urlTimer.current); window.clearTimeout(dataTimer.current); }, []);
  // 사람이 지도를 만지면(끌기·휠·지도 글쇠) 그다음 멈춤은 사람이 옮긴 것: 지도가 스스로 옮겨 간 뒤 멈추기 전에 바로 만져도 "다시 찾기"가 나온다.
  const userMoves = useCallback(() => {
    expectMove.current = false;
    if (lastView.current) return;
    if (mapState) lastView.current = mapState;
    else touched.current = true;
  }, [mapState]);
  const userKeys = useCallback((event: React.KeyboardEvent) => {
    if (/^(Arrow|\+|-|=|PageUp|PageDown)/.test(event.key)) userMoves();
  }, [userMoves]);

  // 고른 지역 칩이 가로로 넘쳐 안 보이면 그 칩까지만 옆으로 민다(쪽은 움직이지 않는다).
  const scopeKey = mode.type === "sido" ? mode.sido : mode.type;
  useEffect(() => {
    const strip = regionsRef.current;
    const chip = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !chip) return;
    const left = chip.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + chip.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = Math.max(0, left - 16);
  }, [scopeKey]);

  // 결과 0개: 가장 많이 늘리는 것 하나를 버튼으로(지역이면 지도를 넓혀 다시 찾기).
  const widen = (() => {
    if (total) return null;
    if (tier !== "all") return { label: "전체 보기", run: () => setTier("all") };
    if (kinds.length && (scoped.length || dataScoped.length)) return { label: "종류 거르기 빼기", run: () => setKinds([]) };
    if (mode.type === "area") {
      const bounds = grow(mode.bounds, 3);
      return { label: "범위 넓히기", run: () => { setMode({ type: "area", bounds, center: mode.center, fit: true }); setCourseFit(null); setNearN((n) => n + 1); setMoved(false); } };
    }
    if (filtered) return { label: "거르기 지우기", run: clearFilters };
    return { label: "전국 보기", run: () => chooseScope("전국") };
  })();

  const korea = mode.type === "korea";
  const open = Boolean(selected || selectedData) && wide;
  const scopeLabel = needle ? "전국 검색" : mode.type === "near" ? `${originName} 근처` : mode.type === "area" ? "이 지역" : mode.type === "sido" ? mode.sido : "전국";
  const mapLabel = `러닝 코스 지도. 목록 ${total}곳. 휠로 확대, 끌어서 이동`;
  // 지도 가장자리를 덮는 것(고른 코스 칸 · 다시 찾기 알약 · 휴대폰 작은 카드) 만큼 비워 둔다(px).
  const mapPadding = useMemo(() => {
    if (!wide) return { top: 56, bottom: peekId ? 150 : 24 };
    if (desk) return { top: 64, right: open ? 392 : 0, bottom: 24 };
    return { top: 64, bottom: open ? 300 : 24 };
  }, [wide, desk, open, peekId]);

  const fitCourse = useCallback((id: string) => setCourseFit((prev) => ({ id, n: (prev?.n ?? 0) + 1 })), []);
  // 크게 보기: 선이 있는 곳은 코스, 실내 트랙은 건물 위치(같은 막대).
  const bigCard = selected && big ? cardOf(selected.place.id) : undefined;
  const bigCourse = bigCard && (bigCard.len || bigCard.indoor) ? bigCard : null;
  const closeBig = useCallback(() => {
    setBig(false);
    requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); document.querySelector<HTMLElement>(".pl-course-big")?.focus(); });
  }, []);
  // 크게 보기: 쪽 스크롤 멈춤, 네이버 지도에 새 크기 알림, 처음 초점은 닫기. Esc 로 닫고 초점은 지도·막대 안에서만 돈다.
  useEffect(() => {
    if (!big) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); bigBarRef.current?.querySelector<HTMLElement>(".pl-big-close")?.focus(); });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeBig(); return; }
      if (event.key !== "Tab") return;
      const box = document.querySelector<HTMLElement>(".pl-map");
      if (!box) return;
      const items = [...box.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')].filter((node) => node.offsetParent !== null && !node.closest(".pl-panel"));
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (!box.contains(document.activeElement)) { event.preventDefault(); first.focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { root.style.overflow = before; window.removeEventListener("keydown", onKey, true); };
  }, [big, closeBig]);

  // 위 줄의 위치 글.
  const where = (() => {
    if (useMe && me) return { on: true, text: <><b>내 위치</b><span>· {nearestCity(me).label} 근처</span></> };
    if (here.status === "asking" && !preferRegion) return { on: false, text: <span>내 위치 찾는 중…</span> };
    // 위 알약과 같은 말: 현재 위치로 찾은 동네면 "현재 위치 · 구로구 기준"(켜져 있는데 "켜기"만 보이던 것, 12/9 점검).
    if (regionOn && located) return { on: true, text: <><b>현재 위치</b><span>· {region.label} 기준</span></> };
    if (regionOn) return { on: false, text: <><b>{region.label}</b><span>기준</span></> };
    return { on: false, text: <><b>서울</b><span>기준</span><span className="pl-where-more">· 위치를 켜면 가까운 코스부터</span></> };
  })();
  const canLocate = here.status !== "unsupported";
  // 자료 카드(가벼운 카드): 검수 카드와 같은 틀 — 종류 그림 · 이름 · 종류 · 지역 · 길이(알 때만) · "검수 전", 사진 · 한 줄 설명 없음.
  const dataItem = ({ place, km }: DataRow) => {
    const on = place.id === selectedId;
    return (
      <li key={place.id} className="pl-item" data-tier="data" data-on={on || undefined} ref={(node) => { if (node) cardRefs.current.set(place.id, node); else cardRefs.current.delete(place.id); }}>
        <button type="button" className="pl-card" aria-pressed={on} onClick={() => selectFromList(place.id, on)} onPointerEnter={() => void loadDataPanel()}>
          <PlaceThumb place={place} thumb={undefined} />
          <span className="pl-card-main">
            <b className="pl-card-name">{place.name}</b>
            <span className="pl-card-meta"><KindLabel kind={place.kind} /><span>{placeArea(place)}</span></span>
            <span className="pl-card-len">{place.km ? <CourseLenText len={{ km: place.km, loop: Boolean(place.loop) }} /> : null}<span className="pl-tag" data-tier="data">검수 전</span></span>
          </span>
          {showKm && <span className="pl-km"><b className="num">{units.km(km).value}</b>{units.km(km).unit}</span>}
        </button>
        {on && !wide && <Suspense fallback={<DetailSkeleton variant="inline" />}><DataDetail place={place} source={sourceOf(place)} km={showKm ? km : null} onClose={() => setSelectedId(null)} variant="inline" /></Suspense>}
      </li>
    );
  };
  const slug = (place: Place) => sidoByName(place.sido)?.slug;

  return (
    <div className="pl" data-scope={korea ? "korea" : "region"} data-open={open || undefined} data-big={bigCourse ? "" : undefined} data-mode={mode.type}>
      <header className="pl-band">
        <div className="pl-head">
          <h1 id="page-title">러닝 코스</h1>
          <div className="pl-where-row">
            <div className="pl-where" data-on={where.on || undefined} role="status">
              <span className="pl-where-dot" aria-hidden="true" />
              {where.text}
            </div>
            {canLocate && !useMe && <button type="button" className="pl-locate" onClick={() => goNear(true)}><IconPin size={16} />{regionOn && located ? "내 자리 기준" : "내 위치 켜기"}</button>}
            {useMe && mode.type !== "near" && <button type="button" className="pl-locate" onClick={() => goNear(false)}><IconPin size={16} />내 위치 근처로</button>}
          </div>
          <div className="pl-head-actions">
            <OverlayButton overlay="region" className="ui-btn ui-btn--secondary pl-head-btn">{regionOn ? "동네 바꾸기" : "동네 고르기"}</OverlayButton>
          </div>
        </div>
        <div className="pl-regions" role="group" aria-label="지역 바로가기" ref={regionsRef}>
          <button type="button" className="pl-region" aria-pressed={korea} onClick={() => chooseScope("전국")}>
            <b>전국</b><span className="num">{pool.length}</span>
          </button>
          {SIDO.map((sido) => {
            const count = perSido.get(sido.name) ?? 0;
            return (
              <button key={sido.name} type="button" className="pl-region" data-zero={count ? undefined : true} aria-pressed={mode.type === "sido" && mode.sido === sido.name} onClick={() => chooseScope(sido.name)}>
                <b>{sido.name}</b><span className="num">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="pl-body">
        <section className="pl-pane" aria-label="코스 목록">
          <div className="pl-tools">
            <div className="ui-search">
              <IconSearch size={18} />
              <input className="ui-input" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE); }} placeholder="코스·동네 검색" aria-label="코스·동네 검색" enterKeyHint="search" autoComplete="off" />
            </div>
            <div className="pl-kinds" role="group" aria-label="종류">
              {/* 지금 범위에 0곳인 종류는 숨긴다(눌러 둔 칩은 남김 — 12/9 점검 "바다 0·실내 0"). */}
              {KIND_FILTERS.filter((filter) => (perKind.get(filter.id) ?? 0) > 0 || kinds.includes(filter.id)).map((filter) => (
                <FilterChip key={filter.id} pressed={kinds.includes(filter.id)} onClick={() => toggleKind(filter.id)}>
                  <KindIcon kind={filter.icon} size={18} />{filter.id}<span className="pl-n">{perKind.get(filter.id) ?? 0}</span>
                </FilterChip>
              ))}
            </div>
            <div className="pl-lengths" role="group" aria-label="코스 길이">
              {lengths.map((item) => (
                <FilterChip key={item.id} pressed={length === item.id} onClick={() => { setLength((prev) => (prev === item.id ? null : item.id)); setLimit(PAGE); }}>{item.label}</FilterChip>
              ))}
              <FilterChip pressed={loopOnly} onClick={() => { setLoopOnly((value) => !value); setLimit(PAGE); }}>한 바퀴 코스</FilterChip>
              {filtered && <button type="button" className="pl-clear" onClick={clearFilters}><IconClose size={15} />거르기 지우기</button>}
            </div>
            {/* 두 등급(v2 6+7 2차): 전체 · 검수한 코스 · 자료로만 있는 곳. 자료가 없는 범위에서는 숨김(0개 칩 숨김). */}
            {tiersOn && (
              <div className="pl-tiers" role="group" aria-label="검수 등급">
                {TIERS.map((item) => {
                  const n = item.id === "all" ? list.length + dataCount : item.id === "checked" ? list.length : dataCount;
                  return (
                    <FilterChip key={item.id} pressed={tier === item.id} onClick={() => { setTier(item.id); setLimit(PAGE); setSelectedId(null); setPeekId(null); }}>
                      {item.label}<span className="pl-n">{n}</span>
                    </FilterChip>
                  );
                })}
              </div>
            )}
            <p className="pl-count" role="status">
              <b className="pl-count-scope">{scopeLabel}</b> <b className="num">{total}</b>곳<span>{showKm || mode.type === "area" ? " · 가까운 순" : ""}</span>
            </p>
          </div>

          <div className="pl-scroll">
            {total ? (
              <ul className="pl-list" onPointerEnter={() => void loadPanel()} onTouchStartCapture={() => void loadPanel()} onFocusCapture={() => void loadPanel()}>
                {shown.map((row) => {
                  if (isDataRow(row)) return dataItem(row);
                  const { place, km } = row;
                  const on = place.id === selectedId;
                  return (
                    <li key={place.id} className="pl-item" data-on={on || undefined} ref={(node) => { if (node) cardRefs.current.set(place.id, node); else cardRefs.current.delete(place.id); }}>
                      <button type="button" className="pl-card" aria-pressed={on} onClick={() => selectFromList(place.id, on)}>
                        <PlaceThumb place={place} thumb={cardOf(place.id)?.thumb} />
                        <span className="pl-card-main">
                          <b className="pl-card-name">{place.name}</b>
                          <span className="pl-card-meta"><KindLabel kind={place.kind} /><span>{placeArea(place)}</span></span>
                          <span className="pl-card-len"><LengthLine len={cardOf(place.id)?.len ?? null} kind={place.kind} />{tiersOn && <span className="pl-tag" data-tier="checked">검수</span>}</span>
                          <span className="pl-card-say">{cardOf(place.id)?.say}</span>
                        </span>
                        {showKm && <span className="pl-km"><b className="num">{units.km(km).value}</b>{units.km(km).unit}</span>}
                      </button>
                      {on && !wide && (lineWait(place) ? <DetailSkeleton variant="inline" /> : <Suspense fallback={<DetailSkeleton variant="inline" />}><PlaceDetail place={place} line={courseOf(place.id)} indoor={cardOf(place.id)?.indoor ?? null} panel={panels[place.sido].places[place.id] ?? null} meta={panels[place.sido].meta} others={othersOf(place)} km={showKm ? km : null} onClose={() => setSelectedId(null)} variant="inline" /></Suspense>)}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<IconPlaces size={28} />} title={mode.type === "area" ? "이 지역엔 아직 코스가 없어요" : "조건 하나를 빼 볼까요?"} action={widen && <Button onClick={widen.run}>{widen.label}</Button>}>
                {scopeLabel} · {query.trim() ? `‘${query.trim()}’ · ` : ""}맞는 곳 없음
              </EmptyState>
            )}
            {rowsShown.length > shown.length && (
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--block pl-more" onClick={() => setLimit((value) => value + PAGE)}>
                <span>가까운 코스 {Math.min(PAGE, rowsShown.length - shown.length)}곳 더 보기</span>
              </button>
            )}
            {/* 그린 지도(네이버 지도를 못 불러올 때)만: 휴대폰은 지도 안 출처 글이 지도를 가려 목록 아래로 옮긴다(네이버 지도면 숨김). */}
            <p className="pl-note pl-credit" id="map-credit">{courseCredit} · {KOREA_MAP_CREDIT}</p>
          </div>
        </section>

        <section className="pl-map" onPointerDownCapture={userMoves} onWheelCapture={userMoves} onKeyDownCapture={userKeys} aria-label={bigCourse ? `${selected!.place.name} 코스 크게 보기` : "지도"} role={bigCourse ? "dialog" : undefined} aria-modal={bigCourse ? true : undefined}>
          <WebMap pins={pins} selectedId={selected?.place.id ?? selectedData?.place.id ?? null} onSelect={selectFromMap} sido={mode.type === "sido" ? mode.sido : null} names padding={mapPadding} label={mapLabel} lod wheel="direct" layers frame={frame} onView={onMapView} onHome={() => chooseScope("전국")} lines={lines} bold me={me} ref={mapApi} />
          <a className="pl-credit-link" href="#map-credit">지도 출처</a>
          {moved && !bigCourse && (
            <button type="button" className="pl-research" onClick={searchHere}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2-4.9M19 4v4h-4" /></svg>이 지역에서 다시 찾기
            </button>
          )}
          {peekData && !wide && (
            <article className="pl-peek" data-tier="data" aria-label={`${peekData.place.name} 고른 곳`}>
              <div className="pl-peek-row">
                <PlaceThumb place={peekData.place} thumb={undefined} />
                <span className="pl-card-main">
                  <b className="pl-card-name">{peekData.place.name}</b>
                  <span className="pl-card-meta"><KindLabel kind={peekData.place.kind} /><span>{peekData.place.city}</span>{showKm && <span><b className="num">{units.km(peekData.km).value}</b>{units.km(peekData.km).unit}</span>}</span>
                  <span className="pl-card-len">{peekData.place.km ? <CourseLenText len={{ km: peekData.place.km, loop: Boolean(peekData.place.loop) }} /> : null}<span className="pl-tag" data-tier="data">검수 전</span></span>
                </span>
                <button type="button" className="pl-peek-close" onClick={() => { setPeekId(null); setSelectedId(null); }} aria-label="고른 곳 닫기"><IconClose size={18} /></button>
              </div>
              <div className="pl-peek-actions">
                <A className="ui-btn ui-btn--primary" href={naverRouteUrl(peekData.place)}><IconRoute size={17} />길찾기</A>
              </div>
            </article>
          )}
          {peek && !wide && (
            <article className="pl-peek" aria-label={`${peek.place.name} 고른 코스`}>
              <div className="pl-peek-row">
                <PlaceThumb place={peek.place} thumb={cardOf(peek.place.id)?.thumb} />
                <span className="pl-card-main">
                  <b className="pl-card-name">{peek.place.name}</b>
                  <span className="pl-card-meta"><KindLabel kind={peek.place.kind} /><span>{peek.place.city}</span>{showKm && <span><b className="num">{units.km(peek.km).value}</b>{units.km(peek.km).unit}</span>}</span>
                  <span className="pl-card-len"><LengthLine len={cardOf(peek.place.id)?.len ?? null} kind={peek.place.kind} /></span>
                </span>
                <button type="button" className="pl-peek-close" onClick={() => { setPeekId(null); setSelectedId(null); }} aria-label="고른 코스 닫기"><IconClose size={18} /></button>
              </div>
              <div className="pl-peek-actions">
                {slug(peek.place) && <A className="ui-btn ui-btn--secondary" href={`/places/${slug(peek.place)}/${peek.place.id}/`}>자세히<IconArrowRight size={15} /></A>}
                <A className="ui-btn ui-btn--primary" href={naverRouteUrl(peek.place)}><IconRoute size={17} />길찾기</A>
              </div>
            </article>
          )}
          {selectedData && wide && (
            <Suspense fallback={<DetailSkeleton variant={desk ? "panel" : "sheet"} />}>
              <DataDetail key={selectedData.place.id} place={selectedData.place} source={sourceOf(selectedData.place)} km={showKm ? selectedData.km : null} onClose={() => setSelectedId(null)} variant={desk ? "panel" : "sheet"} onFitCourse={() => fitCourse(selectedData.place.id)} />
            </Suspense>
          )}
          {selected && wide && (lineWait(selected.place) ? <DetailSkeleton variant={desk ? "panel" : "sheet"} /> : (
            <Suspense fallback={<DetailSkeleton variant={desk ? "panel" : "sheet"} />}>
              <PlaceDetail key={selected.place.id} place={selected.place} line={courseOf(selected.place.id)} indoor={cardOf(selected.place.id)?.indoor ?? null} panel={panels[selected.place.sido].places[selected.place.id] ?? null} meta={panels[selected.place.sido].meta} others={othersOf(selected.place)} km={showKm ? selected.km : null} onClose={() => setSelectedId(null)} variant={desk ? "panel" : "sheet"} onFitCourse={() => fitCourse(selected.place.id)} onBig={() => { fitCourse(selected.place.id); setBig(true); }} />
            </Suspense>
          ))}
          {bigCourse && selected && (
            <div className="pl-bigbar" ref={bigBarRef}>
              <b>{selected.place.name}</b>
              <span className="pl-bigbar-km">{bigCourse.len ? `코스 ${courseLine(bigCourse.len, units.prefs.unit)}` : bigCourse.indoor}</span>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => fitCourse(selected.place.id)}>{bigCourse.len ? "코스 전체 보기" : "건물 위치 보기"}</button>
              <button type="button" className="ui-btn ui-btn--sm pl-big-close" onClick={closeBig}><IconClose size={16} />닫기<kbd>Esc</kbd></button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
