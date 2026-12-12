"use client";
// 대회 찾기(REVISION §53, 12/8 밤 피리님): 한 질문 "내 근처에서 언제 어떤 대회가 있지?"
// 위: 고르기 한 줄(지역 · 거리 · 접수 중만) → 달력(칸 안에 대회 이름 3개 + "+N개") | 곁 칸(마감 임박 · 내 대회)
// → 바로 아래 목록(처음 = 오늘부터 이번 달 대회 전부, 내 동네·위치가 있으면 가까운 순) | 오른쪽 "고른 대회" 칸.
// 대개편 5 1단계: "가까운 순"은 정말 거리순(상태는 배지로만). 동네·위치가 없을 때 "가까운 순"을 누르면 그때만 위치를 묻는다(findMyRegion).
// 결과가 0개면 버튼 하나(넓히기·다음 달·고르기 풀기). 손님에게는 예시 러너의 내 대회·알림을 내 것처럼 보이지 않는다(v2 5 대회 B-6:
// 고른 적 없으면 빈 "내 대회 정하기" 칸 · 알림 0). 거리는 표시 설정(km·마일)대로. 모르는 접수 일정은 글 없이 공식 사이트 아이콘 하나(B-10).
// 칸 안 이름을 누르면 오른쪽 칸이 그 대회로, 아래 목록이 그날로 바뀌고 목록이 보이게 내려 준다. 목록·오른쪽 칸의 대회 이름 = 상세 링크.
// 모두 브라우저 안에서만 움직인다(위치는 lib/region-store, 서버로 보내지 않음).
import { Fragment, useMemo, useState, type MouseEvent } from "react";
import { Button, EmptyState } from "@/components/ui/ds";
import { LocateChip } from "@/components/region/LocateChip";
import { IconBell, IconCalendar, IconChevronDown, IconChevronLeft, IconChevronRight, IconClock, IconClose, IconExternal, IconFlag, IconList, IconMap, IconPin, IconSearch } from "@/components/icons";
import { sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapPin } from "@/components/WebMap";
import { A, Card, DistanceChip, Segmented, toast } from "@/components/ui";
import { DISTANCE_GROUPS, ORGANIZER_CHECK_NOTE, type DistanceGroup, type RaceRow } from "@/data/races";
import { distanceKm, isNation, SIDO_NAMES, type SidoName } from "@/data/regions";
import { openOverlay } from "@/components/shell/overlay-bus";
import { daysUntil, formatDotDay, formatShortDay, monthKey, monthLabel, weekday } from "@/lib/dates";
import { useUnits } from "@/lib/prefs/display";
import { setMyRace, setRaceAlerts, useMyRace, useRaceAlerts, useRacePrefsExample } from "@/lib/race-prefs";
import { raceCellName, raceCellTiny } from "@/lib/race-short-name";
import { findMyRegion, useLocation, useRegion } from "@/lib/region-store";
import { useBasePoint } from "@/lib/here";
import { PREMIUM_LIMITS, WEB_LOCATE_ENABLED, premiumHas, won } from "@/lib/site";
import { useToday } from "@/lib/use-today";
import { RacePanel, RaceSheet } from "./RacePanel";
import { CLOSING_DAYS, checkedInfo, closeText, raceBadge, regLine, type Badge } from "./race-status";

type View = "list" | "calendar" | "map";
/** 두 탭: 날짜가 나온 대회 · 날짜 발표 전(곧 나올) 대회(v2 5 대회 2차 — 344개를 접힌 곳 밖으로). */
type Tab = "dated" | "tba";
type Where = "all" | "near" | SidoName;
type Sort = "date" | "near";
/** 목록 한 줄: 가벼운 대회 칸 + 공식 사이트에서 확인한 날(자료의 checked). */
export type BrowserRow = RaceRow & { checked: string };
type Item = BrowserRow & { badge: Badge; km: number; short: string; tiny: string };

const NO_ALERTS: string[] = [];
/** 무료 대회 접수 알림 개수(24판 §0). 웹은 미리 보기: 이 브라우저에만 기억하고, 진짜 알림은 앱에서 온다. */
const ALERT_LIMIT = 3;
/** "내 근처" = 내 동네(현재 위치)에서 곧은 거리 이만큼 안. */
const NEAR_KM = 50;
/** 달력 칸 안 이름 수(넘치면 "+N개"). 폰은 2개(한 이름 한글 3자까지 — 2자로 자르면 "황영"·"연합"처럼 뜻이 안 읽혀요, 12/9). */
const CELL_NAMES = 3;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const VIEWS = [
  { value: "list", label: "목록", icon: <IconList size={16} /> },
  { value: "calendar", label: "달력", icon: <IconCalendar size={16} /> },
  { value: "map", label: "지도", icon: <IconMap size={16} /> },
] as const;
const SORTS = [{ value: "near", label: "가까운 순" }, { value: "date", label: "날짜순" }] as const;

const addMonth = (key: string, step: number) => {
  const [year, month] = key.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1 + step, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
};
const dayLabel = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일(${weekday(iso)})`;
const placeText = (race: RaceRow) => `${race.sido}${race.city ? ` ${race.city}` : ""}`;
const wdIndex = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const isOpen = (race: Item) => race.badge.key === "open" || race.badge.key === "closing";
const isEnded = (race: Item) => race.badge.key === "ended";
/** 찾기 글 맞추기: 띄어쓰기·대소문자 무시, 이름 · 시·도 · 시·군·구 · 장소. */
const squash = (text: string) => text.toLowerCase().replace(/\s+/g, "");
const matchQ = (race: RaceRow, q: string) => !q || squash(`${race.name}${race.sido}${race.city ?? ""}${race.venue ?? ""}`).includes(q);
/** 끝나지 않은 대회 먼저, 그다음 접수 가능한 대회 먼저(날짜순·달력 칸 안 차례에만 쓴다. "가까운 순"은 거리만). */
const sink = (race: Item) => (race.badge.key === "ended" ? 3 : race.badge.key === "closed" ? 2 : isOpen(race) ? 0 : 1);
/** 위치를 못 찾았을 때 한 줄(위치 칸 LocateChip 과 같은 말). */
const LOC_SAY: Record<string, string> = {
  far: "위치는 국내에서만 찾을 수 있어요 · 동네를 골라 주세요",
  error: "위치를 못 찾았어요 · 동네를 골라 주세요",
  off: "위치를 쓰지 않게 되어 있어요 · 동네를 골라 주세요",
  unsupported: "이 브라우저는 위치를 못 찾아요 · 동네를 골라 주세요",
  denied: "브라우저에서 위치가 막혀 있어요 · 허락하는 법을 열었어요",
};

function Dists({ race, max = 4 }: { race: RaceRow; max?: number }) {
  if (!race.distances.length) return <span className="rc-none-chip">종목 공개 전</span>;
  return <span className="rc-dists">{race.distances.slice(0, max).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}{race.distances.length > max && <span className="ui-meta">+{race.distances.length - max}</span>}</span>;
}

/** "A · B" 글을 조각마다 한 덩어리로(조각 안에서는 꺾지 않음) → 꺾이면 " · " 자리에서만. */
function Parts({ text }: { text: string }) {
  const parts = text.split(" · ");
  return <>{parts.map((part, index) => <Fragment key={index}>{index > 0 && " "}<span className="rc-part">{part}{index < parts.length - 1 && " ·"}</span></Fragment>)}</>;
}

/** 공식 사이트에서 다시 확인한 지 오래된 대회만 목록 줄에 한 줄(모든 줄에 같은 날짜를 늘어놓지 않음 · 확인한 날은 고른 대회 칸·상세에 늘). */
function Stale({ race, today }: { race: Item; today: string }) {
  const info = checkedInfo(race.checked, today);
  if (!info?.stale || isEnded(race)) return null;
  return <small className="rc-stale">공식 사이트 확인 {info.text} · 바뀌었을 수 있어요</small>;
}

function BadgeView({ badge }: { badge: Badge }) {
  return <span className="rc-badge" data-k={badge.key}>{badge.label}</span>;
}

/** 접수 칸: 배지 + 마감 글. 접수 일정을 모르면 글 없이 공식 사이트 아이콘 하나(줄마다 같은 말을 되풀이하지 않음). */
function RegCell({ race }: { race: Item }) {
  const line = race.badge.key === "ended" ? "" : regLine(race, race.badge);
  if (race.badge.key === "unknown") {
    return (
      <>
        {line && <strong><Parts text={line} /></strong>}
        <A className="rc-reg-unknown" href={race.officialUrl} aria-label={`${race.name} 접수 일정 · 공식 사이트`} title="접수 일정 · 공식 사이트"><IconExternal size={15} /></A>
      </>
    );
  }
  return <><BadgeView badge={race.badge} />{line && <strong data-hot={race.badge.key === "closing" || undefined}><Parts text={line} /></strong>}</>;
}

function Bell({ race, on, onToggle }: { race: Item; on: boolean; onToggle: (race: Item) => void }) {
  if (race.badge.key === "ended" || race.badge.key === "closed") return <span className="rc-bell-none" aria-hidden="true" />;
  return (
    <button type="button" className="rc-bell" aria-pressed={on} onClick={() => onToggle(race)} aria-label={`${race.name} 접수 알림 ${on ? "끄기" : "켜기"}`} title="접수 알림">
      <IconBell size={17} />
    </button>
  );
}

export function RacesBrowser({ rows }: { rows: BrowserRow[] }) {
  const today = useToday();
  const region = useRegion();
  const loc = useLocation();
  const units = useUnits();
  const example = useRacePrefsExample();
  // 동네·현재 위치가 없으면("전국") 거리 글을 쓰지 않고 날짜순. 있으면 처음 정렬이 가까운 순.
  const nation = isNation(region);
  // "가까운 순"을 눌러 찾은 자리(이 화면 메모리에만, 저장·전송 안 함). 그때 찾은 동네가 지금 동네일 때만 쓴다.
  const [here, setHere] = useState<{ key: string; lat: number; lng: number } | null>(null);
  const [locSay, setLocSay] = useState<string | null>(null);
  // 기준점 4단(⑲ 62-A ③ · lib/here useBasePoint): 지금 위치로 보는 중 → 내 동의 가운데 → 시·군·구 가운데.
  const basePoint = useBasePoint();
  const spot = here && here.key === region.key ? here : basePoint && basePoint.key === region.key ? basePoint : region;
  const [view, setView] = useState<View>("calendar");
  const [tab, setTab] = useState<Tab>("dated");
  const [query, setQuery] = useState("");
  const q = squash(query);
  const [monthPick, setMonthPick] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [where, setWhere] = useState<Where>("all");
  const [groups, setGroups] = useState<DistanceGroup[]>([]);
  const [openOnly, setOpenOnly] = useState(false);
  const [sortPick, setSortPick] = useState<Sort | null>(null);
  const [folded, setFolded] = useState(false);
  const [showEnded, setShowEnded] = useState(false);
  // 손님이 아직 고르지 않았으면 예시 러너 값 대신 빈 값(내 것으로 보이지 않게).
  const savedAlerts = useRaceAlerts();
  const savedMine = useMyRace();
  const alerts = example.alerts ? NO_ALERTS : savedAlerts;
  const myRace = example.mine ? "" : savedMine;
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  // 동네·위치를 모르면 거리를 잴 수 없으니 늘 날짜순(기본 정렬 그대로).
  const sort: Sort = nation ? "date" : sortPick ?? "near";
  const thisMonth = monthKey(today);
  const month = monthPick ?? thisMonth;

  const items: Item[] = useMemo(() => rows.map((race) => ({
    ...race,
    badge: raceBadge(race, today),
    km: distanceKm(spot, race),
    // 달력 칸 이름 = 지역 + 종류("하남 트레일" · "인천 하프", v2 5 대회 B-7). 폰은 지역만.
    short: raceCellName(race),
    tiny: raceCellTiny(race),
  })), [rows, today, spot]);
  const dated = useMemo(() => items.filter((race) => race.date), [items]);
  const lastMonth = useMemo(() => dated.reduce((max, race) => (monthKey(race.date!) > max ? monthKey(race.date!) : max), thisMonth), [dated, thisMonth]);

  // 고르기 조각. 개수를 셀 때는 그 고르기만 바꿔 넣는다.
  const okWhere = (race: Item, value: Where = where) => value === "all" || (value === "near" ? race.km <= NEAR_KM : race.sido === value);
  const okGroups = (race: Item, value: DistanceGroup[] = groups) => !value.length || race.distances.some((item) => value.includes(item.group));
  const okOpen = (race: Item, value: boolean = openOnly) => !value || isOpen(race);
  const okQ = (race: Item) => matchQ(race, q);
  const pass = (race: Item) => okWhere(race) && okGroups(race) && okOpen(race) && okQ(race);
  const inMonth = dated.filter((race) => monthKey(race.date!) === month && okQ(race));
  // 목록 보기·찾기: 달과 상관없이 오늘부터 다가오는 대회 전부. 곧 나올 대회 탭: 날짜 발표 전 대회 전부.
  const allTime = view === "list" || Boolean(q);
  const upcomingAll = useMemo(() => dated.filter((race) => !isEnded(race)), [dated]);
  const tbaAll = useMemo(() => items.filter((race) => !race.date), [items]);
  const tbaOn = tab === "tba";
  // 개수 칩은 "지금 보이는 목록" 기준(이번 달, 끝난 대회 빼고, 날을 고르면 그날 · 목록 보기·찾기는 다가오는 전부 · 곧 나올 탭은 그 대회들).
  const countScope = tbaOn ? tbaAll.filter(okQ) : allTime ? upcomingAll.filter(okQ) : inMonth.filter((race) => (day ? race.date === day : !isEnded(race)));
  const tabCount = { dated: upcomingAll.filter(okQ).length, tba: tbaAll.filter(okQ).length };
  const tbaShown = tbaAll.filter((race) => okWhere(race) && okGroups(race) && okQ(race));
  const countBy = (test: (race: Item) => boolean) => countScope.filter(test).length;

  // 가까운 순 = 정말 거리순(12/9: 상태 묶음 먼저라 8km 대회가 맨 밑에 있었음). 같은 거리면 빠른 날.
  const byNear = (a: Item, b: Item) => a.km - b.km || a.date!.localeCompare(b.date!);
  const byDate = (a: Item, b: Item) => a.date!.localeCompare(b.date!) || sink(a) - sink(b) || a.km - b.km;
  // 달력 칸 안 이름: 접수 가능한 대회 먼저, 그 안에서 가까운 대회.
  const byCell = (a: Item, b: Item) => sink(a) - sink(b) || a.km - b.km || a.name.localeCompare(b.name);
  const order = sort === "near" ? byNear : byDate;

  // 달력: 고르기에 맞는 그달 대회(지난 날은 흐리게). 목록: 고른 날 → 그날 전부, 아니면 오늘부터(끝난 대회는 맨 밑에 접음).
  const calAll = inMonth.filter(pass);
  const ended = day || allTime ? [] : calAll.filter(isEnded).sort(byDate);
  const shown = (allTime ? upcomingAll.filter(pass) : day ? calAll.filter((race) => race.date === day) : calAll.filter((race) => !isEnded(race))).sort(order);
  const listed = showEnded ? [...shown, ...ended] : shown;

  const filtered = where !== "all" || groups.length > 0 || (openOnly && !tbaOn);
  const reset = () => { setWhere("all"); setGroups([]); setOpenOnly(false); };
  const chooseView = (next: View) => { setView(next); setDay(null); setShowEnded(false); };
  const todayRaces = dated.filter((race) => race.date === today);
  const goMonth = (next: string) => { setMonthPick(next === thisMonth ? null : next); setDay(null); setShowEnded(false); };

  const toggleAlert = (race: Item) => {
    if (alerts.includes(race.id)) { setRaceAlerts(alerts.filter((id) => id !== race.id)); toast(`알림 끔 · ${race.name}`); return; }
    if (alerts.length >= ALERT_LIMIT) { toast(`무료 알림 ${ALERT_LIMIT}개까지 · ${premiumHas(PREMIUM_LIMITS.raceAlerts)}(곧 오픈)`); return; }
    setRaceAlerts([...alerts, race.id]);
    toast(`접수 알림 ${alerts.length + 1}/${ALERT_LIMIT} · 실제 알림은 앱에서`);
  };

  // 달력 칸(일요일 시작). 접으면 고른 날(없으면 오늘, 그것도 아니면 첫 대회 날)이 있는 한 주만.
  const weeks = useMemo(() => {
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
    const total = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const cells = [...Array<string | null>(first).fill(null), ...Array.from({ length: total }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  }, [month]);
  const focusDay = day ?? (monthKey(today) === month ? today : calAll[0]?.date ?? `${month}-01`);
  const focusWeek = Math.max(0, weeks.findIndex((week) => week.includes(focusDay)));
  const byDay = new Map<string, Item[]>();
  for (const race of [...calAll].sort(byCell)) byDay.set(race.date!, [...(byDay.get(race.date!) ?? []), race]);

  // 고른 대회: PC 오른쪽 칸은 고른 것(없으면 목록 첫 대회 = 가장 가까운·빠른 대회), 태블릿·폰은 누를 때만 시트.
  const picked = (sel ? items.find((race) => race.id === sel) : null) ?? null;
  const panelRace = picked ?? shown.find((race) => race.badge.key !== "closed") ?? shown[0] ?? null;
  const mine = myRace ? items.find((race) => race.id === myRace) ?? null : null;
  const wide = () => window.matchMedia("(min-width: 1024px)").matches;
  const scrollToList = () => requestAnimationFrame(() => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("rc-list")?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  });
  const pick = (race: Item) => { setSel(race.id); if (!wide()) setSheet(true); };
  const rowClick = (race: Item) => (event: MouseEvent) => { if ((event.target as HTMLElement).closest("a, button")) return; pick(race); };
  // 달력 칸 안 이름: 그날 목록 + 오른쪽 칸 그 대회, 목록이 보이게 내려 준다(시트는 띄우지 않음 — 바로 아래 목록에서 본다).
  const pickFromCal = (race: Item) => { setDay(race.date!); setSel(race.id); setShowEnded(false); scrollToList(); };
  const pickDay = (iso: string) => {
    const next = day === iso ? null : iso;
    setDay(next); setShowEnded(false);
    if (next) { setSel(null); if (!wide()) scrollToList(); }
  };
  const toggleMine = (race: Item) => {
    if (myRace === race.id) { setMyRace(""); toast("내 대회 지움"); return; }
    setMyRace(race.id);
    toast(`내 대회 · ${race.name}`);
  };

  // 머리줄 "마감 임박"과 곁 칸은 같은 목록(마감 7일 안, 대회 달과 상관없이).
  const closing = useMemo(() => dated.filter((race) => race.badge.key === "closing").sort((a, b) => a.regClose!.localeCompare(b.regClose!)), [dated]);
  const alertRaces = alerts.map((id) => items.find((race) => race.id === id)!).filter(Boolean);

  // 지도(네이버 지도, 열쇠가 없으면 그린 지도): 전국이면 시·도마다 묶음 핀(누르면 그 지역만),
  // 시·도를 고르면 시·군·구마다 핀(대회 하나면 누르면 오른쪽 칸에 열림, 여럿이면 숫자 묶음).
  const bySido = where === "all" || where === "near";
  const spotMap = new Map<string, MapPin & { races: Item[] }>();
  for (const race of shown) {
    const key = bySido ? race.sido : placeText(race);
    const at = bySido ? sidoLabelPoint(race.sido) ?? race : race;
    const pin = spotMap.get(key) ?? { id: `${bySido ? "sido" : "city"}:${key}`, lat: at.lat, lng: at.lng, label: key, count: 0, races: [] };
    pin.races.push(race);
    pin.count = pin.races.length; pin.label = `${key} 대회 ${pin.count}개`;
    spotMap.set(key, pin);
  }
  const spots = [...spotMap.values()].map(({ races, ...pin }) => (!bySido && races.length === 1 ? { ...pin, count: undefined, id: races[0].id, label: `${races[0].name} · ${pin.label.replace(/ 대회 1개$/, "")}` } : pin));
  const onSpot = (id: string) => {
    if (id.startsWith("sido:")) { setWhere(id.slice(5) as SidoName); return; }
    const race = id.startsWith("city:") ? spotMap.get(id.slice(5))?.races[0] : items.find((item) => item.id === id);
    if (race) pick(race);
  };

  const listTitle = q ? `"${query.trim()}"` : day ? dayLabel(day) : allTime ? "다가오는" : `${Number(month.slice(5))}월${month === thisMonth ? " 다가오는" : ""}`;
  const kmText = (race: Item) => (race.km < 5 ? "내 동네" : units.kmText(race.km));
  const whereName = (value: Where) => (value === "all" ? "전국" : value === "near" ? `내 근처 ${units.kmText(NEAR_KM)}` : value);
  // 지역 상자: 지금 고른 것과 대회가 있는 곳을 위에, 0인 시·도는 아래 묶음으로(12/9: 0인 칸이 16개 섞여 있었음).
  const whereCount = (value: Where) => countBy((race) => okWhere(race, value) && okGroups(race) && okOpen(race));
  const whereList = (["all", ...(nation ? [] : ["near" as const]), ...SIDO_NAMES] as Where[]).map((value) => ({ value, n: tbaOn ? countBy((race) => okWhere(race, value) && okGroups(race)) : whereCount(value) }));
  const whereLive = whereList.filter((item) => item.n > 0 || item.value === "all" || item.value === "near" || item.value === where);
  const whereZero = whereList.filter((item) => !whereLive.includes(item));
  // 거리 칩: 0개인 칩은 숨긴다(눌러 둔 칩은 남김, 12/9 "0개 칩 숨김").
  const distChips = DISTANCE_GROUPS.map((group) => ({ ...group, n: countBy((race) => okWhere(race) && okGroups(race, [group.key]) && (tbaOn || okOpen(race))) }))
    .filter((group) => group.n > 0 || groups.includes(group.key));

  // 정렬: 동네·위치를 모를 때 "가까운 순"을 누르면 그때만 위치를 한 번 묻는다. 막혀 있으면 동네 고르기 창(허락하는 법·직접 고르기).
  const asking = loc.status === "asking";
  const chooseSort = (next: Sort) => {
    setLocSay(null);
    if (next === "date" || !nation) { setSortPick(next); return; }
    if (!WEB_LOCATE_ENABLED || loc.status === "unsupported" || loc.status === "denied") {
      setLocSay(LOC_SAY[!WEB_LOCATE_ENABLED ? "off" : loc.status]);
      openOverlay("region");
      return;
    }
    void findMyRegion().then((result) => {
      if (result.ok) { setHere({ key: result.region.key, ...result.point }); setSortPick("near"); return; }
      setLocSay(LOC_SAY[result.reason] ?? LOC_SAY.error);
      if (result.reason === "denied") openOverlay("region");
    });
  };

  // 결과 0개: 버튼 하나(막다른 길 금지 · ④-7). 날을 골랐으면 날 지우기 → 지역을 넓히면 있으면 전국으로 → 같은 고르기로 대회가 있는 다음 달 → 고르기 풀기 → 날짜 발표 전 대회.
  const nextMonthWith = (test: (race: Item) => boolean) => {
    for (let key = addMonth(month, 1); key <= lastMonth; key = addMonth(key, 1)) {
      const n = dated.filter((race) => monthKey(race.date!) === key && !isEnded(race) && test(race)).length;
      if (n) return { key, n };
    }
    return null;
  };
  const openTba = () => { setTab("tba"); setDay(null); };
  const emptyFix = (): { label: string; run: () => void } => {
    if (day) return { label: "다른 날도 보기", run: () => setDay(null) };
    if (q && tabCount.tba) return { label: `곧 나올 대회 · ${tabCount.tba}개`, run: openTba };
    if (q) return { label: "모든 대회 보기", run: () => setQuery("") };
    const wide = where !== "all" ? countScope.filter((race) => okGroups(race) && okOpen(race)).length : 0;
    if (wide) return { label: `전국으로 넓히기 · ${wide}개`, run: () => setWhere("all") };
    const later = nextMonthWith(pass);
    if (later) return { label: `${Number(later.key.slice(5))}월 보기 · ${later.n}개`, run: () => goMonth(later.key) };
    if (filtered) return { label: "고르기 풀기", run: reset };
    return { label: "날짜 발표 전 대회 보기", run: openTba };
  };
  const emptyTitle = filtered ? "맞는 대회가 없어요" : `${Number(month.slice(5))}월에 남은 대회가 없어요`;
  const emptyText = filtered
    ? [where !== "all" ? whereName(where) : null, ...groups.map((key) => DISTANCE_GROUPS.find((group) => group.key === key)?.label), openOnly ? "접수 중만" : null, day ? dayLabel(day) : `${Number(month.slice(5))}월`].filter(Boolean).join(" · ")
    : "다른 달이나 날짜 발표 전 대회를 볼 수 있어요";

  return (
    <>
      <header className="ui-head rc-head">
        <div>
          <h1 id="page-title">대회</h1>
          <div className="rc-where">
            <IconPin size={15} />
            {nation
              ? <button type="button" className="rc-where-btn" onClick={() => openOverlay("region")}>동네 고르기</button>
              : <><span><b>{region.label}</b> 기준 · {sort === "near" ? "가까운 대회부터" : "날짜순"}</span><button type="button" className="rc-where-btn" onClick={() => openOverlay("region")}>바꾸기</button></>}
            {/* §47 현재 위치: 켜면 그 동네가 기준(위치는 이 브라우저 안에서만 쓰고 보내거나 저장하지 않음). */}
            <LocateChip className="rc-loc" />
          </div>
        </div>
        <div className="ui-head-actions">
          {mine?.date && <A className="rc-mine-chip" href={`/races/${mine.id}/`}>내 대회 <b className="num">{daysUntil(mine.date, today) > 0 ? `D-${daysUntil(mine.date, today)}` : daysUntil(mine.date, today) === 0 ? "D-DAY" : "끝남"}</b></A>}
          {!tbaOn && <Segmented label="보기 방식" options={VIEWS} value={view} onChange={chooseView} />}
        </div>
      </header>

      <label className="rc-search">
        <IconSearch size={18} />
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setDay(null); }} placeholder="대회 이름 · 지역" aria-label="대회 찾기" enterKeyHint="search" autoComplete="off" />
      </label>

      <div className="rc-pick" role="group" aria-label="대회 고르기">
        <label className="rc-pick-where">
          <span>지역</span>
          <select className="ui-select" aria-label="지역 고르기" value={where} onChange={(event) => setWhere(event.target.value as Where)}>
            {whereLive.map((item) => <option key={item.value} value={item.value}>{whereName(item.value)} {item.n}</option>)}
            {whereZero.length > 0 && <optgroup label="이 달 대회 없음">{whereZero.map((item) => <option key={item.value} value={item.value}>{whereName(item.value)} {item.n}</option>)}</optgroup>}
          </select>
        </label>
        <span className="rc-pick-bar" aria-hidden="true" />
        {distChips.map((group) => (
          <button key={group.key} type="button" className="ui-dist rc-dchip" data-g={group.key} data-zero={!group.n || undefined} aria-pressed={groups.includes(group.key)} onClick={() => setGroups((now) => (now.includes(group.key) ? now.filter((key) => key !== group.key) : [...now, group.key]))}>{group.label}<small className="num">{group.n}</small></button>
        ))}
        {!tbaOn && <span className="rc-pick-bar" aria-hidden="true" />}
        {!tbaOn && <button type="button" className="rc-openonly" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}><i aria-hidden="true" />접수 중만<small className="num">{countBy((race) => okWhere(race) && okGroups(race) && isOpen(race))}</small></button>}
        {filtered && <button type="button" className="rc-reset" onClick={reset}>처음대로</button>}
      </div>

      <div className="rc-tabs" role="tablist" aria-label="대회 묶음">
        <button type="button" role="tab" id="rc-tab-dated" className="rc-tab" aria-selected={!tbaOn} aria-controls="rc-panel" onClick={() => setTab("dated")}>날짜 나온 대회<b className="num">{tabCount.dated}</b></button>
        <button type="button" role="tab" id="rc-tab-tba" className="rc-tab" aria-selected={tbaOn} aria-controls="rc-panel" onClick={openTba}>곧 나올 대회<b className="num">{tabCount.tba}</b></button>
      </div>

      <div id="rc-panel" role="tabpanel" aria-labelledby={tbaOn ? "rc-tab-tba" : "rc-tab-dated"}>
      {tbaOn ? (
        <section className="rc-list rc-tbalist" aria-labelledby="rc-tba-title">
          <div className="rc-count" role="status"><h2 id="rc-tba-title" className="ui-h2">곧 나올 대회 <b className="num">{tbaShown.length}</b>개</h2></div>
          {tbaShown.length ? <TbaList races={tbaShown} /> : <EmptyState className="rc-empty" headingLevel={3} icon={<IconCalendar size={26} />} title="맞는 대회가 없어요" text={query.trim() || whereName(where)} action={<Button variant="primary" onClick={() => { reset(); setQuery(""); }}>모든 대회 보기</Button>} />}
        </section>
      ) : <>
      {todayRaces.length > 0 && (
        <p className="rc-todayband"><b>오늘 열리는 대회 {todayRaces.length}</b>{todayRaces.slice(0, 3).map((race) => <A key={race.id} href={`/races/${race.id}/`}>{race.name}<small>{placeText(race)}</small></A>)}{todayRaces.length > 3 && <button type="button" onClick={() => { setMonthPick(null); setDay(today); scrollToList(); }}>+{todayRaces.length - 3}</button>}</p>
      )}

      {view !== "list" && <div className="rc-top">
        {view === "calendar" ? (
          <Card as="section" className="rc-cal" aria-labelledby="rc-cal-title" data-folded={folded || undefined}>
            <div className="rc-cal-head">
              <button type="button" className="rc-cal-nav" onClick={() => goMonth(addMonth(month, -1))} disabled={month <= thisMonth} aria-label="지난달"><IconChevronLeft size={18} /></button>
              <h2 id="rc-cal-title">{monthLabel(month)}</h2>
              <button type="button" className="rc-cal-nav" onClick={() => goMonth(addMonth(month, 1))} disabled={month >= lastMonth} aria-label="다음 달"><IconChevronRight size={18} /></button>
              <button type="button" className="rc-cal-this" onClick={() => goMonth(thisMonth)} disabled={month === thisMonth}>이번 달</button>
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
                        {/* 칸 전체 = 그날 목록 보기. 폰은 이 단추 안의 짧은 이름(2자)을 보고 누른다. */}
                        <button type="button" className="rc-cal-hit" aria-pressed={day === iso} aria-label={`${dayLabel(iso)} 대회 ${here.length}개 보기`} onClick={() => pickDay(iso)}>
                          {num}
                          <span className="rc-cal-tiny" aria-hidden="true">{here.slice(0, 2).map((race) => <i key={race.id} data-k={race.badge.key}>{race.tiny}</i>)}{here.length > 2 && <em>+{here.length - 2}</em>}</span>
                        </button>
                        {/* PC·태블릿: 칸 안에 대회 이름(누르면 그 대회). */}
                        <span className="rc-cal-names">
                          {here.slice(0, CELL_NAMES).map((race) => (
                            <button key={race.id} type="button" className="rc-cal-name" data-k={race.badge.key} data-sel={panelRace?.id === race.id && day === iso ? "" : undefined} title={race.name} aria-label={`${race.name} · ${race.badge.label}`} onClick={() => pickFromCal(race)}>{race.short}</button>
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
            <div className="rc-map-box"><WebMap pins={spots} selectedId={bySido ? null : panelRace?.id ?? null} onSelect={onSpot} fit={bySido ? "korea" : "pins"} sido={bySido ? null : where} label={`${listTitle} 대회 지도. ${spots.length}곳에서 대회 ${shown.length}개`} /></div>
            <p className="rc-map-note"><IconPin size={15} />{bySido ? "숫자 = 시·도별 대회 수 · 누르면 그 지역만" : "핀을 누르면 오른쪽에 대회"}</p>
          </Card>
        )}

        <aside className="rc-side" aria-label="마감 임박 · 내 대회">
          <Card as="section" className="rc-sc" aria-labelledby="rc-closing">
            <h2 id="rc-closing" className="rc-sc-t"><span className="ic"><IconClock size={16} /></span>접수 마감 임박<small>{CLOSING_DAYS}일 안</small></h2>
            {closing.length ? <ul>{closing.slice(0, 4).map((race) => {
              const left = daysUntil(race.regClose!.slice(0, 10), today);
              return <li key={race.id}><A href={`/races/${race.id}/`}><em className="num rc-hotnum">{left === 0 ? "오늘" : `D-${left}`}</em><span><b>{race.name}</b><small>{closeText(race.regClose!)} 마감 · {placeText(race)}</small></span></A></li>;
            })}</ul> : <p className="rc-sc-none">{CLOSING_DAYS}일 안 마감 없음</p>}
          </Card>
          <Card as="section" className="rc-sc rc-minec" aria-labelledby="rc-mine">
            <h2 id="rc-mine" className="rc-sc-t"><span className="ic"><IconFlag size={16} /></span>내 대회 · 알림{alerts.length > 0 && <small className="num">알림 {alerts.length}/{ALERT_LIMIT}</small>}</h2>
            <ul>
              {mine ? <li><A href={`/races/${mine.id}/`}><em className="num rc-minenum">{mine.date ? (daysUntil(mine.date, today) >= 0 ? `D-${daysUntil(mine.date, today)}` : "끝남") : "미정"}</em><span><b>{mine.name}</b><small>내 대회 · {mine.date ? `${formatShortDay(mine.date)} ${weekday(mine.date)}` : "날짜 공개 전"}</small></span></A></li>
                : <li className="rc-mine-empty"><IconFlag size={16} />내 대회 정하기</li>}
              {alertRaces.filter((race) => race.id !== mine?.id).map((race) => <li key={race.id}><A href={`/races/${race.id}/`}><em className="rc-bellmark" aria-label="알림 켬"><IconBell size={15} /></em><span><b>{race.name}</b><small>{race.badge.label} · {placeText(race)}</small></span></A></li>)}
            </ul>
          </Card>
        </aside>
      </div>}

      <section className="rc-list" id="rc-list" aria-labelledby="rc-list-title">
        <div className="rc-count" role="status">
          <h2 id="rc-list-title" className="ui-h2">{listTitle} 대회 <b className="num">{shown.length}</b>개</h2>
          {day && <button type="button" className="rc-daychip" onClick={() => setDay(null)} aria-label={`${dayLabel(day)} 고른 것 지우기`}>{dayLabel(day)}<IconClose size={14} /></button>}
          <span className="rc-count-r"><Segmented label="정렬" options={SORTS} value={sort} onChange={chooseSort} /></span>
        </div>
        {(asking || locSay) && <p className="rc-locsay" role="status">{asking ? "내 위치로 가까운 대회를 찾는 중 · 찾은 동네 이름만 기억해요" : locSay}</p>}

        <div className="rc-body">
          <div className="rc-main">
            {listed.length > 0 && <Card flush className="rc-table">
              <table>
                <caption className="sr-only">{listTitle} 대회 목록</caption>
                <thead><tr><th scope="col">날짜</th><th scope="col">대회 · 종목</th><th scope="col">접수 · 마감일</th><th scope="col"><span className="sr-only">접수 </span>알림</th></tr></thead>
                <tbody>
                  {listed.map((race) => (
                    <tr key={race.id} id={`rc-row-${race.id}`} data-ended={isEnded(race) || undefined} data-closed={race.badge.key === "closed" || undefined} data-date={race.date} data-sel={panelRace?.id === race.id || undefined} onClick={rowClick(race)}>
                      <th scope="row" className="rc-td-date"><b className="num">{formatShortDay(race.date!)}</b><small data-wd={wdIndex(race.date!)}>{weekday(race.date!)}</small>{race.date === today && <em>오늘</em>}</th>
                      <td className="rc-td-name"><a href={`/races/${race.id}/`}>{race.name}</a><Dists race={race} />{race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}<Stale race={race} today={today} /><small className="rc-td-place">{placeText(race)}{nation ? "" : ` · ${kmText(race)}`}</small></td>
                      <td className="rc-td-reg"><RegCell race={race} /></td>
                      <td className="rc-td-bell"><Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>}

            <div className="rc-cards">
              {listed.map((race) => (
                <article key={race.id} className="rc-card" data-ended={isEnded(race) || undefined} data-closed={race.badge.key === "closed" || undefined} onClick={rowClick(race)}>
                  <p className="rc-card-day"><b className="num" data-wd={wdIndex(race.date!)}>{formatShortDay(race.date!)} {weekday(race.date!)}</b>{race.date === today && <em>오늘</em>}{!nation && <span>{kmText(race)}</span>}</p>
                  <a href={`/races/${race.id}/`} className="rc-card-link"><b>{race.name}</b></a>
                  <p className="rc-card-meta"><RegCell race={race} /></p>
                  <p className="rc-card-foot"><span>{placeText(race)}</span><span className="rc-card-fee">{race.feeFrom != null ? `${won(race.feeFrom)}~` : "참가비 공개 전"}</span></p>
                  <Dists race={race} />
                  {race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}
                  <Stale race={race} today={today} />
                  <Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} />
                </article>
              ))}
            </div>

            {!shown.length && (() => {
              const fix = emptyFix();
              return <EmptyState className="rc-empty" headingLevel={3} icon={<IconCalendar size={26} />} title={emptyTitle} text={emptyText} action={<Button variant="primary" onClick={fix.run}>{fix.label}</Button>} />;
            })()}
            <p className="rc-note">대회 날짜·접수 일정은 공식 사이트에서 확인한 것만 담아요 · 확인한 날은 대회마다 적어요 · 공식 사이트가 바뀌었는지 매일 살펴요</p>
            {ended.length > 0 && (
              <button type="button" className="rc-ended-btn" aria-expanded={showEnded} onClick={() => setShowEnded(!showEnded)}>이번 달 끝난 대회 <b className="num">{ended.length}</b>개 {showEnded ? "접기" : "보기"}<IconChevronDown size={15} /></button>
            )}
          </div>
          <RacePanel race={panelRace} today={today} alertOn={panelRace ? alerts.includes(panelRace.id) : false} onAlert={() => panelRace && toggleAlert(panelRace)} mine={Boolean(panelRace && myRace === panelRace.id)} onMine={() => panelRace && toggleMine(panelRace)} onClose={() => setSel(null)} />
        </div>
        <RaceSheet open={sheet} race={picked} today={today} alertOn={picked ? alerts.includes(picked.id) : false} onAlert={() => picked && toggleAlert(picked)} mine={Boolean(picked && myRace === picked.id)} onMine={() => picked && toggleMine(picked)} onClose={() => setSheet(false)} />
      </section>
      </>}
      </div>
    </>
  );
}

/** "곧 나올 대회" 탭: 날짜 발표 전 대회를 시·도마다 펼쳐 둔다(접지 않음). 카드 = 지난 대회 달·날(연도까지) · 이름 · 지역 · 종목. 지난 대회 날짜가 없으면 "미정". */
function TbaList({ races }: { races: Item[] }) {
  const groups = new Map<string, Item[]>();
  for (const race of races) groups.set(race.sido, [...(groups.get(race.sido) ?? []), race]);
  const order = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const season = (race: Item) => race.prevDate?.slice(5) ?? "99";
  return (
    <div className="rc-tba">
      {order.map(([sido, list]) => (
        <section key={sido} className="rc-tba-g" aria-labelledby={`rc-tba-${sido}`}>
          <h3 id={`rc-tba-${sido}`}>{sido}<b className="num">{list.length}</b></h3>
          <ul>
            {[...list].sort((a, b) => season(a).localeCompare(season(b)) || a.name.localeCompare(b.name)).map((race) => (
              <li key={race.id} className="rc-tba-card">
                <p className="rc-tba-when">{race.prevDate ? <><b className="num">{Number(race.prevDate.slice(5, 7))}월</b><small>지난 대회</small><small>{formatDotDay(race.prevDate)}</small></> : <b>미정</b>}</p>
                <a href={`/races/${race.id}/`} className="rc-tba-link"><b>{race.name}</b><small>{placeText(race)}</small></a>
                <Dists race={race} max={3} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
