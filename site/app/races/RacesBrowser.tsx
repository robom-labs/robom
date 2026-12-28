"use client";
// 대회 찾기 — ⑲ REVISION §62-4(대회 화면 순서) · §62-1(내 위치가 기본) · §62-14 ⑤(결과 0 [전국으로]).
// 위: 찾기 칸(통합 찾기 창 · 대회 먼저) · [내 주변](기준점에서 50km) · 거리 칩 · 보기 [달력 | 지도 | 목록] · ☆내 대회(회원 · ?mine=1 이면 켠 채로).
// → 달력(띠 없이 맨 먼저 · 날을 누르면 바로 아래 그날 줄 · ✕로 풀기) → 묶음 8(race-groups.ts: 오늘 → 마감 임박 → 접수 중 → 접수 예정 → 접수 확인 필요
//   → (접힘) 접수 마감 · 날짜 미정 · 끝난 대회). 한 대회는 한 묶음에만. PC(1280 이상)는 오른쪽 칸 = 오늘 · 마감 임박, 달력 아래 = 접수 중부터.
// 달력은 전국 그대로(대회는 멀리도 가요) · 줄마다 기준점(lib/here useBasePoint)에서 거리. 0개면 [전국으로](내 주변 · 지역 풀기) · [처음대로].
// 배지 · 7일 기준 · 날짜 계산은 race-status.ts 그대로. 줄을 누르면 고른 대회 시트(알림 · 내 대회는 시트에서), 이름 = 상세 링크.
// 모두 브라우저 안에서만 움직인다(기준점 좌표는 거리 계산에만 — 주소 · 저장 · 서버로 보내지 않음).
import { useMemo, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button, EmptyState } from "@/components/ui/ds";
import { IconCalendar, IconCheck, IconChevronDown, IconChevronLeft, IconChevronRight, IconClock, IconClose, IconExternal, IconFlag, IconInfo, IconPin } from "@/components/icons";
import { sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapPin } from "@/components/WebMap";
import { A, Card, DistanceChip, toast } from "@/components/ui";
import { ORGANIZER_CHECK_NOTE, type DistanceGroup, type RaceRow } from "@/data/races";
import { distanceKm, type SidoName } from "@/data/regions";
import { daysUntil, formatDotDay, monthKey, monthLabel, weekday } from "@/lib/dates";
import { useBasePoint } from "@/lib/here";
import { useUnits } from "@/lib/prefs/display";
import { FREE_RACE_ALERTS, raceAlertFull, raceAlertLimitText } from "@/lib/race-alert-limit";
import { setMyRace, setRaceAlerts, useMyRace, useRaceAlerts, useRacePrefsExample } from "@/lib/race-prefs";
import { raceCellName, raceCellTiny } from "@/lib/race-short-name";
import { PREMIUM_LIMITS, PREMIUM_VISIBLE, premiumHas } from "@/lib/site";
import { useKoreaNow, useToday } from "@/lib/use-today";
import { RaceSheet } from "./RacePanel";
import { ChipBar, DdayCard, FilterSheet, RaceList, RaceSeg, UndoToast, inArea } from "./RaceV3";
import { RACE_GROUPS, SIDE_GROUPS, groupOf, groupRaces, monthScope, type GroupDef, type GroupKey } from "./race-groups";
import { raceBadge, type Badge } from "./race-status";

type View = "list" | "calendar" | "map";
/** 목록 한 줄: 가벼운 대회 칸 + 공식 사이트에서 확인한 날(자료의 checked). */
const WIDE = "(min-width: 1180px)";
const subscribeWide = (fn: () => void) => { const query = window.matchMedia(WIDE); query.addEventListener("change", fn); return () => query.removeEventListener("change", fn); };

export type BrowserRow = RaceRow & { checked: string };
type Item = BrowserRow & { badge: Badge; km: number | null; short: string; tiny: string };

const NO_ALERTS: string[] = [];
/** [내 주변] = 기준점에서 곧은 거리 이만큼 안(§62-4). */
const NEAR_KM = 50;
/** 달력 칸 안 이름 수(넘치면 "+N개"). */
const CELL_NAMES = 3;
/** 접힌 묶음을 펼쳤을 때 처음 보이는 줄(날짜 미정 300여 개를 한 번에 그리지 않음). */
const FOLD_FIRST = 10;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const GROUP_ICON: Record<GroupKey, ReactNode> = {
  today: <IconFlag size={16} />, closing: <IconClock size={16} />, open: <IconCheck size={16} />, soon: <IconCalendar size={16} />,
  check: <IconInfo size={16} />, closed: null, tba: null, ended: null,
};

const addMonth = (key: string, step: number) => {
  const [year, month] = key.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1 + step, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
};
const dayLabel = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일(${weekday(iso)})`;
const placeText = (race: RaceRow) => `${race.sido}${race.city ? ` ${race.city}` : ""}`;
const md = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
const isEnded = (race: Item) => race.badge.key === "ended";
/** 달력 칸 안 차례: 접수 가능한 대회 먼저, 그 안에서 가까운 대회. */
const sink = (race: Item) => (race.badge.key === "ended" ? 3 : race.badge.key === "closed" ? 2 : race.badge.key === "open" || race.badge.key === "closing" ? 1 : 0);
const byCell = (a: Item, b: Item) => sink(b) - sink(a) || (a.km ?? 0) - (b.km ?? 0) || a.name.localeCompare(b.name);
/** 위치를 못 찾았을 때 한 줄(알림으로만 — 화면에 남기지 않음). */
/** ?mine=1 로 열면 ☆내 대회를 켠 채로(주소만 읽고 다시 쓰지 않음). */
const noop = () => () => {};
const readMineUrl = () => new URLSearchParams(window.location.search).get("mine") === "1";

/** 줄 아랫줄 종목: PC·태블릿 두 개 + "+N", 폰(<768) 한 개 + "+N"(races.css 가 둘째 칩 · 맞는 +N 하나만 보임). 나머지는 시트 · 상세에 다.
 *  320 폭에서도 날짜 · 종목 · 장소가 대개 한 줄에 들어가게(자르지 않고 · 폰 길이 3,000 안). */
function Dists({ race }: { race: RaceRow }) {
  const n = race.distances.length;
  if (!n) return null;
  return (
    <span className="rc-dists">
      {race.distances.slice(0, 2).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}
      {n > 2 && <span className="ui-meta rc-dn-pc">+{n - 2}</span>}
      {n > 1 && <span className="ui-meta rc-dn-ph">+{n - 1}</span>}
    </span>
  );
}

/** 줄 오른쪽 한 칸: 묶음마다 그 묶음에서 가장 궁금한 것 하나(§62-4 시안 · 상태 규칙은 race-status 그대로). */
function Tag({ race, group, today }: { race: Item; group: GroupKey; today: string }) {
  switch (group) {
    case "today": return <span className="rc-tag" data-k="today">오늘</span>;
    case "closing": {
      const left = daysUntil(race.regClose!.slice(0, 10), today);
      return <span className="rc-tag" data-k="closing">{left === 0 ? "마감 오늘" : `마감 D-${left}`}</span>;
    }
    case "open": return <span className="rc-tag num" data-k="open">D-{daysUntil(race.date!, today)}</span>;
    case "soon": return race.regOpen ? <span className="rc-tag" data-k="soon">{md(race.regOpen)} 시작</span> : <span className="rc-tag" data-k="soon">{race.badge.label}</span>;
    case "check": return <A className="rc-tag rc-tag-link" data-k="check" href={race.officialUrl} aria-label={`${race.name} 접수 일정 · 공식 사이트`}>공식<IconExternal size={13} /></A>;
    case "closed": return <span className="rc-tag" data-k="closed">{race.regClose ? `${md(race.regClose)} 마감` : race.badge.label}</span>;
    case "tba": return race.prevDate ? <span className="rc-tag" data-k="tba">지난 대회 {formatDotDay(race.prevDate)}</span> : null;
    default: return <span className="rc-tag" data-k="ended">끝남</span>;
  }
}

function Row({ race, group, today, kmText, onPick }: { race: Item; group: GroupKey; today: string; kmText: (race: Item) => string | null; onPick: (race: Item) => void }) {
  const km = kmText(race);
  const click = (event: MouseEvent) => { if ((event.target as HTMLElement).closest("a, button")) return; onPick(race); };
  return (
    <li className="rc-row" data-k={race.badge.key} data-g={group} data-date={race.date ?? undefined} data-km={race.km == null ? undefined : race.km.toFixed(1)} onClick={click}>
      <span className="rc-row-d" data-today={race.date === today || undefined}>
        {race.date ? <b className="num">{Number(race.date.slice(5, 7))}/{Number(race.date.slice(8, 10))}</b> : <b>미정</b>}
      </span>
      <span className="rc-row-m">
        <a className="rc-row-name" href={`/races/${race.id}/`}>{race.name}</a>
        <span className="rc-row-sub">
          <Dists race={race} />
          {race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}
          <span className="rc-row-place">{km && <><IconPin size={13} /><b className="num">{km}</b> · </>}{race.city ?? race.sido}</span>
        </span>
      </span>
      <Tag race={race} group={group} today={today} />
    </li>
  );
}

/** 묶음 하나: 머리(이름 + 개수 + [더 보기 N]) + 줄. 접힌 묶음(⑥⑦⑧)은 머리가 펼치기 단추. 0개 묶음은 그리지 않는다. */
type RowCtx = { today: string; kmText: (race: Item) => string | null; onPick: (race: Item) => void };

function Group({ def, races, more, onMore, ctx }: { def: GroupDef; races: Item[]; more: boolean; onMore: () => void; ctx: RowCtx }) {
  const folded = def.first === 0;
  const first = folded ? FOLD_FIRST : def.first === "all" ? races.length : def.first;
  const [open, setOpen] = useState(false);
  const shown = folded && !open ? [] : more ? races : races.slice(0, first);
  const hidden = races.length - (folded && !open ? 0 : first);
  const id = `rc-g-${def.key}`;
  return (
    <section className="rc-grp" data-g={def.key} data-n={races.length} data-fold={folded || undefined} aria-labelledby={id}>
      {folded ? (
        <h2 className="rc-grp-h"><button type="button" id={id} className="rc-grp-fold" aria-expanded={open} onClick={() => setOpen(!open)}><IconChevronDown size={16} />{def.label} <b className="num">{races.length}</b></button></h2>
      ) : (
        <div className="rc-grp-h">
          {GROUP_ICON[def.key] && <span className="rc-grp-ic" aria-hidden="true">{GROUP_ICON[def.key]}</span>}
          <h2 id={id}>{def.label} <b className="num">{races.length}</b></h2>
          {hidden > 0 && <button type="button" className="rc-more" aria-expanded={more} aria-controls={`${id}-l`} onClick={onMore}>{more ? "접기" : <>더 보기 <b className="num">{hidden}</b></>}<IconChevronRight size={15} /></button>}
        </div>
      )}
      {shown.length > 0 && <ul id={`${id}-l`} className="rc-rows">{shown.map((race) => <Row key={race.id} race={race} group={def.key} {...ctx} />)}</ul>}
      {folded && open && hidden > 0 && <button type="button" className="rc-more rc-more-foot" aria-expanded={more} aria-controls={`${id}-l`} onClick={onMore}>{more ? "접기" : <>더 보기 <b className="num">{hidden}</b></>}<IconChevronRight size={15} /></button>}
    </section>
  );
}

export function RacesBrowser({ rows }: { rows: BrowserRow[] }) {
  const today = useToday();
  const now = useKoreaNow();
  const units = useUnits();
  const example = useRacePrefsExample();
  // 기준점 4단(⑲ 62-A ③): 지금 위치로 보는 중 → 내 동의 가운데 → 시·군·구 가운데. 없으면 [내 주변]을 누를 때만 위치를 묻고 이 화면 메모리에만 둔다.
  const basePoint = useBasePoint();
  const [found] = useState<{ lat: number; lng: number } | null>(null);
  const spot = basePoint ?? found;
  // 시안 2판: 처음은 목록. [달력] · [지도] 칩으로 바꾼다.
  const [view, setView] = useState<View>("list");
  const [area, setArea] = useState<string | null>(null);
  const [months, setMonths] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [undo, setUndo] = useState<{ text: string; back: () => void } | null>(null);
  const [monthPick, setMonthPick] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [dists, setDists] = useState<DistanceGroup[]>([]);
  const [near, setNear] = useState(false);
  // 지도에서 시·도 묶음 핀을 누르면 그 시·도만(칩으로 보이고 ✕로 풀기).
  const [sido, setSido] = useState<SidoName | null>(null);
  const mineUrl = useSyncExternalStore(noop, readMineUrl, () => false);
  const [minePick, setMinePick] = useState<boolean | null>(null);
  const mineOn = minePick ?? mineUrl;
  const [more, setMore] = useState<Partial<Record<GroupKey, boolean>>>({});
  const [folded, setFolded] = useState(false);
  // 손님이 아직 고르지 않았으면 예시 러너 값 대신 빈 값(내 것으로 보이지 않게).
  const savedAlerts = useRaceAlerts();
  const savedMine = useMyRace();
  const alerts = example.alerts ? NO_ALERTS : savedAlerts;
  const myRace = example.mine ? "" : savedMine;
  const [sel, setSel] = useState<string | null>(null);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const [sheet, setSheet] = useState(false);

  const thisMonth = monthKey(today);
  const month = monthPick ?? thisMonth;

  const items: Item[] = useMemo(() => rows.map((race) => ({
    ...race,
    badge: raceBadge(race, now),
    km: spot ? distanceKm(spot, race) : null,
    // 달력 칸 이름 = 지역 + 종류("하남 트레일" · "인천 하프", v2 5 대회 B-7). 폰은 지역만.
    short: raceCellName(race),
    tiny: raceCellTiny(race),
  })), [rows, now, spot]);
  const lastMonth = useMemo(() => items.reduce((max, race) => (race.date && monthKey(race.date) > max ? monthKey(race.date) : max), thisMonth), [items, thisMonth]);

  // 고르기 조각. 거리 칩 개수를 셀 때는 그 칩만 바꿔 넣는다.
  const mineIds = new Set([myRace, ...alerts].filter(Boolean));
  const okNear = (race: Item) => !near || (race.km != null && race.km <= NEAR_KM);
  const okSido = (race: Item) => !sido || race.sido === sido;
  const okMine = (race: Item) => !mineOn || mineIds.has(race.id);
  const okDists = (race: Item, value: DistanceGroup[] = dists) => !value.length || race.distances.some((item) => value.includes(item.group));
  const okArea = (race: Item) => inArea(area, race.sido);
  const okMonths = (race: Item) => !months.length || Boolean(race.date && months.includes(monthKey(race.date)));
  const pass = (race: Item) => okNear(race) && okSido(race) && okMine(race) && okDists(race) && okArea(race) && okMonths(race);

  // 묶음: 이번 달이면 전부, 달을 넘기면 그 달 대회만(① 오늘 대회는 이번 달에서만).
  const inScope = monthScope(items, month, thisMonth);
  const scope = inScope.filter(pass);
  const grouped = groupRaces(scope, today);
  const total = scope.length;

  const resetAll = () => { setDists([]); setNear(false); setSido(null); setArea(null); setMonths([]); setMinePick(false); setMonthPick(null); setDay(null); setMore({}); };
  const widen = () => { setNear(false); setSido(null); };
  const chooseView = (next: View) => { setView(next); setDay(null); };
  const goMonth = (next: string) => { setMonthPick(next === thisMonth ? null : next); setDay(null); setMore({}); };

  const toggleAlert = (race: Item) => {
    const before = alerts;
    if (alerts.includes(race.id)) { setRaceAlerts(alerts.filter((id) => id !== race.id)); setUndo({ text: "알림을 껐어요", back: () => setRaceAlerts(before) }); return; }
    // ㉒ open: 접수 알림은 한도를 보여 주지 않는다 · 숨은 천장(lib/race-alert-limit)에 닿았을 때만 한 줄.
    //    paid(PREMIUM_VISIBLE): 옛 화면 그대로 — 무료 3개까지 · n/3 · 프리미엄 안내(웹은 미리 보기: 이 브라우저에만 기억, 진짜 알림은 앱).
    const full = raceAlertFull(alerts.length);
    if (full !== null) { toast(PREMIUM_VISIBLE ? `무료 알림 ${full}개까지 · ${premiumHas(PREMIUM_LIMITS.raceAlerts)}(곧 오픈)` : raceAlertLimitText(full)); return; }
    setRaceAlerts([...alerts, race.id]);
    if (PREMIUM_VISIBLE) toast(`접수 알림 ${alerts.length + 1}/${FREE_RACE_ALERTS} · 실제 알림은 앱에서`);
    else setUndo({ text: "알림을 켰어요", back: () => setRaceAlerts(before) });
  };
  const toggleMine = (race: Item) => {
    if (myRace === race.id) { setMyRace(""); toast("내 대회 지움"); return; }
    setMyRace(race.id);
    toast(`내 대회 · ${race.name}`);
  };

  // 달력 칸(일요일 시작). 접으면 고른 날(없으면 오늘, 그것도 아니면 첫 대회 날)이 있는 한 주만.
  const weeks = useMemo(() => {
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const cells = [...Array<string | null>(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  }, [month]);
  const calAll = items.filter((race) => race.date && monthKey(race.date) === month && pass(race));
  const focusDay = day ?? (monthKey(today) === month ? today : calAll[0]?.date ?? `${month}-01`);
  const focusWeek = Math.max(0, weeks.findIndex((week) => week.includes(focusDay)));
  const byDay = new Map<string, Item[]>();
  for (const race of [...calAll].sort(byCell)) byDay.set(race.date!, [...(byDay.get(race.date!) ?? []), race]);
  const dayRaces = day ? byDay.get(day) ?? [] : [];

  const picked = (sel ? items.find((race) => race.id === sel) : null) ?? null;
  const pick = (race: Item) => { setSel(race.id); setSheet(true); };
  // 그날 줄을 그린 바로 그 자리에서 맞춘다(다음 그림 틀(rAF)로 미루면 줄이 막 생긴 때와 스크롤 사이에 위치가 한 번 바뀐다).
  const scrollToDay = () => {
    const box = document.getElementById("rc-day");
    if (!box) return;
    const rect = box.getBoundingClientRect();
    // 이미 보이면 움직이지 않는다(스크롤 튐 0). 아래로 가려졌을 때만 그 칸이 보이게.
    if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "nearest" });
  };
  const pickDay = (iso: string) => {
    const next = day === iso ? null : iso;
    if (!next) { setDay(null); return; }
    flushSync(() => setDay(next));
    scrollToDay();
  };
  // 달력 칸 안 이름(PC): 그날 줄 + 그 대회 시트.
  const pickFromCal = (race: Item) => { setDay(race.date!); pick(race); };

  // 지도(네이버 지도, 열쇠가 없으면 그린 지도): 시·도를 안 골랐으면 시·도마다 묶음 핀(누르면 그 시·도만), 고르면 시·군·구마다 핀.
  const mapRaces = scope.filter((race) => race.date && !isEnded(race));
  const bySido = !sido;
  const spotMap = new Map<string, MapPin & { races: Item[] }>();
  for (const race of mapRaces) {
    const key = bySido ? race.sido : placeText(race);
    const at = bySido ? sidoLabelPoint(race.sido) ?? race : race;
    const pin = spotMap.get(key) ?? { id: `${bySido ? "sido" : "city"}:${key}`, lat: at.lat, lng: at.lng, label: key, count: 0, races: [] };
    pin.races.push(race);
    pin.count = pin.races.length; pin.label = `${key} 대회 ${pin.count}개`;
    spotMap.set(key, pin);
  }
  const spots = [...spotMap.values()].map(({ races, ...pin }) => (!bySido && races.length === 1 ? { ...pin, count: undefined, id: races[0].id, label: `${races[0].name} · ${pin.label.replace(/ 대회 1개$/, "")}` } : pin));
  const onSpot = (id: string) => {
    if (id.startsWith("sido:")) { setSido(id.slice(5) as SidoName); return; }
    const race = id.startsWith("city:") ? spotMap.get(id.slice(5))?.races[0] : items.find((item) => item.id === id);
    if (race) pick(race);
  };

  // 시안 목록: 끝나지 않은 대회를 날짜 순(날짜 발표 전은 맨 뒤).
  const listRaces = items.filter((race) => pass(race) && (!race.date || daysUntil(race.date, today) >= 0)).sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const dday = items.find((race) => race.id === myRace && race.date && daysUntil(race.date, today) >= 0)
    ?? items.filter((race) => alerts.includes(race.id) && race.date && daysUntil(race.date, today) >= 0).sort((a, b) => a.date!.localeCompare(b.date!))[0] ?? null;
  const monthChoices = Array.from({ length: 6 }, (_, index) => addMonth(thisMonth, index));
  const kmText = (race: Item) => (race.km == null ? null : race.km < 5 ? "내 동네" : units.kmText(race.km));
  const ctx: RowCtx = { today, kmText, onPick: pick };
  const groupView = (def: GroupDef) => (grouped[def.key].length > 0
    ? <Group key={def.key} def={def} races={grouped[def.key]} more={Boolean(more[def.key])} onMore={() => setMore((now) => ({ ...now, [def.key]: !now[def.key] }))} ctx={ctx} />
    : null);
  const side = RACE_GROUPS.filter((def) => SIDE_GROUPS.includes(def.key));
  const rest = RACE_GROUPS.filter((def) => !SIDE_GROUPS.includes(def.key) && def.first !== 0);
  const folds = RACE_GROUPS.filter((def) => def.first === 0 && grouped[def.key].length > 0);
  const sideEmpty = side.every((def) => !grouped[def.key].length);

  return (
    <>
      <h1 id="page-title" className="sr-only">마라톤 대회 일정</h1>

      {/* PC(1180~, 시안 2판 PcC): 왼쪽 목록 · 오른쪽 네이버 지도. 지도 위 카드 = 고른 대회(없으면 내 대회). */}
      {wide && view === "list" ? (
        <div className="r3-pc">
          <div className="r3-pc-l">
            <RaceSeg on="races" />
            <ChipBar view={view} onView={chooseView} filtered={Boolean(area) || dists.length > 0 || months.length > 0 || near || Boolean(sido)} onFilter={() => setFilterOpen(true)} mine={mineOn} onMine={() => setMinePick(!mineOn)} />
            {listRaces.length > 0
              ? <RaceList races={listRaces} alerts={alerts} onBell={toggleAlert} onPick={pick} today={today} />
              : <EmptyState className="rc-empty" headingLevel={2} icon={<IconFlag size={26} />} title="맞는 대회가 없어요" action={<Button variant="primary" onClick={resetAll}>처음대로</Button>} />}
          </div>
          <aside className="r3-pc-map" aria-label="대회 지도">
            <WebMap pins={spots} selectedId={bySido ? null : sel} onSelect={onSpot} fit={bySido ? "korea" : "pins"} sido={sido} label={`대회 지도. ${spots.length}곳에서 대회 ${mapRaces.length}개`} />
            <div className="r3-pc-card"><DdayCard race={items.find((race) => race.id === sel) ?? dday ?? listRaces[0] ?? null} today={today} /></div>
          </aside>
        </div>
      ) : (<>
      <RaceSeg on="races" />
      <DdayCard race={dday} today={today} />
      <ChipBar view={view} onView={chooseView} filtered={Boolean(area) || dists.length > 0 || months.length > 0 || near || Boolean(sido)} onFilter={() => setFilterOpen(true)} mine={mineOn} onMine={() => setMinePick(!mineOn)} />

      <div className="rc-layout" data-view={view} data-side={sideEmpty ? "empty" : undefined} data-total={total}>
        {view !== "list" && (
          <div className="rc-lead">
            {view === "calendar" ? (
              <Card as="section" className="rc-cal" aria-labelledby="rc-cal-title" data-folded={folded || undefined}>
                <div className="rc-cal-head">
                  <h2 id="rc-cal-title">{monthLabel(month)}</h2>
                  <button type="button" className="rc-cal-this" onClick={() => goMonth(thisMonth)} disabled={month === thisMonth}>이번 달</button>
                  <button type="button" className="rc-cal-nav" onClick={() => goMonth(addMonth(month, -1))} disabled={month <= thisMonth} aria-label="지난달"><IconChevronLeft size={18} /></button>
                  <button type="button" className="rc-cal-nav" onClick={() => goMonth(addMonth(month, 1))} disabled={month >= lastMonth} aria-label="다음 달"><IconChevronRight size={18} /></button>
                </div>
                <div className="rc-cal-grid" role="grid" aria-label={`${monthLabel(month)} 대회 달력`}>
                  <div className="rc-cal-week rc-cal-wds" role="row">{WEEK.map((name, index) => <span key={name} role="columnheader" data-wd={index}>{name}</span>)}</div>
                  {weeks.map((week, index) => (
                    <div key={index} className="rc-cal-week" role="row" data-hide={(folded && index !== focusWeek) || undefined}>
                      {week.map((iso, col) => {
                        if (!iso) return <span key={`b${col}`} className="rc-cal-day" data-blank role="gridcell" />;
                        const here = byDay.get(iso) ?? [];
                        const past = daysUntil(iso, today) < 0;
                        const num = <span className="rc-cal-num" data-wd={col}>{Number(iso.slice(8))}</span>;
                        if (!here.length) return <span key={iso} role="gridcell" className="rc-cal-day" data-today={iso === today || undefined} data-past={past || undefined} aria-label={`${dayLabel(iso)} 대회 없음`}>{num}</span>;
                        return (
                          <span key={iso} role="gridcell" className="rc-cal-day" data-has data-today={iso === today || undefined} data-past={past || undefined} data-on={day === iso || undefined}>
                            {/* 칸 전체 = 그날 줄 보기. 폰은 이 단추 안의 짧은 이름을 보고 누른다. */}
                            <button type="button" className="rc-cal-hit" aria-pressed={day === iso} aria-label={`${dayLabel(iso)} 대회 ${here.length}개 보기`} onClick={() => pickDay(iso)}>
                              {num}
                              <span className="rc-cal-tiny" aria-hidden="true">{here.slice(0, 2).map((race) => <i key={race.id} data-k={race.badge.key}>{race.tiny}</i>)}{here.length > 2 && <em>+{here.length - 2}</em>}</span>
                            </button>
                            {/* PC·태블릿: 칸 안에 대회 이름(누르면 그날 줄 + 그 대회). */}
                            <span className="rc-cal-names">
                              {here.slice(0, CELL_NAMES).map((race) => (
                                <button key={race.id} type="button" className="rc-cal-name" data-k={race.badge.key} data-sel={sel === race.id && day === iso ? "" : undefined} title={race.name} aria-label={`${race.name} · ${race.badge.label}`} onClick={() => pickFromCal(race)}>{race.short}</button>
                              ))}
                              {here.length > CELL_NAMES && <span className="rc-cal-more">+{here.length - CELL_NAMES}개</span>}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="rc-cal-foot">
                  <p className="rc-legend" aria-hidden="true"><span className="rc-lgd" data-k="open">접수 중</span><span className="rc-lgd" data-k="closing">마감 임박</span><span className="rc-lgd" data-k="soon">접수 전·확인 필요</span><span className="rc-lgd" data-k="ended">마감·끝</span></p>
                  <button type="button" className="rc-fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>{folded ? "달 펼치기" : "주로 접기"}<IconChevronDown size={15} /></button>
                </div>
              </Card>
            ) : (
              <Card as="section" flush className="rc-map" aria-label="대회 지도">
                <div className="rc-map-box"><WebMap pins={spots} selectedId={bySido ? null : sel} onSelect={onSpot} fit={bySido ? "korea" : "pins"} sido={sido} label={`대회 지도. ${spots.length}곳에서 대회 ${mapRaces.length}개`} /></div>
              </Card>
            )}

            {/* 날을 고르면 달력 바로 아래 그날 줄(✕로 풀기 · §62-4 3). */}
            {view === "calendar" && day && (
              <Card as="section" className="rc-day" id="rc-day" aria-labelledby="rc-day-title">
                <div className="rc-grp-h">
                  <span className="rc-grp-ic" aria-hidden="true"><IconCalendar size={16} /></span>
                  <h2 id="rc-day-title">{Number(day.slice(5, 7))}월 {Number(day.slice(8, 10))}일 대회 <b className="num">{dayRaces.length}</b></h2>
                  <button type="button" className="rc-day-x" onClick={() => setDay(null)} aria-label={`${dayLabel(day)} 고른 것 풀기`}><IconClose size={18} /></button>
                </div>
                <ul className="rc-rows">{dayRaces.map((race) => <Row key={race.id} race={race} group={groupOf(race, today)} {...ctx} />)}</ul>
              </Card>
            )}
          </div>
        )}

        {view === "list" ? (listRaces.length > 0
          ? <RaceList races={listRaces} alerts={alerts} onBell={toggleAlert} onPick={pick} today={today} />
          : <EmptyState className="rc-empty" headingLevel={2} icon={<IconFlag size={26} />} title="맞는 대회가 없어요" action={<Button variant="primary" onClick={resetAll}>처음대로</Button>} />
        ) : total > 0 ? (
          <>
            {!sideEmpty && <div className="rc-side">{side.map(groupView)}</div>}
            <div className="rc-rest">
              {rest.map(groupView)}
              {folds.length > 0 && <div className="rc-folds">{folds.map(groupView)}</div>}
            </div>
          </>
        ) : (
          // 맞는 대회 0: 한 줄 + [전국으로](내 주변 · 시·도를 켰을 때) · [처음대로](§62-4 · §62-14 ⑤).
          <EmptyState className="rc-empty" headingLevel={2} icon={<IconFlag size={26} />} title="맞는 대회가 없어요" action={<>
            {(near || sido) && <Button variant="secondary" icon={<IconPin size={16} />} onClick={widen}>전국으로</Button>}
            <Button variant="primary" onClick={resetAll}>처음대로</Button>
          </>} />
        )}
      </div>
      </>)}

      {filterOpen && <FilterSheet area={area} dists={dists} months={months} monthChoices={monthChoices} onApply={(next) => { setArea(next.area); setDists(next.dists); setMonths(next.months); setSido(null); }} onClose={() => setFilterOpen(false)} />}
      {undo && <UndoToast text={undo.text} onUndo={undo.back} onDone={() => setUndo(null)} />}
      <RaceSheet open={sheet} race={picked} today={today} alertOn={picked ? alerts.includes(picked.id) : false} onAlert={() => picked && toggleAlert(picked)} mine={Boolean(picked && myRace === picked.id)} onMine={() => picked && toggleMine(picked)} onClose={() => setSheet(false)} />
    </>
  );
}
