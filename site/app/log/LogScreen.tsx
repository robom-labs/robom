"use client";
// 기록(24판 PcHistory·History, LAYOUT_MAP §2, REVISION §49). 고른 달이 페이지 전체의 기준이다.
// 머리줄(목록·분석 · 달 고르기 · 기록 가져오기) → (이번 달) 가장 최근 기록 + 이번 주 7칸(§52 11-5) → 고른 달 요약 5칸(월 목표 포함)
// → 목록 칸: 달력 + 훈련 나눔 → 거르기 → 그달 기록 표 + 고른 기록 칸 / 분석 칸: 올해 12달 막대(누르면 그달 목록) → 분석.
// 주는 일요일~토요일(§48 1절, lib/dates sundayOf). 자료는 예시 러너 피리(미리 보기) 한 벌(data/log LOG_ALL).
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconClose, IconDownload, IconSortArrow } from "@/components/icons";
import { ConnectList } from "@/components/insights/ConnectList";
import { IconGym, IconRobom, IconWatch } from "@/components/log/LogIcons";
import { RunMap } from "@/components/log/RunMap";
import { YearCard } from "@/components/log/YearCard";
import { saveGoals, useGoalBackendForSession, useGoals } from "@/components/me/goal-store";
import { openOverlay } from "@/components/shell/overlay-bus";
import { A, Chip, Modal, Segmented, buttonClass, toast } from "@/components/ui";
import { LOG_SYNC, clock, logView, routeOf, splitsOf, toSec, type GymEntry, type LogEntry, type LogView, type RunEntry } from "@/data/log";
import { MONTH_KM_MAX, MONTH_KM_MIN, parseMonthKm } from "@/data/me-goals";
import { dayNumber, sundayIndex, sundayOf, weekday } from "@/lib/dates";
import { isoPlus } from "@/lib/preview-clock";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { LogAnalysis } from "./LogAnalysis";

const LIMIT = 15;

type Tab = "list" | "stats";
type SortKey = "date" | "name" | "km" | "time" | "pace" | "hr" | "el";
type Filters = { kind: string; dist: string; dev: string };
const DEFAULT_FILTERS: Filters = { kind: "전체", dist: "전체", dev: "전체" };
const FILTER_GROUPS: { label: string; key: keyof Filters; options: string[] }[] = [
  { label: "종류", key: "kind", options: ["전체", "러닝", "헬스"] },
  { label: "거리", key: "dist", options: ["전체", "5km 아래", "5~10km", "10km 이상"] },
  // 기간 칸은 없다: 머리줄 달 고르기가 대신한다(§49).
  { label: "기기", key: "dev", options: ["전체", "워치", "로봄 앱"] },
];
const SORT_NAMES: Record<SortKey, string> = { date: "날짜", name: "이름", km: "거리", time: "시간", pace: "페이스", hr: "심박", el: "고도" };
const SORT_DIR: Record<SortKey, [string, string]> = { date: ["오래된순", "최신순"], name: ["가나다순", "가나다 거꾸로"], km: ["짧은순", "긴순"], time: ["짧은순", "긴순"], pace: ["빠른순", "느린순"], hr: ["낮은순", "높은순"], el: ["낮은순", "높은순"] };

const isRun = (e: LogEntry): e is RunEntry => e.kind === "run";
const order = (e: LogEntry) => dayNumber(e.date) * 10 + (isRun(e) ? 1 : 0);
const shortDate = (iso: string) => `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}`;
const dateLabel = (iso: string) => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일 ${weekday(iso)}`;
const dowAttr = (iso: string) => { const i = sundayIndex(iso); return i === 0 ? "sun" : i === 6 ? "sat" : undefined; };
const monthName = (key: string) => `${+key.slice(5, 7)}월`;
/** 초 → "12시간 20분" · "35분" */
const durationText = (sec: number) => { const m = Math.round(sec / 60); const h = Math.floor(m / 60); return h ? `${h}시간 ${m % 60}분` : `${m}분`; };
const exerciseCount = (e: GymEntry) => e.exercises.length;

function sortValue(e: LogEntry, key: SortKey): number | string | null {
  if (key === "date") return order(e);
  if (key === "name") return e.name;
  if (!isRun(e)) return key === "time" ? e.minutes * 60 : null;
  if (key === "km") return e.km;
  if (key === "time") return toSec(e.time);
  if (key === "pace") return toSec(e.pace);
  if (key === "hr") return e.hr;
  return e.elev;
}
function passes(e: LogEntry, f: Filters) {
  if (f.kind !== "전체" && (f.kind === "러닝") !== isRun(e)) return false;
  if (f.dist !== "전체") {
    if (!isRun(e)) return false;
    if (f.dist === "5km 아래" && !(e.km < 5)) return false;
    if (f.dist === "5~10km" && !(e.km >= 5 && e.km < 10)) return false;
    if (f.dist === "10km 이상" && !(e.km >= 10)) return false;
  }
  if (f.dev !== "전체") {
    const src = isRun(e) ? e.src : "robom";
    if (f.dev === "워치" && src === "robom") return false;
    if (f.dev === "로봄 앱" && src === "watch") return false;
  }
  return true;
}

// 탭은 주소 뒤 #analysis 로도 열린다(오늘 화면 "기록 › 분석" 바로가기). 고른 달은 ?m=2026-09.
const subscribeUrl = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  window.addEventListener("robom:log-url", callback);
  return () => { window.removeEventListener("hashchange", callback); window.removeEventListener("popstate", callback); window.removeEventListener("robom:log-url", callback); };
};
const readHash = () => window.location.hash;
const readMonth = () => new URLSearchParams(window.location.search).get("m") ?? "";
function writeUrl(next: { tab?: Tab; month?: string | null }, current: { tab: Tab; month: string }, thisMonth: string) {
  const tab = next.tab ?? current.tab;
  const month = next.month === undefined ? current.month : next.month;
  const search = month && month !== thisMonth ? `?m=${month}` : "";
  window.history.replaceState(null, "", `${window.location.pathname}${search}${tab === "stats" ? "#analysis" : ""}`);
  window.dispatchEvent(new Event("robom:log-url"));
}

export function SourceIcons({ src }: { src: RunEntry["src"] | "gym" }) {
  // 화면 읽기 이름은 role=img + aria-label 로(1px 숨은 글자가 옆 글자와 겹쳐 잡히지 않게)
  if (src === "gym" || src === "robom") return <span className="lg-src" data-s="robom" title="로봄 앱" role="img" aria-label="로봄 앱"><IconRobom size={15} /></span>;
  if (src === "watch") return <span className="lg-src" data-s="watch" title="갤럭시 워치" role="img" aria-label="갤럭시 워치"><IconWatch size={15} /></span>;
  return (
    <span className="lg-srcs" title="갤럭시 워치와 로봄 앱 기록을 하나로 합쳤어요" role="img" aria-label="갤럭시 워치와 로봄 앱을 하나로 합친 기록">
      <span className="lg-src" data-s="watch"><IconWatch size={15} /></span>
      <span className="lg-src" data-s="robom"><IconRobom size={15} /></span>
    </span>
  );
}

export const SRC_TEXT: Record<RunEntry["src"], string> = { merged: "갤럭시 워치 + 로봄 앱", watch: "갤럭시 워치 · 헬스 커넥트", robom: "로봄 앱 · 휴대폰" };

/** 그 달 기록이 있는 달("2026-01" ~ 이번 달). */
function monthRange(L: LogView) {
  const year = L.frame.year;
  const now = +L.clock.today.slice(5, 7);
  return Array.from({ length: now }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
}

export function LogScreen() {
  const L = logView(usePreviewClock());
  useGoalBackendForSession();
  const goals = useGoals();
  const goalKm = goals.monthKm;
  const hash = useSyncExternalStore(subscribeUrl, readHash, () => "");
  const urlMonth = useSyncExternalStore(subscribeUrl, readMonth, () => "");
  const months = useMemo(() => monthRange(L), [L]);
  const monthKey = months.includes(urlMonth) ? urlMonth : L.monthKey;
  const tab: Tab = hash === "#analysis" ? "stats" : "list";
  const setTab = (next: Tab) => writeUrl({ tab: next }, { tab, month: monthKey }, L.monthKey);
  const setMonth = (key: string) => { writeUrl({ month: key }, { tab, month: monthKey }, L.monthKey); setMore(false); setSel(null); };
  /** 분석 칸 12달 막대: 그 달 목록으로 간다. */
  const openMonthList = (key: string) => { writeUrl({ tab: "list", month: key }, { tab, month: monthKey }, L.monthKey); setMore(false); setSel(null); };
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [sel, setSel] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);

  const monthEntries = useMemo(() => L.entries.filter((e) => e.date.startsWith(monthKey)), [L, monthKey]);
  const rows = useMemo(() => {
    const list = monthEntries.filter((e) => passes(e, filters));
    return [...list].sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      if (x == null && y == null) return order(b) - order(a);
      if (x == null) return 1;
      if (y == null) return -1;
      const c = typeof x === "string" ? x.localeCompare(String(y), "ko") : x - (y as number);
      return (sort.dir === "asc" ? c : -c) || order(b) - order(a);
    });
  }, [monthEntries, filters, sort]);
  const filtered = (Object.keys(DEFAULT_FILTERS) as (keyof Filters)[]).some((key) => filters[key] !== DEFAULT_FILTERS[key]);
  const selected = rows.find((e) => e.id === sel) ?? rows[0] ?? null;
  const shown = more ? rows : rows.slice(0, LIMIT);

  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (sheet && !dialog.open) dialog.showModal();
    if (!sheet && dialog.open) dialog.close();
  }, [sheet]);

  const pick = (id: string) => {
    setSel(id);
    if (window.matchMedia("(max-width: 1099px)").matches) setSheet(true);
  };
  const setFilter = (key: keyof Filters, value: string) => { setFilters({ ...filters, [key]: value }); setMore(false); };
  const sortBy = (key: SortKey) => setSort(sort.key === key ? { key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "pace" || key === "name" ? "asc" : "desc" });

  // 고른 달 요약(한 뜻에 숫자 하나)
  const stats = L.monthStats(monthKey);
  const at = months.indexOf(monthKey);
  const prevKey = at > 0 ? months[at - 1] : null;
  const prev = prevKey ? L.monthStats(prevKey) : null;
  const isThisMonth = monthKey === L.monthKey;
  const cmp = (() => {
    if (!prevKey || !prev) return null;
    if (!isThisMonth) return { label: `${monthName(prevKey)}보다`, diff: stats.km - prev.km };
    // 이번 달: 지난달 같은 날까지와 견준다.
    const upto = +L.clock.today.slice(8, 10);
    const before = L.runs.filter((r) => r.date.startsWith(prevKey) && +r.date.slice(8, 10) <= upto).reduce((s, r) => s + r.km, 0);
    return { label: "지난달 같은 날까지보다", diff: stats.km - before };
  })();
  const goalPct = goalKm ? Math.round((stats.km / goalKm) * 100) : 0;

  // 주 묶음(날짜순일 때만): 일요일~토요일, 그 달 날짜만
  const monthFirst = `${monthKey}-01`;
  const monthLast = isoPlus(`${isoPlus(monthFirst, 31).slice(0, 7)}-01`, -1);
  const thisSunday = sundayOf(L.clock.today);
  type Item = { sep: true; sunday: string } | { sep: false; entry: LogEntry };
  const items: Item[] = [];
  let lastSunday: string | null = null;
  for (const entry of shown) {
    const sunday = sundayOf(entry.date);
    if (sort.key === "date" && sunday !== lastSunday) { items.push({ sep: true, sunday }); lastSunday = sunday; }
    items.push({ sep: false, entry });
  }
  const weekHead = (sunday: string) => {
    const inWeek = rows.filter((e) => sundayOf(e.date) === sunday);
    const runs = inWeek.filter(isRun);
    const gyms = inWeek.length - runs.length;
    const from = sunday < monthFirst ? monthFirst : sunday;
    const end = isoPlus(sunday, 6);
    const to = end > monthLast ? monthLast : end;
    const days = dayNumber(to) - dayNumber(from) + 1;
    const n = Math.floor((dayNumber(sunday) - dayNumber(sundayOf(monthFirst))) / 7) + 1;
    const parts = [];
    if (runs.length) parts.push(`러닝 ${runs.length}회 · ${runs.reduce((s, r) => s + r.km, 0).toFixed(1)}km`);
    if (gyms) parts.push(`헬스 ${gyms}회`);
    return { name: sunday === thisSunday ? "이번 주" : `${monthName(monthKey)} ${n}주`, range: `${shortDate(from)} – ${shortDate(to)}${days < 7 ? ` (${days}일)` : ""}`, sum: parts.join(" · ") };
  };

  const importButton = (variant: "secondary" | "quiet" = "secondary") => (
    <button type="button" className={buttonClass({ variant })} onClick={() => setImportOpen(true)} aria-haspopup="dialog"><IconDownload size={17} />기록 가져오기</button>
  );

  return (
    <div className="lg">
      <header className="ui-head lg-head">
        <div className="lg-titlebar">
          <h1 id="page-title">기록</h1>
          <Segmented label="기록 보기" value={tab} onChange={setTab} options={[{ value: "list", label: "목록" }, { value: "stats", label: "분석" }]} />
          <div className="lg-mnav" role="group" aria-label="볼 달 고르기">
            <button type="button" className="lg-mnav-a" disabled={at <= 0} onClick={() => prevKey && setMonth(prevKey)} aria-label={prevKey ? `${monthName(prevKey)} 보기` : "앞 달 없음"}><IconChevronLeft size={18} /></button>
            <b className="lg-mnav-t" aria-live="polite">{monthKey.slice(0, 4)}년 {monthName(monthKey)}</b>
            <button type="button" className="lg-mnav-a" disabled={at >= months.length - 1} onClick={() => setMonth(months[at + 1])} aria-label={at < months.length - 1 ? `${monthName(months[at + 1])} 보기` : "다음 달 없음"}><IconChevronRight size={18} /></button>
            {!isThisMonth && <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => setMonth(L.monthKey)}>이번 달</button>}
          </div>
        </div>
        <div className="ui-head-actions">
          <span className="lg-sync"><i aria-hidden="true" />{LOG_SYNC.device} · <b>자동으로 들어와요</b></span>
          {importButton()}
        </div>
      </header>

      {/* 고른 달 요약 */}
      {isThisMonth && <NowCard L={L} onPick={(id, date) => { if (!date.startsWith(monthKey)) openMonthList(date.slice(0, 7)); setFilters(DEFAULT_FILTERS); setMore(true); pick(id); }} />}

      <section className="ui-card lg-top" aria-label={`${monthName(monthKey)} 요약`}>
        <dl className="lg-stats">
          <div><dt>{monthName(monthKey)} 거리</dt><dd><b className="num">{stats.km.toFixed(1)}</b><small>km</small></dd>{cmp ? <dd className="lg-stat-cmp" data-up={cmp.diff >= 0 || undefined}>{cmp.label} <b>{cmp.diff >= 0 ? "+" : "−"}{Math.abs(cmp.diff).toFixed(1)}km</b></dd> : <dd className="lg-stat-cmp">올해 첫 달</dd>}</div>
          <div><dt>달린 횟수</dt><dd><b className="num">{stats.runs}</b><small>회</small></dd><dd className="lg-stat-cmp">{stats.gyms ? `헬스 ${stats.gyms}회` : "헬스 기록 없음"}</dd></div>
          <div><dt>달린 시간</dt><dd aria-label={durationText(stats.sec)}><Duration sec={stats.sec} /></dd><dd className="lg-stat-cmp">{stats.runs ? `1회 평균 ${(stats.km / stats.runs).toFixed(1)}km` : "기록 없음"}</dd></div>
          <div><dt>평균 페이스</dt><dd><b className="num">{stats.pace}</b>{stats.runs > 0 && <small>/km</small>}</dd><dd className="lg-stat-cmp">{prev && prev.runs ? `${monthName(prevKey!)} ${prev.pace}` : "견줄 달 없음"}</dd></div>
          <div className="lg-goalcell">
            <dt>월 목표</dt>
            {goalKm ? (
              <>
                <dd><button type="button" className="lg-goal-btn" onClick={() => setGoalOpen(true)} aria-haspopup="dialog" aria-label={`월 목표 ${goalKm}km 중 ${goalPct}% · 바꾸기`}><b className="num">{goalPct}</b><small>%</small><span>/ {goalKm}km</span></button></dd>
                <dd className="lg-msum-bar" role="img" aria-label={`월 목표 ${goalKm}km 중 ${stats.km.toFixed(1)}km`}><span style={{ width: `${Math.min(100, goalPct)}%` }} /></dd>
              </>
            ) : (
              <dd><button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => setGoalOpen(true)} aria-haspopup="dialog">월 목표 정하기</button></dd>
            )}
          </div>
        </dl>
      </section>

      {tab === "stats" ? (
        <>
          {/* 올해 달린 거리(§52 11-5: 목록 맨 위에서 분석 칸으로): 막대를 누르면 그 달 목록으로 */}
          <YearCard part="year" monthKey={monthKey} onMonth={openMonthList} goalKm={goalKm} onPickRun={pick} />
          <LogAnalysis selectedId={selected && isRun(selected) && selected.detail ? selected.id : "r1"} onSelect={(id) => setSel(id)} />
        </>
      ) : (
        <>
          {/* 고른 달 달력 + 훈련 나눔 */}
          <YearCard part="month" monthKey={monthKey} onMonth={setMonth} goalKm={goalKm} onPickRun={(id) => { setFilters(DEFAULT_FILTERS); setMore(true); pick(id); }} />

          {/* 거르기 줄 */}
          <div className="lg-filters" role="group" aria-label="기록 거르기">
            {FILTER_GROUPS.map((group) => (
              <div key={group.key} className="lg-fgroup" role="group" aria-label={group.label}>
                <span aria-hidden="true">{group.label}</span>
                <div className="ui-seg">
                  {group.options.map((option) => <button key={option} type="button" aria-pressed={filters[group.key] === option} onClick={() => setFilter(group.key, option)}>{option}</button>)}
                </div>
              </div>
            ))}
            {filtered && <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => { setFilters(DEFAULT_FILTERS); setMore(false); }}><IconClose size={15} />필터 지우기</button>}
          </div>

          <div className="lg-body">
            <section className="ui-card ui-card--flush lg-list" aria-labelledby="lg-list-title">
              <div className="lg-list-head">
                <h2 id="lg-list-title">{monthName(monthKey)} 기록 <b>{rows.length}</b>개</h2>
                <span className="ui-meta" aria-live="polite">{SORT_NAMES[sort.key]} {SORT_DIR[sort.key][sort.dir === "asc" ? 0 : 1]}</span>
              </div>
              {monthEntries.length === 0 ? (
                <div className="lg-none">
                  <p>{monthName(monthKey)}에는 기록이 없어요</p>
                  {importButton()}
                </div>
              ) : rows.length === 0 ? (
                <div className="lg-none">
                  <p>조건 하나를 빼 볼까요?</p>
                  <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => setFilters(DEFAULT_FILTERS)}>필터 지우기</button>
                </div>
              ) : (
                <>
                  <div className="ui-table-wrap lg-table-wrap">
                    <table className="ui-table lg-table">
                      <caption className="sr-only">{monthName(monthKey)} 기록</caption>
                      <thead>
                        <tr>
                          {(Object.keys(SORT_NAMES) as SortKey[]).map((key) => (
                            <th key={key} scope="col" className={`c-${key}${["km", "time", "pace", "hr", "el"].includes(key) ? " r" : ""}`} aria-sort={sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}>
                              <button type="button" onClick={() => sortBy(key)}>{SORT_NAMES[key]}<IconSortArrow size={10} className="sort-arrow" /></button>
                            </th>
                          ))}
                          <th scope="col" className="c-src">기기</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => {
                          if (item.sep) {
                            const head = weekHead(item.sunday);
                            return <tr key={`w${item.sunday}`} className="lg-week"><th colSpan={8} scope="rowgroup"><span><b>{head.name}</b> {head.range}</span><span>{head.sum}</span></th></tr>;
                          }
                          const e = item.entry;
                          const on = selected?.id === e.id;
                          return (
                            <tr key={e.id} data-click aria-current={on ? "true" : undefined} onClick={() => pick(e.id)}>
                              <td className="c-date"><b className="num">{shortDate(e.date)}</b> <small data-dow={dowAttr(e.date)}>{weekday(e.date)}</small></td>
                              <td className="c-name">
                                <button type="button" className="lg-rowbtn" aria-pressed={on} onClick={(event) => { event.stopPropagation(); pick(e.id); }}>
                                  <i className="lg-dot" data-t={isRun(e) ? e.type : "gym"} aria-hidden="true" />{e.name}
                                </button>
                                {isRun(e) && e.best && <Chip tone="gold">최고 기록</Chip>}
                              </td>
                              {isRun(e) ? (
                                <>
                                  <td className="r c-km"><b className="num">{e.km.toFixed(1)}</b><small>km</small></td>
                                  <td className="r c-time"><b className="num">{e.time}</b></td>
                                  <td className="r c-pace"><b className="num">{e.pace}</b></td>
                                  <td className="r c-hr">{e.hr ? <b className="num">{e.hr}</b> : <span className="lg-na" title="이 기록은 심박이 없어요">—</span>}</td>
                                  <td className="r c-el"><b className="num">+{e.elev}</b><small>m</small></td>
                                </>
                              ) : (
                                <td className="c-gym" colSpan={5}><span>헬스 <b className="num">{e.minutes}</b>분 · 운동 {exerciseCount(e)}개</span></td>
                              )}
                              <td className="c-src"><SourceIcons src={isRun(e) ? e.src : "gym"} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {/* 휴대폰: 표 대신 카드 목록 */}
                  <ul className="lg-cards">
                    {items.map((item) => {
                      if (item.sep) {
                        const head = weekHead(item.sunday);
                        return <li key={`cw${item.sunday}`} className="lg-cweek"><span><b>{head.name}</b> {head.range}</span><span>{head.sum}</span></li>;
                      }
                      const e = item.entry;
                      const run = isRun(e);
                      return (
                        <li key={`c${e.id}`}>
                          <button type="button" className="lg-card" onClick={() => pick(e.id)} aria-haspopup="dialog">
                            <span className="lg-card-day" data-run={run || undefined}><small data-dow={dowAttr(e.date)}>{weekday(e.date)}</small><b className="num">{+e.date.slice(8, 10)}</b></span>
                            <span className="lg-card-main">
                              <b>{e.name}{run && e.best && <Chip tone="gold">최고 기록</Chip>}</b>
                              <span className="lg-card-src"><SourceIcons src={run ? e.src : "gym"} />{run ? (e.src === "merged" ? "워치 + 로봄 앱" : e.src === "watch" ? "갤럭시 워치" : "로봄 앱") : "로봄 앱"}</span>
                            </span>
                            <span className="lg-card-num">
                              {run ? <><b><span className="num">{e.km.toFixed(1)}</span><small>km</small></b><small className="num">{e.time} · {e.pace}/km</small></> : <b><span className="num">{e.minutes}</span><small>분</small></b>}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {!more && rows.length > LIMIT && (
                    <div className="lg-more">
                      <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => setMore(true)}>기록 {rows.length - LIMIT}개 더 보기<IconChevronDown size={16} /></button>
                    </div>
                  )}
                </>
              )}
            </section>

            {selected && (
              <aside className="lg-side" aria-label="고른 기록">
                <div className="lg-pane-slot"><Pane entry={selected} /></div>
              </aside>
            )}
          </div>
        </>
      )}

      <dialog ref={sheetRef} className="lg-sheet" aria-labelledby="lg-sheet-title" onClose={() => setSheet(false)} onClick={(event) => { if (event.target === sheetRef.current) setSheet(false); }}>
        {sheet && selected && (
          <>
            <div className="lg-sheet-head">
              <h2 id="lg-sheet-title">{shortDate(selected.date)} {selected.name}</h2>
              <button type="button" className="ui-modal-close" onClick={() => setSheet(false)} aria-label="닫기" title="닫기"><IconClose size={20} /></button>
            </div>
            <Pane entry={selected} inSheet />
          </>
        )}
      </dialog>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="기록은 이렇게 들어와요" labelledBy="lg-import-title" wide>
        <div className="lg-import">
          <p className="lg-import-lead">웹은 휴대폰 속 기록을 직접 가져올 수 없어요. <b>휴대폰 로봄 앱에서 한 번 연결하면</b>, 같은 계정이라 여기에도 저절로 보여요.</p>
          <ul>
            <ConnectList onQr={() => { setImportOpen(false); openOverlay("phone"); }} />
          </ul>
          <p className="lg-import-foot">설정 › 기록·연결에서도 똑같이 볼 수 있어요.</p>
        </div>
      </Modal>

      <MonthGoalModal open={goalOpen} onClose={() => setGoalOpen(false)} L={L} />
    </div>
  );
}

/** "12시간 20분"을 큰 숫자 + 작은 단위로. */
function Duration({ sec }: { sec: number }) {
  const m = Math.round(sec / 60);
  const h = Math.floor(m / 60);
  return <>{h > 0 && <><b className="num">{h}</b><small>시간</small> </>}<b className="num">{h ? m % 60 : m}</b><small>분</small></>;
}

/** 월 목표 정하기(§49): 내 정보 › 내 목표와 같은 값. 참고 글은 내 기록의 최근 3달 평균(칸은 미리 채우지 않는다). */
function MonthGoalModal({ open, onClose, L }: { open: boolean; onClose: () => void; L: LogView }) {
  const goals = useGoals();
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const value = text ?? (goals.monthKm ? String(goals.monthKm) : "");
  const km = parseMonthKm(value);
  const bad = value.trim() !== "" && km === null;
  const recent = (() => {
    const list: number[] = [];
    for (let i = 1; i <= 3; i += 1) {
      const key = isoPlus(`${L.monthKey}-01`, -1 - 31 * (i - 1)).slice(0, 7);
      const s = L.monthStats(key);
      if (s.km > 0) list.push(s.km);
    }
    return list.length ? Math.round(list.reduce((s, v) => s + v, 0) / list.length) : null;
  })();
  const close = () => { setText(null); setState("idle"); onClose(); };
  const save = async (next: number | null) => {
    setState("saving");
    const ok = await saveGoals({ ...goals, monthKm: next });
    if (!ok) { setState("error"); return; }
    toast(next ? `월 목표 ${next}km 저장` : "월 목표 지움");
    close();
  };
  return (
    <Modal open={open} onClose={close} title="월 목표 정하기" labelledBy="lg-goal-title">
      <div className="lg-goalform">
        <label className="me-mg-km lg-goal-input">
          <span className="sr-only">한 달 거리 목표(km)</span>
          <input type="number" inputMode="numeric" min={MONTH_KM_MIN} max={MONTH_KM_MAX} step={1} placeholder="예: 100" value={value} onChange={(event) => setText(event.target.value)} />
          <span>km</span>
        </label>
        {recent && <p className="ui-meta">참고: 최근 3달 평균 {recent}km</p>}
        {bad && <p className="me-mg-err" role="alert">{MONTH_KM_MIN}~{MONTH_KM_MAX}km 사이로 적어 주세요</p>}
        {state === "error" && <p className="me-mg-err" role="alert">저장하지 못했어요 · <A href="/me/">내 정보</A>에서 목표부터 골라 주세요</p>}
        <p className="ui-meta">내 정보 › 내 목표에도 같은 값이 보여요.</p>
        <div className="me-mg-acts">
          {goals.monthKm ? <button type="button" className="ui-btn ui-btn--quiet" onClick={() => void save(null)} disabled={state === "saving"}>목표 지우기</button> : <span />}
          <button type="button" className="ui-btn ui-btn--primary" disabled={km === null || km === goals.monthKm || state === "saving"} onClick={() => void save(km)}>{state === "saving" ? "저장 중" : "저장"}</button>
        </div>
      </div>
    </Modal>
  );
}

/** 고른 기록 미리 보기. 넓은 화면은 오른쪽 칸, 좁은 화면은 시트 안. 날짜는 화면 날짜(민 날짜) 그대로 받는다. */
function Pane({ entry, inSheet = false }: { entry: LogEntry; inSheet?: boolean }) {
  if (entry.kind === "gym") return <GymPane entry={entry} inSheet={inSheet} />;
  const r = entry;
  const splits = splitsOf(r);
  const full = splits.filter((sp) => sp.to - sp.from > 0.99);
  const paces = splits.map((sp) => sp.pace);
  const fastest = full.reduce((best, sp) => (sp.pace < best.pace ? sp : best), full[0] ?? splits[0]);
  const lo = Math.min(...paces);
  const hi = Math.max(...paces);
  const Wrap = inSheet ? "div" : "section";
  return (
    <Wrap className={inSheet ? "lg-pane lg-pane--sheet" : "ui-card ui-card--flush lg-pane"} aria-label={inSheet ? undefined : "고른 기록"}>
      <div className="lg-pane-map">
        <RunMap key={r.id} run={r} path={routeOf(r.id)} km={r.km} label={`${r.place} ${r.km.toFixed(2)}km 달린 길`} mini splits={splits} />
        <span className="lg-place"><i aria-hidden="true" />{r.place}</span>
      </div>
      <div className="lg-pane-body">
        <p className="ui-meta">{dateLabel(r.date)} · {r.start}</p>
        <h3 className="lg-pane-title">{r.name}{r.plan && <Chip tone="green">계획대로</Chip>}{r.best && <Chip tone="gold">최고 기록</Chip>}</h3>
        <p className="lg-pane-km"><b className="num">{r.km.toFixed(2)}</b><small>km</small></p>
        <dl className="lg-pane-3">
          <div><dt>시간</dt><dd className="num">{r.time}</dd></div>
          <div><dt>페이스</dt><dd><span className="num">{r.pace}</span><small>/km</small></dd></div>
          {r.hr ? <div><dt>심박</dt><dd><span className="num">{r.hr}</span><small>bpm</small></dd></div> : <div><dt>시작</dt><dd>{r.start}</dd></div>}
        </dl>
        {fastest && (
          <div className="lg-bars" role="img" aria-label={`1km마다 페이스. 가장 빠른 km ${fastest.label}km ${clock(fastest.pace)}`}>
            <div className="lg-bars-row">
              {splits.map((sp) => (
                <span key={sp.label} title={`${sp.label}km ${clock(sp.pace)}`} data-fast={sp === fastest || undefined} style={{ height: `${Math.round(34 + (66 * (hi - sp.pace)) / (hi - lo || 1))}%` }} />
              ))}
            </div>
            <p><span>1km마다</span><span>가장 빠른 km · {fastest.label}km <b className="num">{clock(fastest.pace)}</b></span></p>
          </div>
        )}
        <dl className="lg-pane-3 lg-pane-3--sub">
          <div><dt>오르막</dt><dd><span className="num">+{r.elev}</span><small>m</small></dd></div>
          {r.cad != null ? <div><dt>케이던스</dt><dd><span className="num">{r.cad}</span><small>spm</small></dd></div> : <div><dt>시작</dt><dd>{r.start}</dd></div>}
          <div><dt>체감</dt><dd className="num">{r.feel}</dd></div>
        </dl>
        <p className="lg-pane-src"><SourceIcons src={r.src} /><span>{SRC_TEXT[r.src]}</span></p>
        {r.detail
          ? <A className={buttonClass({ variant: "primary", block: true })} href={`/log/${r.detail}/`}>자세히 보기<IconChevronRight size={17} /></A>
          : <p className="lg-pane-note">예시 기록이라 자세한 화면은 최근 8개만 있어요</p>}
      </div>
    </Wrap>
  );
}

function GymPane({ entry, inSheet }: { entry: GymEntry; inSheet: boolean }) {
  const Wrap = inSheet ? "div" : "section";
  return (
    <Wrap className={inSheet ? "lg-pane lg-pane--sheet" : "ui-card lg-pane lg-pane--gym"} aria-label={inSheet ? undefined : "고른 기록"}>
      <div className="lg-pane-body">
        <span className="lg-gym-ic" aria-hidden="true"><IconGym size={26} /></span>
        <p className="ui-meta">{dateLabel(entry.date)} · {entry.start}</p>
        <h3 className="lg-pane-title">{entry.name}</h3>
        <p className="ui-meta">{entry.program}</p>
        <p className="lg-pane-km"><b className="num">{entry.minutes}</b><small>분</small></p>
        <ul className="lg-ex">
          {entry.exercises.map(([name, sets]) => <li key={name}><span>{name}</span><b className="num">{sets}</b></li>)}
        </ul>
        <p className="lg-pane-src"><SourceIcons src="gym" /><span>로봄 앱 · 헬스 기록</span></p>
      </div>
    </Wrap>
  );
}

/** 가장 최근 기록 + 이번 주(일~토) 7칸(§52 11-5). 달린 뒤 기록을 열면 첫 화면에 바로 보인다. */
function NowCard({ L, onPick }: { L: LogView; onPick: (id: string, date: string) => void }) {
  const today = L.clock.today;
  const last = L.runs.filter((r) => r.date <= today).sort((a, b) => order(b) - order(a))[0];
  const sunday = sundayOf(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const iso = isoPlus(sunday, i);
    const runs = L.runs.filter((r) => r.date === iso);
    return { iso, km: runs.reduce((s, r) => s + r.km, 0), gym: L.entries.some((e) => !isRun(e) && e.date === iso), future: iso > today };
  });
  const weekKm = days.reduce((s, d) => s + d.km, 0);
  const weekRuns = L.runs.filter((r) => r.date >= sunday && r.date <= today).length;
  const max = Math.max(...days.map((d) => d.km), 1);
  return (
    <section className="ui-card lg-now" aria-label="가장 최근 기록과 이번 주">
      {last && (
        <div className="lg-now-last">
          <p className="lg-now-k">가장 최근 기록 · {dateLabel(last.date)}</p>
          <p className="lg-now-name"><i className="lg-dot" data-t={last.type} aria-hidden="true" />{last.name}{last.plan && <Chip tone="green"><span aria-hidden="true">✓</span>계획대로</Chip>}</p>
          <dl className="lg-now-nums">
            <div><dt>거리</dt><dd><b className="num">{last.km.toFixed(1)}</b><small>km</small></dd></div>
            <div><dt>시간</dt><dd><b className="num">{last.time}</b></dd></div>
            <div><dt>페이스</dt><dd><b className="num">{last.pace}</b><small>/km</small></dd></div>
          </dl>
          {last.detail
            ? <A className={buttonClass({ variant: "secondary", block: true })} href={`/log/${last.detail}/`}>자세히 보기<IconChevronRight size={16} /></A>
            : <button type="button" className={buttonClass({ variant: "secondary", block: true })} onClick={() => onPick(last.id, last.date)} aria-haspopup="dialog">자세히 보기<IconChevronRight size={16} /></button>}
        </div>
      )}
      <div className="lg-now-week">
        <div className="lg-now-whead">
          <h2>이번 주 <span>{shortDate(sunday)} – {shortDate(isoPlus(sunday, 6))}</span></h2>
          <p><b className="num">{weekKm.toFixed(1)}</b>km · {weekRuns}회</p>
        </div>
        <ol className="lg-wk7" aria-label="이번 주 날마다 달린 거리">
          {days.map((d) => (
            <li key={d.iso} data-future={d.future || undefined} data-today={d.iso === today || undefined} aria-label={`${weekday(d.iso)}요일 ${d.future ? "아직" : d.km > 0 ? `${d.km.toFixed(1)}km` : "쉼"}${d.gym ? " · 헬스" : ""}${d.iso === today ? " · 오늘" : ""}`}>
              <span className="lg-wk7-km num" aria-hidden="true">{d.km > 0 ? d.km.toFixed(1) : ""}</span>
              <span className="lg-wk7-bar" aria-hidden="true"><i style={{ height: d.km > 0 ? `${Math.max(8, (d.km / max) * 100).toFixed(0)}%` : 0 }} /></span>
              <small data-dow={dowAttr(d.iso)} aria-hidden="true">{weekday(d.iso)}</small>
              {d.gym && <i className="lg-wk7-gym" aria-hidden="true" title="헬스" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
