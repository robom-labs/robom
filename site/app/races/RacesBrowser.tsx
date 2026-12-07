"use client";
// 대회 찾기(24판, 보드 PcRaces·Races): 달력이 먼저다. 위 달력(날마다 대회 수 · 마감 임박 빨간 점)에서 날짜를 누르면
// 아래 목록이 그날로 바뀐다. 거르기 4가지(지역·종목·요일·접수)는 개수를 함께 보여 준다. 모두 브라우저 안에서만 움직인다.
import { Fragment, useMemo, useState, type MouseEvent } from "react";
import { IconBell, IconCalendar, IconFlag, IconChevronDown, IconChevronLeft, IconChevronRight, IconClock, IconClose, IconMap, IconPin, IconPremium } from "@/components/icons";
import { sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapPin } from "@/components/WebMap";
import { A, Card, DistanceChip, Segmented, toast } from "@/components/ui";
import { DISTANCE_GROUPS, ORGANIZER_CHECK_NOTE, type DistanceGroup, type RaceRow } from "@/data/races";
import { distanceKm, isNation, SIDO_NAMES, type SidoName } from "@/data/regions";
import { openOverlay } from "@/components/shell/overlay-bus";
import { daysUntil, formatDay, formatShortDay, monthKey, monthLabel, weekday } from "@/lib/dates";
import { setMyRace, setRaceAlerts, useMyRace, useRaceAlerts } from "@/lib/race-prefs";
import { useRegion } from "@/lib/region-store";
import { PREMIUM_LIMITS, premiumHas, won } from "@/lib/site";
import { useToday } from "@/lib/use-today";
import { RacePanel, RaceSheet } from "./RacePanel";
import { BADGE_LEGEND, CLOSING_DAYS, closeText, raceBadge, regLine, STATUS_GROUPS, statusMatches, type Badge, type StatusGroup } from "./race-status";

type View = "calendar" | "map";
type Where = "all" | "near" | SidoName;
type Days = "all" | "weekend" | "weekday";
type Sort = "date" | "near";
type Item = RaceRow & { badge: Badge; km: number; weekend: boolean };

/** 무료 대회 접수 알림 개수(24판 §0). 웹은 미리 보기: 이 브라우저에만 기억하고, 진짜 알림은 새 앱에서 온다. */
const ALERT_LIMIT = 3;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const VIEWS = [
  { value: "calendar", label: "달력", icon: <IconCalendar size={16} /> },
  { value: "map", label: "지도", icon: <IconMap size={16} /> },
] as const;
const SORTS = [{ value: "date", label: "날짜순" }, { value: "near", label: "가까운 순" }] as const;
const DAYS: readonly { key: Days; label: string }[] = [{ key: "all", label: "모든 요일" }, { key: "weekend", label: "토·일" }, { key: "weekday", label: "평일" }];

const addMonth = (key: string, step: number) => {
  const [year, month] = key.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1 + step, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
};
const dayLabel = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일(${weekday(iso)})`;
const placeText = (race: RaceRow) => `${race.sido}${race.city ? ` ${race.city}` : ""}`;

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
    <button type="button" className="rc-bell" aria-pressed={on} onClick={() => onToggle(race)} aria-label={`${race.name} 접수 알림 미리 보기 ${on ? "끄기" : "켜기"}`} title="접수 알림(미리 보기)">
      <IconBell size={17} />
    </button>
  );
}

export function RacesBrowser({ rows, asOf }: { rows: RaceRow[]; asOf: string }) {
  const today = useToday();
  const region = useRegion();
  // 동네를 안 골랐으면("전국", §1-3) "내 동네" 칩·거리 글을 쓰지 않고 동네 고르기를 권한다.
  const nation = isNation(region);
  const [view, setView] = useState<View>("calendar");
  const [monthPick, setMonthPick] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [where, setWhere] = useState<Where>("all");
  const [groups, setGroups] = useState<DistanceGroup[]>([]);
  const [days, setDays] = useState<Days>("all");
  const [reg, setReg] = useState<StatusGroup>("open");
  const [sort, setSort] = useState<Sort>("date");
  const [folded, setFolded] = useState(false);
  const [showTba, setShowTba] = useState(false);
  const alerts = useRaceAlerts();
  const myRace = useMyRace();
  const [sel, setSel] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  const thisMonth = monthKey(today);
  const month = monthPick ?? thisMonth;

  const items: Item[] = useMemo(() => rows.map((race) => {
    const wd = race.date ? weekday(race.date) : "";
    return { ...race, badge: raceBadge(race, today), km: distanceKm(region, race), weekend: wd === "토" || wd === "일" };
  }), [rows, today, region]);
  const dated = useMemo(() => items.filter((race) => race.date), [items]);
  const lastMonth = useMemo(() => dated.reduce((max, race) => (monthKey(race.date!) > max ? monthKey(race.date!) : max), thisMonth), [dated, thisMonth]);

  // 거르기 조각. 개수를 셀 때는 그 거르기만 빼고 나머지를 건다.
  const okWhere = (race: Item, value: Where = where) => value === "all" || (value === "near" ? race.sido === region.sido : race.sido === value);
  const okGroups = (race: Item, value: DistanceGroup[] = groups) => !value.length || race.distances.some((item) => value.includes(item.group));
  const okDays = (race: Item, value: Days = days) => value === "all" || (value === "weekend" ? race.weekend : !race.weekend);
  // 달력에서 날을 고르면 그날 대회를 다 보여 준다(달력 칸 숫자 = 목록). 상태 칩은 날을 안 골랐을 때 목록에만 건다.
  const regNow: StatusGroup = day ? "all" : reg;
  const okReg = (race: Item, value: StatusGroup = regNow) => statusMatches(race, value, today);
  const inMonth = dated.filter((race) => monthKey(race.date!) === month);
  const scope = day ? inMonth.filter((race) => race.date === day) : inMonth;
  const countBy = (pass: (race: Item) => boolean) => scope.filter(pass).length;

  // 달력은 상태 거르기와 상관없이 그달 대회를 다 보여 주고 상태 색만 입힌다(§15-9). 목록만 상태 칩을 따른다.
  const calAll = inMonth.filter((race) => okWhere(race) && okGroups(race) && okDays(race));
  const calRaces = calAll.filter((race) => okReg(race));
  const dayRaces = calRaces.filter((race) => !day || race.date === day);
  const shown = sort === "near" ? [...dayRaces].sort((a, b) => a.km - b.km) : dayRaces;
  const tba = items.filter((race) => !race.date && okWhere(race) && okGroups(race));

  const filtered = where !== "all" || groups.length > 0 || days !== "all" || reg !== "open";
  const clear = () => { setWhere("all"); setGroups([]); setDays("all"); setReg("open"); };
  // 오늘 열리는 대회(거르기와 상관없이) — 머리 아래 한 줄 띠.
  const todayRaces = dated.filter((race) => race.date === today);
  const goMonth = (next: string) => { setMonthPick(next === thisMonth ? null : next); setDay(null); };

  const toggleAlert = (race: Item) => {
    if (alerts.includes(race.id)) { setRaceAlerts(alerts.filter((id) => id !== race.id)); toast(`알림 끔 · ${race.name}`); return; }
    if (alerts.length >= ALERT_LIMIT) { toast(`무료 알림 ${ALERT_LIMIT}개까지 · ${premiumHas(PREMIUM_LIMITS.raceAlerts)}(곧 오픈)`); return; }
    setRaceAlerts([...alerts, race.id]);
    toast(`알림 미리 보기 ${alerts.length + 1}/${ALERT_LIMIT} · 실제 알림은 새 앱에서`);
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
  const focusDay = day ?? (monthKey(today) === month ? today : calRaces[0]?.date ?? `${month}-01`);
  const focusWeek = Math.max(0, weeks.findIndex((week) => week.includes(focusDay)));

  const byDay = new Map<string, Item[]>();
  for (const race of calAll) byDay.set(race.date!, [...(byDay.get(race.date!) ?? []), race]);
  // 가까운 순이어도 날짜 묶음은 첫 대회가 나온 차례대로 둔다. 그날 안에서는 접수할 수 있는 대회 먼저, 마감은 아래, 끝남은 맨 밑.
  const dayMap = new Map<string, Item[]>();
  for (const race of shown) dayMap.set(race.date!, [...(dayMap.get(race.date!) ?? []), race]);
  const sink = (race: Item) => (race.badge.key === "ended" ? 2 : race.badge.key === "closed" ? 1 : 0);
  const groupsByDay = [...dayMap.entries()].map(([iso, list]) => [iso, [...list].sort((a, b) => sink(a) - sink(b))] as const);

  // 고른 대회: PC 오른쪽 칸은 고른 것(없으면 목록의 첫 접수 가능 대회), 태블릿·폰은 누를 때만 시트.
  const picked = (sel ? items.find((race) => race.id === sel) : null) ?? null;
  const panelRace = picked ?? groupsByDay.flatMap(([, list]) => list).find((race) => sink(race) === 0) ?? null;
  const mine = myRace ? items.find((race) => race.id === myRace) ?? null : null;
  const pick = (race: Item, event?: MouseEvent) => {
    if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)) return;
    event?.preventDefault();
    setSel(race.id);
    if (!window.matchMedia("(min-width: 1024px)").matches) setSheet(true);
  };
  const rowClick = (race: Item) => (event: MouseEvent) => { if ((event.target as HTMLElement).closest("a, button")) return; pick(race); };
  const toggleMine = (race: Item) => {
    if (myRace === race.id) { setMyRace(""); toast("내 대회 지움"); return; }
    setMyRace(race.id);
    toast(`내 대회 · ${race.name}`);
  };

  const nearby = useMemo(() => dated.filter((race) => race.badge.key !== "ended").sort((a, b) => a.km - b.km || a.date!.localeCompare(b.date!)).slice(0, 3), [dated]);
  // 머리줄 "마감 임박" 숫자와 오른쪽 "접수 마감 임박" 칸은 같은 목록(마감 7일 안, 대회 달과 상관없이).
  const closing = useMemo(() => dated.filter((race) => race.badge.key === "closing").sort((a, b) => a.regClose!.localeCompare(b.regClose!)), [dated]);
  const alertRaces = alerts.map((id) => items.find((race) => race.id === id)!).filter(Boolean);
  const monthOpen = inMonth.filter((race) => race.badge.key === "open" || race.badge.key === "closing").length;
  const monthClosing = closing.length;

  // 지도(네이버 지도, 열쇠가 없으면 그린 지도): 전국이면 시·도마다 묶음 핀(누르면 그 지역만),
  // 시·도를 고르면 시·군·구마다 핀(대회 하나면 누르면 오른쪽 칸에 열림, 여럿이면 숫자 묶음).
  const bySido = where === "all";
  const spotMap = new Map<string, MapPin & { races: Item[] }>();
  for (const race of shown) {
    const key = bySido ? race.sido : placeText(race);
    const at = bySido ? sidoLabelPoint(race.sido) ?? race : race;
    const pin = spotMap.get(key) ?? { id: `${bySido ? "sido" : "city"}:${key}`, lat: at.lat, lng: at.lng, label: key, count: 0, races: [] };
    pin.races.push(race);
    pin.count = pin.races.length; pin.label = `${key} 대회 ${pin.count}개`;
    spotMap.set(key, pin);
  }
  // 시·도별 핀은 대회가 하나여도 숫자(범례 "숫자 = 시·도별 대회 수"), 시·군·구 핀은 대회 하나면 숫자 없는 핀.
  const spots = [...spotMap.values()].map(({ races, ...pin }) => (!bySido && races.length === 1 ? { ...pin, count: undefined, id: races[0].id, label: `${races[0].name} · ${pin.label.replace(/ 대회 1개$/, "")}` } : pin));
  const onSpot = (id: string) => {
    if (id.startsWith("sido:")) { setWhere(id.slice(5) as SidoName); return; }
    const race = id.startsWith("city:") ? spotMap.get(id.slice(5))?.races[0] : items.find((item) => item.id === id);
    if (race) pick(race);
  };

  const listTitle = day ? dayLabel(day) : `${Number(month.slice(5))}월`;
  const nearLabel = `내 동네`;

  return (
    <>
      <header className="ui-head rc-head">
        <div>
          <h1 id="page-title">대회</h1>
          <p className="ui-head-meta rc-summary"><span>{Number(month.slice(5))}월 <b>{inMonth.length}</b></span><span>접수 중 <b>{monthOpen}</b></span><span className="rc-sum-hot">마감 임박 <b>{monthClosing}</b></span></p>
        </div>
        <div className="ui-head-actions">
          {mine?.date ? <A className="rc-mine-chip" href={`/races/${mine.id}/`}>내 대회 <b className="num">{daysUntil(mine.date, today) > 0 ? `D-${daysUntil(mine.date, today)}` : daysUntil(mine.date, today) === 0 ? "D-DAY" : "끝남"}</b></A>
            : <button type="button" className="ui-btn ui-btn--secondary rc-mine-btn" onClick={() => toast("대회 고른 뒤 '내 대회로 정하기'")}>내 대회 정하기</button>}
          <span className="rc-alert-pill" aria-label={`알림 미리 보기 ${alerts.length}/${ALERT_LIMIT}`}><IconBell size={16} />알림 <b className="num">{alerts.length}</b>/{ALERT_LIMIT}<i aria-hidden="true">{Array.from({ length: ALERT_LIMIT }, (_, index) => <em key={index} data-on={index < alerts.length || undefined} />)}</i></span>
          <Segmented label="보기 방식" options={VIEWS} value={view} onChange={setView} />
        </div>
      </header>

      {todayRaces.length > 0 && (
        <p className="rc-todayband"><b>오늘 열리는 대회 {todayRaces.length}</b>{todayRaces.slice(0, 3).map((race) => <A key={race.id} href={`/races/${race.id}/`} onClick={(event) => pick(race, event)}>{race.name}<small>{placeText(race)}</small></A>)}{todayRaces.length > 3 && <button type="button" onClick={() => { setReg("today"); setDay(today); }}>+{todayRaces.length - 3}</button>}</p>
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
                    const hot = here.some((race) => race.badge.key === "closing");
                    const past = daysUntil(iso, today) < 0;
                    const label = `${dayLabel(iso)} 대회 ${here.length}개${hot ? ", 마감 임박 있음" : ""}`;
                    const inner = (
                      <>
                        <span className="rc-cal-num" data-wd={col}>{Number(iso.slice(8))}{hot && <i className="rc-hot" />}</span>
                        {here.length > 0 && <b className="rc-cal-count num">{here.length}</b>}
                        {here.length > 0 && <span className="rc-cal-dots" aria-hidden="true" title={here.map((race) => race.name).join("\n")}>{here.slice(0, 6).map((race) => <i key={race.id} data-k={race.date === today ? "today" : race.badge.key} />)}</span>}
                      </>
                    );
                    return here.length ? (
                      <span key={iso} role="gridcell" className="rc-cal-day" data-has data-today={iso === today || undefined} data-past={past || undefined}>
                        <button type="button" aria-pressed={day === iso} aria-label={label} onClick={() => setDay(day === iso ? null : iso)}>{inner}</button>
                      </span>
                    ) : (
                      <span key={iso} role="gridcell" className="rc-cal-day" data-today={iso === today || undefined} data-past={past || undefined} aria-label={label}>{inner}</span>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="rc-cal-foot">
              <p className="rc-legend" aria-hidden="true"><span className="lg-n"><b>3</b>대회 수</span><span className="rc-lgd" data-k="today">오늘 열림</span><span className="rc-lgd" data-k="open">접수 중</span><span className="rc-lgd" data-k="soon">접수 예정</span><span className="rc-lgd" data-k="closing">마감 임박</span><span className="rc-lgd" data-k="ended">끝</span><span className="lg-today">오늘</span></p>
              <p className="rc-asof">자료 기준일 {formatDay(asOf)}</p>
              <button type="button" className="rc-fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>{folded ? "달 펼치기" : "주로 접기"}<IconChevronDown size={15} /></button>
            </div>
          </Card>
        ) : (
          <Card as="section" flush className="rc-map" aria-label="대회 지도">
            <div className="rc-map-box"><WebMap pins={spots} selectedId={bySido ? null : panelRace?.id ?? null} onSelect={onSpot} fit={bySido ? "korea" : "pins"} sido={bySido ? null : where === "near" ? region.sido : where} label={`${listTitle} 대회 지도. ${spots.length}곳에서 대회 ${shown.length}개`} /></div>
            <p className="rc-map-note"><IconPin size={15} />{bySido ? "숫자 = 시·도별 대회 수 · 누르면 그 지역만" : "핀 = 대회 시·군·구 · 누르면 오른쪽에 상세"} · 자료 기준일 {formatDay(asOf)}</p>
          </Card>
        )}

        <aside className="rc-side" aria-label="곁들이는 정보">
          <Card as="section" className="rc-sc rc-minec" aria-labelledby="rc-mine">
            <h2 id="rc-mine" className="rc-sc-t"><span className="ic"><IconFlag size={16} /></span>내 대회</h2>
            {mine ? (
              <A className="rc-mine-row" href={`/races/${mine.id}/`}><em className="num">{mine.date ? (daysUntil(mine.date, today) >= 0 ? `D-${daysUntil(mine.date, today)}` : "끝남") : "미정"}</em><span><b>{mine.name}</b><small>{mine.date ? `${formatShortDay(mine.date)} ${weekday(mine.date)}` : "날짜 공개 전"} · {placeText(mine)}</small></span></A>
            ) : <p className="rc-sc-none">아직 없음 · 대회 고른 뒤 &lsquo;내 대회로&rsquo;</p>}
          </Card>
          <Card as="section" className="rc-sc" aria-labelledby="rc-closing">
            <h2 id="rc-closing" className="rc-sc-t"><span className="ic"><IconClock size={16} /></span>접수 마감 임박<small>{CLOSING_DAYS}일 안</small></h2>
            {closing.length ? <ul>{closing.map((race) => {
              const left = daysUntil(race.regClose!.slice(0, 10), today);
              return <li key={race.id}><A href={`/races/${race.id}/`}><em className="num rc-hotnum">{left === 0 ? "오늘" : `D-${left}`}</em><span><b>{race.name}</b><small>{closeText(race.regClose!)} 마감 · {placeText(race)}</small></span></A></li>;
            })}</ul> : <p className="rc-sc-none">{CLOSING_DAYS}일 안 마감 없음</p>}
          </Card>
          <Card as="section" className="rc-sc rc-alerts" aria-labelledby="rc-alerts">
            <h2 id="rc-alerts" className="rc-sc-t"><span className="ic"><IconBell size={16} /></span>내 알림<span className="ui-chip">미리 보기</span><b className="num rc-alert-n">{alerts.length}<small>/{ALERT_LIMIT}</small></b></h2>
            <p className="rc-alert-bars" aria-hidden="true">{Array.from({ length: ALERT_LIMIT }, (_, index) => <i key={index} data-on={index < alerts.length || undefined} />)}</p>
            <ul>
              {alertRaces.map((race) => <li key={race.id}><span><b>{race.name}</b><small>{race.badge.label} · {placeText(race)}</small></span><button type="button" className="rc-bell" aria-pressed="true" onClick={() => toggleAlert(race)} aria-label={`${race.name} 알림 끄기`}><IconBell size={16} /></button></li>)}
              {Array.from({ length: ALERT_LIMIT - alertRaces.length }, (_, index) => <li key={`e${index}`} className="rc-alert-empty">빈 자리</li>)}
            </ul>
            <A className="rc-alert-pm" href="/premium/"><IconPremium size={14} /><b>프리미엄</b>곧 오픈 · 알림 {PREMIUM_LIMITS.raceAlerts}개<IconChevronRight size={14} /></A>
          </Card>
          <Card as="section" className="rc-sc" aria-labelledby="rc-near">
            <h2 id="rc-near" className="rc-sc-t"><span className="ic"><IconPin size={16} /></span>내 동네 가까운 대회<small>{region.label}</small></h2>
            {nation ? <p className="rc-sc-none"><button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => openOverlay("region")}>내 동네 고르기</button></p> : <ul>{nearby.map((race) => (
              <li key={race.id}><A href={`/races/${race.id}/`}><em className="num">{race.km < 1 ? "내 동네" : `${Math.round(race.km)}km`}</em><span><b>{race.name}</b><small>{formatShortDay(race.date!)} {weekday(race.date!)} · {placeText(race)}</small></span></A></li>
            ))}</ul>}
          </Card>
        </aside>
      </div>

      <Card as="section" className="rc-filters" aria-label="거르기">
        <div className="rc-frow" role="group" aria-label="지역">
          <span className="rc-flabel">지역</span>
          <div className="rc-fchips rc-pc">
            {(["all", ...(nation ? [] : ["near"]), ...SIDO_NAMES] as Where[]).map((value) => {
              const n = countBy((race) => okWhere(race, value) && okGroups(race) && okDays(race) && okReg(race));
              const name = value === "all" ? "전국" : value === "near" ? nearLabel : value;
              return <button key={value} type="button" className="rc-fchip" data-near={value === "near" || undefined} data-zero={!n || undefined} aria-pressed={where === value} onClick={() => setWhere(value)}>{name}<small className="num">{n}</small></button>;
            })}
          </div>
          <select className="ui-select rc-phone" aria-label="지역 고르기" value={where} onChange={(event) => setWhere(event.target.value as Where)}>
            {(["all", ...(nation ? [] : ["near"]), ...SIDO_NAMES] as Where[]).map((value) => <option key={value} value={value}>{value === "all" ? "전국" : value === "near" ? `${nearLabel}(${region.sido})` : value} {countBy((race) => okWhere(race, value) && okGroups(race) && okDays(race) && okReg(race))}</option>)}
          </select>
        </div>
        <div className="rc-frow" role="group" aria-label="종목">
          <span className="rc-flabel">종목</span>
          <div className="rc-fchips">
            {DISTANCE_GROUPS.map((group) => {
              const n = countBy((race) => okWhere(race) && okGroups(race, [group.key]) && okDays(race) && okReg(race));
              return <button key={group.key} type="button" className="ui-dist rc-dchip" data-g={group.key} data-zero={!n || undefined} aria-pressed={groups.includes(group.key)} onClick={() => setGroups((now) => (now.includes(group.key) ? now.filter((key) => key !== group.key) : [...now, group.key]))}>{group.label}<small className="num">{n}</small></button>;
            })}
          </div>
        </div>
        <div className="rc-frow" role="group" aria-label="요일">
          <span className="rc-flabel">요일</span>
          <div className="rc-fseg">
            {DAYS.map((option) => <button key={option.key} type="button" aria-pressed={days === option.key} onClick={() => setDays(option.key)}>{option.label}<small className="num">{countBy((race) => okWhere(race) && okGroups(race) && okDays(race, option.key) && okReg(race))}</small></button>)}
          </div>
          <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm rc-clear" onClick={clear} disabled={!filtered}>거르기 지우기</button>
        </div>
      </Card>

      <section className="rc-list" aria-labelledby="rc-list-title">
        <div className="rc-status" role="group" aria-label="접수">
          {STATUS_GROUPS.map((group) => {
            const n = countBy((race) => okWhere(race) && okGroups(race) && okDays(race) && okReg(race, group.key));
            return <button key={group.key} type="button" className="rc-schip" data-k={group.key} data-zero={!n || undefined} aria-pressed={regNow === group.key} onClick={() => { setReg(group.key); setDay(null); }}><i aria-hidden="true" />{group.label}<small className="num">{n}</small></button>;
          })}
        </div>
        <div className="rc-count" role="status">
          <h2 id="rc-list-title" className="ui-h2">{listTitle} 대회 <b className="num">{shown.length}</b>개</h2>
          {day && <button type="button" className="rc-daychip" onClick={() => setDay(null)} aria-label={`${dayLabel(day)} 고른 것 지우기`}>{dayLabel(day)}<IconClose size={14} /></button>}
          <span className="rc-count-r"><Segmented label="정렬" options={SORTS} value={sort} onChange={setSort} /></span>
        </div>
        <p className="rc-legend-row" aria-label="상태 표시">{BADGE_LEGEND.map((badge) => <BadgeView key={badge.key} badge={badge} />)}<span className="rc-badge" data-k="unknown">공식 사이트 확인</span><span className="rc-legend-note">마감일을 모르면</span></p>

        <div className="rc-body">
        <div className="rc-main">
        <Card flush className="rc-table">
          <table>
            <caption className="sr-only">{listTitle} 대회 목록</caption>
            <thead><tr><th scope="col">날짜</th><th scope="col">대회 · 종목</th><th scope="col">지역</th><th scope="col">접수 · 마감일</th><th scope="col"><span className="sr-only">접수 </span>알림</th></tr></thead>
            {groupsByDay.map(([iso, list]) => (
              <tbody key={iso}>
                {list.map((race, index) => (
                  <tr key={race.id} data-ended={race.badge.key === "ended" || undefined} data-closed={race.badge.key === "closed" || undefined} data-date={iso} data-sel={panelRace?.id === race.id || undefined} onClick={rowClick(race)}>
                    {index === 0 ? <th scope="rowgroup" rowSpan={list.length} className="rc-td-date"><b className="num">{formatShortDay(iso)}</b><small data-wd={new Date(`${iso}T00:00:00Z`).getUTCDay()}>{weekday(iso)}</small>{iso === today && <em>오늘</em>}</th> : null}
                    <td className="rc-td-name"><a href={`/races/${race.id}/`} onClick={(event) => pick(race, event)} aria-controls="rc-panel">{race.name}</a><Dists race={race} />{race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}<small className="rc-td-place">{placeText(race)}{nation ? "" : ` · ${race.sido === region.sido && race.km < 15 ? "내 동네" : `${Math.round(race.km)}km`}`}</small></td>
                    <td className="rc-td-where"><b>{placeText(race)}</b>{!nation && <small>{race.sido === region.sido && race.km < 15 ? "내 동네" : `${region.city}에서 ${Math.round(race.km)}km`}</small>}</td>
                    <td className="rc-td-reg"><BadgeView badge={race.badge} /><strong data-hot={race.badge.key === "closing" || undefined}><Parts text={regLine(race, race.badge)} /></strong></td>
                    <td className="rc-td-bell"><Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} /></td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
          {!shown.length && <p className="rc-none">맞는 대회 없음 · {filtered ? "거르기 지우기" : "다른 달 보기"}</p>}
        </Card>

        <div className="rc-cards">
          {groupsByDay.map(([iso, list]) => (
            <section key={iso} className="rc-dgroup" aria-label={`${dayLabel(iso)} 대회 ${list.length}개`}>
              <h3><b className="num" data-wd={new Date(`${iso}T00:00:00Z`).getUTCDay()}>{Number(iso.slice(8))}</b>{Number(iso.slice(5, 7))}월 {weekday(iso)}요일{iso === today && <em>오늘</em>}<small>{list.length}개</small></h3>
              {list.map((race) => (
                <article key={race.id} className="rc-card" data-ended={race.badge.key === "ended" || undefined} data-closed={race.badge.key === "closed" || undefined}>
                  <a href={`/races/${race.id}/`} className="rc-card-link" onClick={(event) => pick(race, event)}><b>{race.name}</b></a>
                  <p className="rc-card-meta"><BadgeView badge={race.badge} />{race.regClose && race.badge.key !== "ended" && <strong data-hot={race.badge.key === "closing" || undefined}><Parts text={regLine(race, race.badge)} /></strong>}<span>{placeText(race)}</span></p>
                  <p className="rc-card-foot"><Dists race={race} /><span className="rc-card-fee">{race.feeFrom != null ? `${won(race.feeFrom)}~` : "참가비 공개 전"}</span></p>
                  {race.organizerCheck && <small className="rc-check">{ORGANIZER_CHECK_NOTE}</small>}
                  <Bell race={race} on={alerts.includes(race.id)} onToggle={toggleAlert} />
                </article>
              ))}
            </section>
          ))}
          {!shown.length && <p className="rc-none">맞는 대회 없음 · {filtered ? "거르기 지우기" : "다른 달 보기"}</p>}
        </div>
        </div>
        <RacePanel showMap={view === "calendar"} race={panelRace} today={today} alertOn={panelRace ? alerts.includes(panelRace.id) : false} onAlert={() => panelRace && toggleAlert(panelRace)} mine={Boolean(panelRace && myRace === panelRace.id)} onMine={() => panelRace && toggleMine(panelRace)} onClose={() => setSel(null)} />
        </div>
        <RaceSheet showMap={view === "calendar"} open={sheet} race={picked} today={today} alertOn={picked ? alerts.includes(picked.id) : false} onAlert={() => picked && toggleAlert(picked)} mine={Boolean(picked && myRace === picked.id)} onMine={() => picked && toggleMine(picked)} onClose={() => setSheet(false)} />

        <div className="rc-tba">
          <button type="button" className="rc-tba-btn" aria-expanded={showTba} aria-controls="rc-tba-list" onClick={() => setShowTba(!showTba)}>날짜 공개 전 대회 <b className="num">{tba.length}</b>개<IconChevronDown size={16} /></button>
          {showTba && (
            <ul id="rc-tba-list" className="rc-tba-list">
              {tba.map((race) => <li key={race.id}><A href={`/races/${race.id}/`}><b>{race.name}</b><small>{placeText(race)}{race.prevDate ? ` · 지난 대회 ${Number(race.prevDate.slice(5, 7))}월` : ""}</small></A></li>)}
            </ul>
          )}
        </div>
        <p className="rc-foot">자료 기준일 {formatDay(asOf)} · 날짜·참가비·접수 일정은 각 대회 공식 사이트 기준 · 신청 전 공식 사이트 확인 · <A className="link" href="/help/">틀린 정보 알리기</A></p>
      </section>
    </>
  );
}
