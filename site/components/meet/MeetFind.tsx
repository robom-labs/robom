"use client";
// 정모 찾기(⑲ 19-M1 · REVISION_v24 §62-5 나 · 62-14 ④ · 62-15 ⑩ · 9-6 "지금"): 가까운 순 + 거르기 6 + [내 페이스] · 목록 | 지도 · PC 목록과 지도 나란히.
// - 기준점 = useBasePoint()(lib/here — 지금 위치 · 동 가운데 · 시·군·구 가운데). 없으면 내 동네(가입 동네 · 예시 동네) 가운데.
// - 회원: 기준점 둘레 시·군·구 이름(30곳까지)으로 list_meetups_in → 거리 · 거르기는 이 기기 안. 서버에 그 함수가 없으면 지금 목록(listMeetups) 그대로.
// - 손님(로그인 창구가 붙은 빌드 · 로그인 안 함): 정모 내용 없이 시·군·구마다 이번 주 개수만 + [가입하고 보기](62-15 ⑩ · meetup_counts_in).
// - 미리 보기(로그인 창구 없는 빌드): 예시 정모로 같은 화면.
// 좌표 · 지도 범위는 서버로 보내지 않는다(서버엔 시·군·구 이름만).
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { buttonClass } from "@/components/ui";
import { openLogin } from "@/components/auth/LoginSheet";
import { useBasePoint, useHere, type BasePoint } from "@/lib/here";
import { setView as setRegionView } from "@/lib/region-store";
import { inBounds, type Bounds } from "@/lib/meet-map";
import { findRegion, distanceKm } from "@/data/regions";
import { meetPlace, whenOf, type Meet } from "@/data/meet-preview";
import type { Place } from "@/data/places";
import { readMe, subscribeMe, mePaces } from "@/lib/me-values";
import {
  DAY_OPTIONS, EMPTY_FILTER, FILTER_GROUPS, GROUP_LABEL, isWalkRun, PACE_OPTIONS, RADIUS_OPTIONS, RUN_OPTIONS, TIME_OPTIONS, WALKRUN_NAME,
  FIND_STORAGE_KEY, applyFilter, awayText, chipLabel, dateBlock, dateLine, filterCount, filterWords, groupOn, kstDate, paceMark, paceOptionOf, paceRange, parseFilter, regionsInBounds, regionsNear, regionChunks,
  runKmTag, saveFilter, sortItems, timeRange, toggleIn, widerRadius,
  type FilterGroup, type FindItem, type MeetDate, type MeetFilter, type PaceOption, type Sort,
} from "@/lib/meet-find";
import { countMeetupsIn, listMeetupsNear, type FoundMeetup, type RegionCount } from "@/lib/live/meet-find";
import { splitRegion, placeKindOf } from "@/lib/live/view";
import type { LiveDb } from "@/lib/live";
import { MeetMap, type MapBounds, type MeetMapItem } from "./MeetMap";
import { Sheet } from "./Sheet";
import { IcCheck, IcPin, IcPlus, IcRoute, IcUsers, naverDirectionsUrl } from "./parts";

export type FindMeet = Meet & { livePlace?: Place; startsAt?: string };
/** 목록 · 지도 한 줄. meet = 상세 · 참석에 그대로 넘기는 정모. */
export type FindRow = FindItem & { meet: FindMeet; title: string; placeName: string; hint: string | null; going: number; cap: number };

const IcList = ({ size = 16 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></svg>;
const IcMapFold = ({ size = 16 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z" /><path d="M9 4v14M15 6v14" /></svg>;
const IcDown = ({ size = 14 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
const IcReset = ({ size = 15 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" /></svg>;
const IcRuler = ({ size = 16 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M3 15h18v4H3zM7 15v2M11 15v2M15 15v2M19 15v2" /></svg>;
const IcLocate = ({ size = 22 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></svg>;
const IcFunnel = ({ size = 14 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>;

/** 정모 → 찾기 한 줄. 미리 보기 정모는 장소 안 자세한 자리(spot)가 "눈에 띄는 것". */
export function rowOf(meet: FindMeet, going: number, preview: boolean): FindRow {
  const place = meetPlace(meet);
  const diff = meet.diff ?? whenOf(meet).diff;
  const date: MeetDate = { month: meet.month, day: meet.day, weekday: meet.weekday, time: meet.time, diff };
  return {
    id: meet.id, date, lat: place.lat, lng: place.lng, paces: meet.paces, km: meet.km, beginner: meet.tags.includes("초보 환영"),
    meet, title: meet.title, placeName: place.name, hint: meet.hint ?? (preview ? meet.spot : null), going, cap: meet.cap,
  };
}

/** 서버 정모(list_meetups_in) → 화면 정모. 핀이 있으면 핀 자리 · 핀 이름이 장소. */
export function foundToMeet(found: FoundMeetup, now = new Date()): FindMeet {
  const date = kstDate(found.startsAt, now);
  const region = splitRegion(found.regionCode);
  const at = found.pin ? { lat: found.pin.lat, lng: found.pin.lon, name: found.pin.label } : found.place ? { lat: found.place.lat, lng: found.place.lon, name: found.place.name } : null;
  const center = findRegion(found.regionCode ?? "") ?? null;
  const livePlace: Place = { id: found.placeId || `pin-${found.id}`, name: at?.name ?? "정모 장소", kind: placeKindOf(found.place?.category ?? "park"), sido: region.sido, city: region.city, lat: at?.lat ?? center?.lat ?? 37.5665, lng: at?.lng ?? center?.lng ?? 126.978, course: null };
  const weekend = date.weekday === "토" || date.weekday === "일";
  return {
    id: found.id, title: found.title, month: date.month, day: date.day, weekday: date.weekday as Meet["weekday"], time: date.time, placeId: found.placeId,
    spot: found.hint ?? "", sido: region.sido, city: region.city, km: found.distanceM ? Math.round(found.distanceM / 100) / 10 : 0, paces: found.paceGroups,
    host: "", going: found.goingCount, cap: found.capacity, room: found.roomId ?? "",
    tags: [...(weekend ? (["주말"] as const) : []), ...(!weekend && Number(date.time.slice(0, 2)) >= 17 ? (["평일 저녁"] as const) : []), ...(found.beginnerWelcome ? (["초보 환영"] as const) : [])],
    recruiting: found.status === "recruiting", diff: date.diff, hint: found.hint, mine: found.mine, startsAt: found.startsAt,
    livePlace,
  };
}

/** 내 페이스(편한 페이스 가운데 · 초/km). 내 값에 기록이 없으면 null(칩 없음). */
function useMyPace(): number | null {
  return useSyncExternalStore(subscribeMe, () => { const set = mePaces(readMe()); return set ? Math.round((set.easy[0] + set.easy[1]) / 2) : null; }, () => null);
}
const noSubscribe = () => () => {};
const subscribeMinute = (onChange: () => void) => { const timer = setInterval(onChange, 60_000); return () => clearInterval(timer); };
/** 지난 거르기(이 기기 · 글 한 줄). 서버 렌더 · 첫 렌더는 null. */
function useStoredFilter(): string | null {
  return useSyncExternalStore(noSubscribe, () => { try { return localStorage.getItem(FIND_STORAGE_KEY); } catch { return null; } }, () => null);
}
/** 오늘 KST 분(1분마다). 서버 렌더 · 첫 렌더는 null(이미 시작한 정모를 빼지 않음). */
function useKstMinutes(): number | null {
  return useSyncExternalStore(subscribeMinute, () => kstMinutes(), () => null);
}

type Mode = "preview" | "member" | "guest";
type Stage = "peek" | "half" | "full";
const STAGES: readonly Stage[] = ["peek", "half", "full"];
/** "이 지역에서 다시 찾기"로 고른 지도 칸(이 기기 안) + 그 칸이 걸치는 시·군·구 이름(서버로 가는 건 이것뿐). */
type Area = { bounds: Bounds; codes: string[]; seq: number };

/** 오늘 KST 분(이미 시작한 오늘 정모를 핀 · 목록에서 뺄 때). */
const kstMinutes = (now = new Date()) => ((now.getUTCHours() + 9) % 24) * 60 + now.getUTCMinutes();
const minutesOf = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return (h || 0) * 60 + (m || 0); };

export function MeetFind({
  mode, meets, going, isJoined, db, homeKey, mine, onOpen, onCreate, canCreate,
}: {
  mode: Mode;
  /** 지금 가진 정모(미리 보기 · 회원의 옛 목록 · 방금 연 정모). 회원은 list_meetups_in 이 되면 그 결과가 앞섬. */
  meets: readonly FindMeet[];
  going: (meet: Meet) => number;
  isJoined: (meet: FindMeet) => boolean;
  db: LiveDb | null;
  /** 기준점이 없을 때 쓰는 내 동네 열쇠("서울 마포구"). */
  homeKey: string | null;
  /** /meet/?mine=1 — 내가 참석 · 연 정모만. */
  mine: boolean;
  onOpen: (meet: FindMeet) => void;
  onCreate: () => void;
  canCreate: boolean;
}) {
  const basePoint = useBasePoint();
  const here = useHere();
  const home = homeKey ? findRegion(homeKey) ?? null : null;
  const base: (BasePoint | (BasePoint & { level: "region" })) | null = basePoint ?? (home ? { lat: home.lat, lng: home.lng, level: "region", key: home.key } : null);
  const myPaceSec = useMyPace();
  const myPace: PaceOption | null = myPaceSec ? paceOptionOf(myPaceSec) : null;

  const storedFilter = useStoredFilter();
  const [chosenFilter, setFilterState] = useState<MeetFilter | null>(null);
  const filter = useMemo(() => chosenFilter ?? parseFilter(storedFilter), [chosenFilter, storedFilter]);
  const [sort, setSort] = useState<Sort>("near");
  const [view, setView] = useState<"list" | "map">("list");
  const [sheet, setSheet] = useState<FilterGroup | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** 반경 "전국"에서 0개 → [반경 넓히기] = 모든 시·군·구(회원). */
  const [wide, setWide] = useState(false);
  // ⑳ 20-M1: 지도 2판
  const [area, setArea] = useState<Area | null>(null);
  /** 사람이 지도를 옮긴 뒤의 칸(→ [이 지역에서 다시 찾기]). */
  const [moved, setMoved] = useState<Bounds | null>(null);
  /** 지금 지도 칸(시트 목록 · 개수 · 가장 가까운 정모). */
  const [shownArea, setShownArea] = useState<Bounds | null>(null);
  const [stage, setStage] = useState<Stage>("peek");
  /** 핀 · 묶음을 눌러 고른 정모들(시트 맨 위). */
  const [picked, setPicked] = useState<string[]>([]);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [fitSeq, setFitSeq] = useState(0);
  const [frozenFit, setFrozenFit] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const nowMin = useKstMinutes();

  const leaveArea = useCallback(() => { setArea(null); setMoved(null); setFrozenFit(null); }, []);
  const setFilter = useCallback((next: MeetFilter) => { setFilterState(next); saveFilter(next); }, []);
  /** 반경 칩을 고르면 "지도 안"에서 나와 기준점 둘레로. */
  const setFilterFromSheet = useCallback((next: MeetFilter, radiusPicked = false) => {
    if (area && radiusPicked) leaveArea();
    setFilter(next);
  }, [area, leaveArea, setFilter]);

  // 회원: 기준점 둘레(또는 다시 찾은 지도 칸) 시·군·구 이름 → list_meetups_in. 받은 정모는 모아 둔다(가장 가까운 정모 · 칸을 옮겨도 그대로).
  const [found, setFound] = useState<Map<string, FoundMeetup> | "missing" | null>(null);
  const fetchKey = mode === "member" && db ? (area ? `area|${area.seq}` : base ? `${base.key}|${filter.radius ?? "all"}|${wide ? "wide" : ""}` : "") : "";
  useEffect(() => {
    if (!fetchKey || !db) return;
    let alive = true;
    const codes = area ? area.codes : wide ? regionChunks().flat() : base ? regionsNear(base, filter.radius) : [];
    void listMeetupsNear(db, codes).then((result) => {
      if (!alive) return;
      if (result.ok) setFound((prev) => new Map([...(prev && prev !== "missing" ? prev : []), ...result.data.map((row) => [row.id, row] as const)]));
      else if (result.missing) setFound("missing");
    });
    return () => { alive = false; };
    // 기준점 좌표가 아니라 열쇠 · 반경 · 다시 찾은 칸이 바뀔 때만 다시 받는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  const all: FindRow[] = useMemo(() => {
    const preview = mode === "preview";
    const fromServer = found && found !== "missing" ? [...found.values()].filter((row) => row.status === "recruiting" || row.status === "confirmed").map((row) => foundToMeet(row)) : null;
    const merged = new Map<string, FindMeet>();
    for (const meet of fromServer ?? []) merged.set(meet.id, meet);
    for (const meet of meets) if (!merged.has(meet.id)) merged.set(meet.id, { ...meet });
    return [...merged.values()].map((meet) => rowOf(meet, going(meet), preview)).filter((row) => row.date.diff >= 0);
  }, [meets, found, going, mode]);
  /** 이미 시작한 오늘 정모 — 회원(서버 정모)의 찾기 목록 · 핀에서만 뺀다. 내 정모(참석 · 연 정모)는 오늘 것을 그대로 두고,
   *  미리 보기(예시 러너 이야기 · 날짜만 오늘로 밂)는 진짜 시각으로 거르지 않는다(어느 시각에 봐도 같은 예시). */
  const started = (row: FindRow) => mode === "member" && nowMin !== null && row.date.diff === 0 && minutesOf(row.date.time) < nowMin;

  const pool = mine ? all.filter((row) => isJoined(row.meet)) : all.filter((row) => !started(row));
  /** 반경을 뺀 거르기(지도 안 · 가장 가까운 정모). */
  const loose = mine ? pool : applyFilter(pool, { ...filter, radius: null }, base);
  const filtered = mine ? pool : area ? loose.filter((row) => inBounds(row, area.bounds)) : applyFilter(pool, filter, base);
  const rows = sortItems(filtered, base, mine ? "date" : sort);
  const count = filterCount(filter);
  const inView = (row: FindRow) => !shownArea || inBounds(row, shownArea);
  const rowIds = rows.map(({ item }) => item.id).join("|");
  const viewRows = useMemo(() => {
    const shown = rows.filter(({ item }) => inView(item));
    const first = shown.filter(({ item }) => picked.includes(item.id)).sort((a, b) => picked.indexOf(a.item.id) - picked.indexOf(b.item.id));
    return [...first, ...shown.filter(({ item }) => !picked.includes(item.id))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowIds, shownArea, picked]);
  const center = shownArea ? { lat: (shownArea.north + shownArea.south) / 2, lng: (shownArea.east + shownArea.west) / 2 } : base;
  const nearest = viewRows.length > 0 || !center ? null
    : loose.filter((row) => !inView(row)).map((row) => ({ row, km: distanceKm(center, row) })).sort((a, b) => a.km - b.km)[0] ?? null;

  const select = (row: FindRow, open: boolean) => {
    setSelectedId(row.id);
    if (open) onOpen(row.meet);
  };
  const reset = () => { setFilter(EMPTY_FILTER); setWide(false); leaveArea(); };
  const wider = () => {
    leaveArea();
    const next = widerRadius(filter.radius);
    if (next === "nation") setFilter({ ...filter, radius: null });
    else if (next !== null) setFilter({ ...filter, radius: next });
    else setWide(true);
  };
  const canWiden = filter.radius !== null || (mode === "member" && !wide);

  // 지도 핀은 보이는 정모가 바뀔 때만 다시(매번 새 배열이면 네이버 표지를 계속 다시 그림)
  const mapKey = rows.map(({ item }) => `${item.id}@${item.lat},${item.lng},${item.date.time},${item.date.diff}`).join("|");
  const mapItems: MeetMapItem[] = useMemo(() => rows.map(({ item }) => ({
    kind: "meet" as const, id: item.id, lat: item.lat, lng: item.lng, time: item.date.time, weekday: item.date.weekday, month: item.date.month, day: item.date.day, diff: item.date.diff,
    label: `${dateLine(item.date)} ${item.title}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [mapKey]);
  const liveFit = `${base?.key ?? ""}|${base ? `${base.lat},${base.lng}` : ""}|${JSON.stringify(filter)}|${wide}|${fitSeq}|${found ? 1 : 0}`;
  const fitKey = frozenFit ?? liveFit;

  const onPins = (ids: string[]) => {
    const row = rows.find((entry) => entry.item.id === ids[0])?.item;
    if (!row) return;
    setSelectedId(row.id);
    setPicked(ids);
    setStage((now) => (now === "peek" ? "half" : now));
    requestAnimationFrame(() => {
      // 시트(폰 · 태블릿)는 맨 위로, 옆 목록(PC)은 그 카드가 보이게.
      document.querySelector(".mf-sheet .mf-sheet-list")?.scrollTo({ top: 0 });
      if (window.matchMedia("(min-width: 1024px)").matches) document.getElementById(`mf-${row.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  };
  const onBounds = useCallback((bounds: MapBounds, byUser: boolean) => {
    const box: Bounds = { north: bounds.north, south: bounds.south, east: bounds.east, west: bounds.west };
    setShownArea(box);
    if (byUser) setMoved(box);
  }, []);
  const searchHere = () => {
    if (!moved) return;
    setFrozenFit(fitKey);
    setArea((prev) => ({ bounds: moved, codes: regionsInBounds(moved), seq: (prev?.seq ?? 0) + 1 }));
    setMoved(null);
    setPicked([]);
    setSelectedId(null);
  };
  const locateHere = async () => {
    setLocating(true);
    const result = await here.locate();
    setLocating(false);
    if (!result.ok) return;
    setRegionView("here");
    leaveArea();
    setPicked([]);
    setFitSeq((n) => n + 1);
  };
  const goNearest = (row: FindRow) => {
    leaveArea();
    if (filter.radius !== null && base && distanceKm(base, row) > filter.radius) setFilter({ ...filter, radius: null });
    setSelectedId(row.id);
    setPicked([row.id]);
    setStage("half");
  };

  const grab = useSheetDrag(stage, setStage);
  if (mode === "guest") return <GuestCounts db={db} base={base} />;

  const card = ({ item, km }: { item: FindRow; km: number | null }, inSheet = false) => {
    const block = dateBlock(item.date);
    const on = item.id === selectedId;
    const pace = paceRange(item.paces);
    const run = runKmTag(item.km);
    // 시트: 처음 누르면 그 핀으로(지도가 따라감) · 고른 카드를 한 번 더 누르면 상세. 목록: 바로 상세(지도도 따라감).
    const press = () => { if (inSheet && !on) { setSelectedId(item.id); return; } select(item, true); };
    return (
      <li key={item.id} id={inSheet ? undefined : `mf-${item.id}`} className="mf-card" data-id={item.id} data-on={on || undefined}
        onMouseEnter={inSheet ? undefined : () => setHoverId(item.id)} onMouseLeave={inSheet ? undefined : () => setHoverId(null)}>
        <button type="button" className="mf-main" aria-pressed={on} onClick={press}>
          <span className="mf-date" data-weekend={block.weekend || undefined} data-today={block.today || undefined}>
            <span className="mf-date-top nowrap">{block.top}</span>
            <span className="mf-date-time nowrap"><small>{block.word}</small><b className="num">{block.clock}</b></span>
          </span>
          <span className="mf-text">
            <span className="mf-title">{item.title}</span>
            <span className="mf-where">
              <IcPin size={14} />
              {km !== null && <b className="num nowrap">{awayText(km)}</b>}
              <span className="nowrap">{item.placeName}</span>
              {item.hint && <span className="mf-hint">{item.hint}</span>}
            </span>
            <span className="mf-tags">
              {pace && <span className="mf-tag mf-tag--pace num nowrap">{pace}</span>}
              {run && <span className="mf-tag mf-tag--run nowrap">{run}</span>}
              {item.beginner && <span className="mf-tag mf-tag--easy nowrap">초보</span>}
              {mode === "preview" && <span className="mf-tag mf-tag--sample nowrap">예시</span>}
            </span>
          </span>
        </button>
        <span className="mf-side">
          <span className="mf-going nowrap"><b className="num">{item.going}</b>/{item.cap}명</span>
          <a className="mf-way" href={naverDirectionsUrl({ name: item.placeName, lat: item.lat, lng: item.lng })} target="_blank" rel="noopener noreferrer" aria-label={`${item.title} 길찾기`}><IcRoute size={14} />길찾기</a>
        </span>
      </li>
    );
  };

  /** 지도 안 0개(63-1 다): 가장 가까운 정모 · 정모 열기. */
  const zero = (
    <div className="mf-empty mf-zero" data-copy="empty">
      <span className="mf-empty-ic" aria-hidden="true"><IcUsers size={26} /></span>
      <p>이 지도 안엔 없어요</p>
      <span className="mf-empty-acts">
        {nearest && <button type="button" className={buttonClass({ variant: "primary" })} onClick={() => goNearest(nearest.row)}><IcPin size={16} />가장 가까운 정모 <b className="num">{awayText(nearest.km)}</b></button>}
        {canCreate && <button type="button" className={buttonClass({ variant: nearest ? "secondary" : "primary" })} onClick={onCreate}><IcPlus size={16} />정모 열기</button>}
      </span>
    </div>
  );
  const empty = area ? zero : (
    <div className="mf-empty" data-copy="empty">
      <span className="mf-empty-ic" aria-hidden="true"><IcUsers size={26} /></span>
      <p>맞는 정모가 없어요</p>
      <span className="mf-empty-acts">
        {canWiden && <button type="button" className={buttonClass({})} onClick={wider}><IcRuler />반경 넓히기</button>}
        {canCreate && <button type="button" className={buttonClass({ variant: "primary" })} onClick={onCreate}><IcPlus size={16} />정모 열기</button>}
        {!canWiden && count > 0 && <button type="button" className={buttonClass({})} onClick={reset}><IcReset />처음대로</button>}
      </span>
    </div>
  );

  const sortButton = (
    <button type="button" className="mf-sort" onClick={() => setSort(sort === "near" ? "date" : "near")} aria-label={sort === "near" ? "가까운 순 · 날짜순으로 바꾸기" : "날짜순 · 가까운 순으로 바꾸기"}>
      <IcRuler size={15} />{sort === "near" ? "가까운 순" : "날짜순"}<IcDown />
    </button>
  );
  const list = (
    <section className="mf-list" aria-labelledby="mf-list-h">
      <div className="mf-listhead">
        <h2 id="mf-list-h">{mine ? "내 정모" : area ? "이 지도 안 정모" : "정모"} <b className="num">{rows.length}</b></h2>
        {!mine && base && sortButton}
      </div>
      {rows.length > 0 ? <ul className="mf-cards">{rows.map((row) => card(row))}</ul> : empty}
    </section>
  );

  // 폰 · 태블릿 지도 보기: 아래 시트 3단(한 줄 96px · 반 · 가득). PC 는 옆 목록이 그 일을 한다.
  const top = viewRows[0];
  const sheetLabel = !area && base?.level === "here" ? "내 위치 둘레 정모" : "이 지도 안 정모";
  const sheetBox = (
    <section className="mf-sheet" data-stage={viewRows.length === 0 && stage === "peek" ? "zero" : stage} aria-label={sheetLabel}>
      <div className="mf-sheet-head">
        <button type="button" className="mf-grab nowrap" aria-expanded={stage !== "peek"} {...grab}><i aria-hidden="true" />{sheetLabel} <b className="num">{viewRows.length}</b></button>
        {base && sortButton}
      </div>
      {stage === "peek" && top && (
        <button type="button" className="mf-peek" onClick={() => { setSelectedId(top.item.id); setStage("half"); }}>
          <span className="mf-peek-tag nowrap" data-weekend={dateBlock(top.item.date).weekend || undefined} data-today={dateBlock(top.item.date).today || undefined}>{dateLine(top.item.date)}</span>
          <b className="mf-peek-title">{top.item.title}</b>
          {top.km !== null && <span className="mf-peek-km num nowrap"><IcPin size={13} />{awayText(top.km)}</span>}
        </button>
      )}
      {stage !== "peek" && (viewRows.length > 0
        ? <ul className="mf-cards mf-sheet-list">{viewRows.map((row) => card(row, true))}</ul>
        : <div className="mf-sheet-list">{zero}</div>)}
      {stage === "peek" && !top && <div className="mf-sheet-zero">{zero}</div>}
    </section>
  );

  const map = (
    <div className="mf-mapbox" data-stage={stage}>
      <MeetMap items={mapItems} selectedId={selectedId} onSelect={onPins} onBounds={onBounds} center={base} me={base?.level === "here" ? base : null}
        fitKey={fitKey} hoverId={hoverId} className="mf-map" />
      {moved && <button type="button" className="mf-again" onClick={searchHere}><IcReset size={17} />이 지역에서 다시 찾기</button>}
      <button type="button" className="mf-locate" aria-label="현재 위치에서 찾기" aria-busy={locating || undefined} data-on={base?.level === "here" || undefined} onClick={() => void locateHere()}><IcLocate /></button>
      {sheetBox}
    </div>
  );

  const radiusChip = area ? "지도 안" : null;
  const words = filterWords(filter, myPace, Boolean(area));
  return (
    <div className="mf" data-view={view}>
      {!mine && (
        <>
          <div className="mf-seg" role="group" aria-label="보기">
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}><IcList />목록</button>
            <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}><IcMapFold />지도</button>
          </div>
          <div className="mf-chips" role="group" aria-label="정모 거르기">
            {FILTER_GROUPS.map((group) => {
              const on = groupOn(filter, group) || (group === "radius" && Boolean(area));
              if (group === "beginner") return <button key={group} type="button" className="mf-fchip" aria-pressed={on} onClick={() => setFilter({ ...filter, beginner: !filter.beginner })}>{GROUP_LABEL.beginner}</button>;
              return <button key={group} type="button" className="mf-fchip" data-on={on || undefined} aria-haspopup="dialog" onClick={() => setSheet(group)}>{(group === "radius" && radiusChip) || chipLabel(filter, group, myPace)}<IcDown /></button>;
            })}
            {(count > 0 || area) && <button type="button" className="mf-reset mf-reset--row" onClick={reset}><IcReset />처음대로</button>}
          </div>
          {(count > 0 || area) && (
            <p className="mf-sum"><IcFunnel /><span className="nowrap">{words.join(" · ")} · <b className="num">{rows.length}</b></span>
              <button type="button" className="mf-reset" onClick={reset}><IcReset />처음대로</button></p>
          )}
        </>
      )}
      <div className="mf-body">
        {list}
        {!mine && map}
      </div>
      {sheet && <FilterSheet group={sheet} filter={filter} setFilter={setFilterFromSheet} onClose={() => setSheet(null)} myPace={myPace} myPaceSec={myPaceSec} total={(area ? loose.filter((row) => inBounds(row, area.bounds)) : applyFilter(pool, filter, base)).length} onReset={reset} inArea={Boolean(area)} />}
    </div>
  );
}

/** 시트 손잡이: 누르면 한 단씩 올리고(가득이면 한 줄로), 끌면 위 · 아래로 한 단. */
function useSheetDrag(stage: Stage, setStage: (next: Stage) => void) {
  const from = useRef<number | null>(null);
  const dragged = useRef(false);
  const step = (dir: 1 | -1) => setStage(STAGES[Math.min(STAGES.length - 1, Math.max(0, STAGES.indexOf(stage) + dir))]);
  return {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { from.current = event.clientY; dragged.current = false; event.currentTarget.setPointerCapture(event.pointerId); },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const start = from.current;
      from.current = null;
      if (start === null) return;
      const dy = event.clientY - start;
      if (Math.abs(dy) > 32) { dragged.current = true; step(dy < 0 ? 1 : -1); }
    },
    onPointerCancel: () => { from.current = null; },
    onClick: () => {
      if (dragged.current) { dragged.current = false; return; }
      setStage(stage === "full" ? "peek" : STAGES[STAGES.indexOf(stage) + 1]);
    },
  };
}

/** 거르기 시트: 누른 묶음이 맨 위, 나머지 묶음도 같이(요일+시간대+페이스를 한 시트에서 — 4번 안에). 고르면 바로 걸림. */
function FilterSheet({ group, filter, setFilter, onClose, myPace, myPaceSec, total, onReset, inArea = false }: {
  group: FilterGroup; filter: MeetFilter; setFilter: (next: MeetFilter, radiusPicked?: boolean) => void; onClose: () => void;
  myPace: PaceOption | null; myPaceSec: number | null; total: number; onReset: () => void;
  /** "이 지역에서 다시 찾기" 뒤(반경 = 지도 안): 반경을 고르면 기준점 둘레로 돌아감. */
  inArea?: boolean;
}) {
  const order: FilterGroup[] = [group, ...FILTER_GROUPS.filter((item) => item !== group && item !== "beginner")].filter((item) => item !== "beginner");
  const first = useRef<HTMLDivElement>(null);
  const chip = (label: ReactNode, on: boolean, onClick: () => void, key: string, wide = false) => (
    <button key={key} type="button" className={`mf-opt${wide ? " mf-opt--wide" : ""}`} aria-pressed={on} onClick={onClick}>{label}</button>
  );
  const section = (item: FilterGroup) => {
    let body: ReactNode = null;
    if (item === "days") body = DAY_OPTIONS.map((day) => chip(day, filter.days.includes(day), () => setFilter({ ...filter, days: toggleIn(filter.days, day) }), day));
    if (item === "times") body = TIME_OPTIONS.map(({ key }) => chip(<>{key}<small>{timeRange(key)}</small></>, filter.times.includes(key), () => setFilter({ ...filter, times: toggleIn(filter.times, key) }), key));
    if (item === "paces") body = (
      <>
        {myPace && myPaceSec && chip(<><IcUsers size={16} />내 페이스<b className="num">{paceMark(myPaceSec)}</b>{filter.paces.length === 1 && filter.paces[0] === myPace && <IcCheck size={16} />}</>,
          filter.paces.length === 1 && filter.paces[0] === myPace, () => setFilter({ ...filter, paces: filter.paces.length === 1 && filter.paces[0] === myPace ? [] : [myPace] }), "mine", true)}
        {PACE_OPTIONS.map(({ key }) => chip(isWalkRun(key) ? WALKRUN_NAME : key, filter.paces.includes(key), () => setFilter({ ...filter, paces: toggleIn(filter.paces, key) }), key))}
      </>
    );
    if (item === "runs") body = RUN_OPTIONS.map(({ key }) => chip(key, filter.runs.includes(key), () => setFilter({ ...filter, runs: toggleIn(filter.runs, key) }), key));
    if (item === "radius") body = (
      <>
        {inArea && chip("지도 안", true, () => setFilter({ ...filter, radius: null }, true), "area")}
        {RADIUS_OPTIONS.map((km) => chip(`${km}km`, !inArea && filter.radius === km, () => setFilter({ ...filter, radius: !inArea && filter.radius === km ? null : km }, true), String(km)))}
        {chip("전국", !inArea && filter.radius === null, () => setFilter({ ...filter, radius: null }, true), "all")}
      </>
    );
    return (
      <div key={item} ref={item === group ? first : undefined} className="mf-group" role="group" aria-labelledby={`mf-g-${item}`}>
        <h3 id={`mf-g-${item}`}>{GROUP_LABEL[item]}{item === "paces" && <small>/km</small>}</h3>
        <div className={`mf-opts mf-opts--${item}`}>{body}</div>
      </div>
    );
  };
  return (
    <Sheet open onClose={onClose} title={GROUP_LABEL[group]} footer={
      <>
        <button type="button" className={buttonClass({ size: "lg" })} onClick={onReset}>처음대로</button>
        <button type="button" className={buttonClass({ size: "lg", variant: "primary", block: true })} onClick={onClose}>정모 {total} 보기</button>
      </>
    }>
      <div className="mf-groups">{order.map(section)}</div>
    </Sheet>
  );
}

/** 손님: 정모 내용 없이 시·군·구마다 이번 주(오늘부터 7일) 개수만 + [가입하고 보기](62-15 ⑩). 0개 동네는 안 그림. */
function GuestCounts({ db, base }: { db: LiveDb | null; base: BasePoint | null }) {
  const [rows, setRows] = useState<RegionCount[] | null>(null);
  const key = base?.key ?? "";
  useEffect(() => {
    if (!db || !base) return;
    let alive = true;
    void countMeetupsIn(db, regionsNear(base, null)).then((result) => { if (alive) setRows(result.ok ? result.data : []); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key]);
  // 0개 동네는 그리지 않음(서버도 줄을 안 주지만 한 번 더).
  const shown = (rows ?? []).filter((row) => row.meetups !== 0).map((row) => ({ row, region: findRegion(row.code) })).filter((entry) => entry.region)
    .sort((a, b) => (base ? distanceKm(base, a.region!) - distanceKm(base, b.region!) : 0));
  const items: MeetMapItem[] = shown.map(({ row, region }) => ({ kind: "count", id: row.code, lat: region!.lat, lng: region!.lng, name: region!.city, count: row.meetups }));
  return (
    <div className="mf mf--guest">
      <div className="mf-body">
        <section className="mf-list" aria-labelledby="mf-guest-h">
          <div className="mf-listhead"><h2 id="mf-guest-h">이번 주 정모</h2></div>
          {shown.length === 0 && <p className="mf-guest-empty">가입하면 내 동네 이번 주 정모와 같이 달릴 모임이 보여요</p>}
          {shown.length > 0 && (
            <ul className="mf-counts">
              {shown.slice(0, 8).map(({ row, region }) => (
                <li key={row.code}><IcPin size={15} /><span className="nowrap">{region!.city} 이번 주 정모</span><b className="num nowrap">{row.meetups === null ? "있어요" : `${row.meetups}개`}</b></li>
              ))}
            </ul>
          )}
          <button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true })} onClick={() => openLogin("정모를 보려면")}><IcUsers size={17} />가입하고 보기</button>
        </section>
        {items.length > 0 && (
          <div className="mf-mapbox">
            <MeetMap items={items} selectedId={null} onSelect={() => openLogin("정모를 보려면")} center={base} fitKey={key} className="mf-map" label="동네별 이번 주 정모 수" />
          </div>
        )}
      </div>
    </div>
  );
}
