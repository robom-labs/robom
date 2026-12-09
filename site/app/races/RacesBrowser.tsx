"use client";
// 대회 찾기(REVISION §53, 12/8 밤 피리님): 한 질문 "내 근처에서 언제 어떤 대회가 있지?"
// 위: 고르기 한 줄(지역 · 거리 · 접수 중만) → 달력(칸 안에 대회 이름 3개 + "+N개") | 곁 칸(마감 임박 · 내 대회)
// → 바로 아래 목록(처음 = 오늘부터 이번 달 대회 전부, 내 동네·위치가 있으면 가까운 순) | 오른쪽 "고른 대회" 칸.
// 칸 안 이름을 누르면 오른쪽 칸이 그 대회로, 아래 목록이 그날로 바뀌고 목록이 보이게 내려 준다. 목록·오른쪽 칸의 대회 이름 = 상세 링크.
// 모두 브라우저 안에서만 움직인다(위치는 lib/region-store, 서버로 보내지 않음).
import { Fragment, useMemo, useState, type MouseEvent } from "react";
import { LocateChip } from "@/components/region/LocateChip";
import { IconBell, IconCalendar, IconChevronDown, IconChevronLeft, IconChevronRight, IconClock, IconClose, IconFlag, IconMap, IconPin } from "@/components/icons";
import { sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapPin } from "@/components/WebMap";
import { A, Card, DistanceChip, Segmented, toast } from "@/components/ui";
import { DISTANCE_GROUPS, ORGANIZER_CHECK_NOTE, type DistanceGroup, type RaceRow } from "@/data/races";
import { distanceKm, isNation, SIDO_NAMES, type SidoName } from "@/data/regions";
import { openOverlay } from "@/components/shell/overlay-bus";
import { daysUntil, formatShortDay, monthKey, monthLabel, weekday } from "@/lib/dates";
import { setMyRace, setRaceAlerts, useMyRace, useRaceAlerts } from "@/lib/race-prefs";
import { shortRaceName } from "@/lib/race-short-name";
import { useRegion } from "@/lib/region-store";
import { PREMIUM_LIMITS, premiumHas, won } from "@/lib/site";
import { useToday } from "@/lib/use-today";
import { RacePanel, RaceSheet } from "./RacePanel";
import { CLOSING_DAYS, closeText, raceBadge, regLine, type Badge } from "./race-status";

type View = "calendar" | "map";
type Where = "all" | "near" | SidoName;
type Sort = "date" | "near";
type Item = RaceRow & { badge: Badge; km: number; short: string; tiny: string };

/** 무료 대회 접수 알림 개수(24판 §0). 웹은 미리 보기: 이 브라우저에만 기억하고, 진짜 알림은 앱에서 온다. */
const ALERT_LIMIT = 3;
/** "내 근처" = 내 동네(현재 위치)에서 곧은 거리 이만큼 안. */
const NEAR_KM = 50;
/** 달력 칸 안 이름 수(넘치면 "+N개"). 폰은 2개. */
const CELL_NAMES = 3;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const VIEWS = [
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
/** 끝나지 않은 대회 먼저, 그다음 접수 가능한 대회 먼저. */
const sink = (race: Item) => (race.badge.key === "ended" ? 3 : race.badge.key === "closed" ? 2 : isOpen(race) ? 0 : 1);

function Dists({ race, max = 4 }: { race: RaceRow; max?: number }) {
  if (!race.distances.length) return <span className="rc-none-chip">종목 공개 전</span>;
  return <span className="rc-dists">{race.distances.slice(0, max).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}{race.distances.length > max && <span className="ui-meta">+{race.distances.length - max}</span>}</span>;
}

/** "A · B" 글을 조각마다 한 덩어리로(조각 안에서는 꺾지 않음) → 꺾이면 " · " 자리에서만. */
function Parts({ text }: { text: string }) {
  const parts = text.split(" · ");
  return <>{parts.map((part, index) => <Fragment key={index}>{index > 0 && " "}<span className="rc-part">{part}{index < parts.length - 1 && " ·"}</span></Fragment>)}</>;
}

function BadgeView({ badge }: { badge: Badge }) {
  return <span className="rc-badge" data-k={badge.key}>{badge.label}</span>;
}

function Bell({ race, on, onToggle }: { race: Item; on: boolean; onToggle: (race: Item) => void }) {
  if (race.badge.key === "ended" || race.badge.key === "closed") return <span className="rc-bell-none" aria-hidden="true" />;
  return (
    <button type="button" className="rc-bell" aria-pressed={on} onClick={() => onToggle(race)} aria-label={`${race.name} 접수 알림 ${on ? "끄기" : "켜기"}`} title="접수 알림">
      <IconBell size={17} />
    </button>
  );
}

export function RacesBrowser({ rows }: { rows: RaceRow[] }) {
  const today = useToday();
  const region = useRegion();
  // 동네·현재 위치가 없으면("전국") 거리 글을 쓰지 않고 날짜순. 있으면 처음 정렬이 가까운 순.
  const nation = isNation(region);
  const [view, setView] = useState<View>("calendar");
  const [monthPick, setMonthPick] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [where, setWhere] = useState<Where>("all");
  const [groups, setGroups] = useState<DistanceGroup[]>([]);
  const [openOnly, setOpenOnly] = useState(false);
  const [sortPick, setSortPick] = useState<Sort | null>(null);
  const [folded, setFolded] = useState(false);
  const [showEnded, setShowEnded] = useState(false);
  const alerts = useRaceAlerts();
  const myRace = useMyRace();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  const sort: Sort = sortPick ?? (nation ? "date" : "near");
  const thisMonth = monthKey(today);
  const month = monthPick ?? thisMonth;

  const items: Item[] = useMemo(() => rows.map((race) => ({
    ...race,
    badge: raceBadge(race, today),
    km: distanceKm(region, race),
    short: shortRaceName(race.name, 4.5),
    tiny: shortRaceName(race.name, 2.5),
  })), [rows, today, region]);
  const dated = useMemo(() => items.filter((race) => race.date), [items]);
  const lastMonth = useMemo(() => dated.reduce((max, race) => (monthKey(race.date!) > max ? monthKey(race.date!) : max), thisMonth), [dated, thisMonth]);

  // 고르기 조각. 개수를 셀 때는 그 고르기만 바꿔 넣는다.
  const okWhere = (race: Item, value: Where = where) => value === "all" || (value === "near" ? race.km <= NEAR_KM : race.sido === value);
  const okGroups = (race: Item, value: DistanceGroup[] = groups) => !value.length || race.distances.some((item) => value.includes(item.group));
  const okOpen = (race: Item, value: boolean = openOnly) => !value || isOpen(race);
  const pass = (race: Item) => okWhere(race) && okGroups(race) && okOpen(race);
  const inMonth = dated.filter((race) => monthKey(race.date!) === month);
  // 개수 칩은 "지금 보이는 목록" 기준(이번 달, 끝난 대회 빼고, 날을 고르면 그날).
  const countScope = inMonth.filter((race) => (day ? race.date === day : !isEnded(race)));
  const countBy = (test: (race: Item) => boolean) => countScope.filter(test).length;

  const byNear = (a: Item, b: Item) => sink(a) - sink(b) || a.km - b.km || a.date!.localeCompare(b.date!);
  const byDate = (a: Item, b: Item) => a.date!.localeCompare(b.date!) || sink(a) - sink(b) || a.km - b.km;
  const order = sort === "near" ? byNear : byDate;

  // 달력: 고르기에 맞는 그달 대회(지난 날은 흐리게). 목록: 고른 날 → 그날 전부, 아니면 오늘부터(끝난 대회는 맨 밑에 접음).
  const calAll = inMonth.filter(pass);
  const ended = day ? [] : calAll.filter(isEnded).sort(byDate);
  const shown = (day ? calAll.filter((race) => race.date === day) : calAll.filter((race) => !isEnded(race))).sort(order);
  const listed = showEnded ? [...shown, ...ended] : shown;

  const filtered = where !== "all" || groups.length > 0 || openOnly;
  const reset = () => { setWhere("all"); setGroups([]); setOpenOnly(false); };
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
  for (const race of [...calAll].sort(byNear)) byDay.set(race.date!, [...(byDay.get(race.date!) ?? []), race]);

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

  const listTitle = day ? dayLabel(day) : `${Number(month.slice(5))}월${month === thisMonth ? " 다가오는" : ""}`;
  const kmText = (race: Item) => (race.km < 5 ? "내 동네" : `${Math.round(race.km)}km`);
  const whereOptions: Where[] = ["all", ...(nation ? [] : ["near" as const]), ...SIDO_NAMES];
  const whereName = (value: Where) => (value === "all" ? "전국" : value === "near" ? `내 근처 ${NEAR_KM}km` : value);
  const distChips = DISTANCE_GROUPS.map((group) => ({ ...group, n: countBy((race) => okWhere(race) && okGroups(race, [group.key]) && okOpen(race)) }))
    .filter((group) => group.n > 0 || groups.includes(group.key) || ["full", "half", "10k", "5k", "trail"].includes(group.key));

  return (
    <>
      <header className="ui-head rc-head">
        <div>
          <h1 id="page-title">대회</h1>
          <div className="rc-where">
            <IconPin size={15} />
            {nation
              ? <><span>동네를 고르면 가까운 대회부터 보여 드려요</span><button type="button" className="rc-where-btn" onClick={() => openOverlay("region")}>동네 고르기</button></>
              : <><span><b>{region.label}</b> 기준 · 가까운 대회부터</span><button type="button" className="rc-where-btn" onClick={() => openOverlay("region")}>바꾸기</button></>}
            {/* §47 현재 위치: 켜면 그 동네가 기준(위치는 이 브라우저 안에서만 쓰고 보내거나 저장하지 않음). */}
            <LocateChip className="rc-loc" />
          </div>
        </div>
        <div className="ui-head-actions">
          {mine?.date && <A className="rc-mine-chip" href={`/races/${mine.id}/`}>내 대회 <b className="num">{daysUntil(mine.date, today) > 0 ? `D-${daysUntil(mine.date, today)}` : daysUntil(mine.date, today) === 0 ? "D-DAY" : "끝남"}</b></A>}
          <Segmented label="보기 방식" options={VIEWS} value={view} onChange={setView} />
        </div>
      </header>

      <div className="rc-pick" role="group" aria-label="대회 고르기">
        <label className="rc-pick-where">
          <span>지역</span>
          <select className="ui-select" aria-label="지역 고르기" value={where} onChange={(event) => setWhere(event.target.value as Where)}>
            {whereOptions.map((value) => <option key={value} value={value}>{whereName(value)} {countBy((race) => okWhere(race, value) && okGroups(race) && okOpen(race))}</option>)}
          </select>
        </label>
        <span className="rc-pick-bar" aria-hidden="true" />
        {distChips.map((group) => (
          <button key={group.key} type="button" className="ui-dist rc-dchip" data-g={group.key} data-zero={!group.n || undefined} aria-pressed={groups.includes(group.key)} onClick={() => setGroups((now) => (now.includes(group.key) ? now.filter((key) => key !== group.key) : [...now, group.key]))}>{group.label}<small className="num">{group.n}</small></button>
        ))}
        <span className="rc-pick-bar" aria-hidden="true" />
        <button type="button" className="rc-openonly" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}><i aria-hidden="true" />접수 중만<small className="num">{countBy((race) => okWhere(race) && okGroups(race) && isOpen(race))}</small></button>
        {filtered && <button type="button" className="rc-reset" onClick={reset}>처음대로</button>}
      </div>

      {todayRaces.length > 0 && (
        <p className="rc-todayband"><b>오늘 열리는 대회 {todayRaces.length}</b>{todayRaces.slice(0, 3).map((race) => <A key={race.id} href={`/races/${race.id}/`}>{race.name}<small>{placeText(race)}</small></A>)}{todayRaces.length > 3 && <button type="button" onClick={() => { setMonthPick(null); setDay(today); scrollToList(); }}>+{todayRaces.length - 3}</button>}</p>
      )}

      <div className="rc-top">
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
            <h2 id="rc-mine" className="rc-sc-t"><span className="ic"><IconFlag size={16} /></span>내 대회 · 알림<small className="num">알림 {alerts.length}/{ALERT_LIMIT}</small></h2>
            <ul>
              {mine ? <li><A href={`/races/${mine.id}/`}><em className="num rc-minenum">{mine.date ? (daysUntil(mine.date, today) >= 0 ? `D-${daysUntil(mine.date, today)}` : "끝남") : "미정"}</em><span><b>{mine.name}</b><small>내 대회 · {mine.date ? `${formatShortDay(mine.date)} ${weekday(mine.date)}` : "날짜 공개 전"}</small></span></A></li>
                : <li className="rc-sc-none">대회를 고른 뒤 &lsquo;내 대회로 정하기&rsquo;</li>}
              {alertRaces.filter((race) => race.id !== mine?.id).map((race) => <li key={race.id}><A href={`/races/${race.id}/`}><em className="rc-bellmark" aria-label="알림 켬"><IconBell size={15} /></em><span><b>{race.name}</b><small>{race.badge.label} · {placeText(race)}</small></span></A></li>)}
            </ul>
          </Card>
        </aside>
      </div>

      <section className="rc-list" id="rc-list" aria-labelledby="rc-list-title">
        <div className="rc-count" role="status">
          <h2 id="rc-list-title" className="ui-h2">{listTitle} 대회 <b className="num">{shown.length}</b>개</h2>
          {day && <button type="button" className="rc-daychip" onClick={() => setDay(null)} aria-label={`${dayLabel(day)} 고른 것 지우기`}>{dayLabel(day)}<IconClose size={14} /></button>}
          {!nation && <span className="rc-count-r"><Segmented label="정렬" options={SORTS} value={sort} onChange={setSortPick} /></span>}
        </div>

        <div className="rc-body">
          <div className="rc-main">
            <Card flush className="rc-table">
              <table>
                <caption className="sr-only">{listTitle} 대회 목록</caption>
                <thead><tr><th scope="col">날짜</th><th scope="col">대회 · 종목</th><th scope="col">접수 · 마감일</th><th scope="col"><span className="sr-only">접수 </span>알림</th></tr></thead>
                <tbody>
                  {listed.map((race) => (
                    <tr key={race.id} id={`rc-row-${race.id}`} data-ended={isEnded(race) || undefined} data-closed={race.badge.key === "closed" || undefined} data-date={race.date} data-sel={panelRace?.id === race.id || undefined} onClick={rowClick(race)}>
                      <th scope="row" className="rc-td-date"><b className="num">{formatShortDay(race.date!)}</b><small data-wd={wdIndex(race.date!)}>{weekday(race.date!)}</small>{race.date === today && <em>오늘</em>}</th>
                      <td className="rc-td-name"><a href={`/races/${race.id}/`}>{race.name}</a><Dists race={race} />{race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}<small className="rc-td-place">{placeText(race)}{nation ? "" : ` · ${kmText(race)}`}</small></td>
                      <td className="rc-td-reg"><BadgeView badge={race.badge} /><strong data-hot={race.badge.key === "closing" || undefined}><Parts text={regLine(race, race.badge)} /></strong></td>
                      <td className="rc-td-bell"><Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <div className="rc-cards">
              {listed.map((race) => (
                <article key={race.id} className="rc-card" data-ended={isEnded(race) || undefined} data-closed={race.badge.key === "closed" || undefined} onClick={rowClick(race)}>
                  <p className="rc-card-day"><b className="num" data-wd={wdIndex(race.date!)}>{formatShortDay(race.date!)} {weekday(race.date!)}</b>{race.date === today && <em>오늘</em>}{!nation && <span>{kmText(race)}</span>}</p>
                  <a href={`/races/${race.id}/`} className="rc-card-link"><b>{race.name}</b></a>
                  <p className="rc-card-meta"><BadgeView badge={race.badge} />{race.badge.key !== "ended" && <strong data-hot={race.badge.key === "closing" || undefined}><Parts text={regLine(race, race.badge)} /></strong>}</p>
                  <p className="rc-card-foot"><span>{placeText(race)}</span><span className="rc-card-fee">{race.feeFrom != null ? `${won(race.feeFrom)}~` : "참가비 공개 전"}</span></p>
                  <Dists race={race} />
                  {race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}
                  <Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} />
                </article>
              ))}
            </div>

            {!shown.length && (
              <p className="rc-none">
                {filtered ? <>맞는 대회가 없어요 <button type="button" className="rc-reset" onClick={reset}>처음대로</button></>
                  : month < lastMonth ? <>{Number(month.slice(5))}월에 남은 대회가 없어요 <button type="button" className="rc-reset" onClick={() => goMonth(addMonth(month, 1))}>다음 달 보기</button></>
                    : "남은 대회가 없어요"}
              </p>
            )}
            {ended.length > 0 && (
              <button type="button" className="rc-ended-btn" aria-expanded={showEnded} onClick={() => setShowEnded(!showEnded)}>이번 달 끝난 대회 <b className="num">{ended.length}</b>개 {showEnded ? "접기" : "보기"}<IconChevronDown size={15} /></button>
            )}
          </div>
          <RacePanel race={panelRace} today={today} alertOn={panelRace ? alerts.includes(panelRace.id) : false} onAlert={() => panelRace && toggleAlert(panelRace)} mine={Boolean(panelRace && myRace === panelRace.id)} onMine={() => panelRace && toggleMine(panelRace)} onClose={() => setSel(null)} />
        </div>
        <RaceSheet open={sheet} race={picked} today={today} alertOn={picked ? alerts.includes(picked.id) : false} onAlert={() => picked && toggleAlert(picked)} mine={Boolean(picked && myRace === picked.id)} onMine={() => picked && toggleMine(picked)} onClose={() => setSheet(false)} />
      </section>
    </>
  );
}
