"use client";
// 기록(24판 PcHistory·History, LAYOUT_MAP §2). 틀 B: 머리줄(목록·분석) → 이번 달 요약 + 1년 히트맵 → 거르기 줄 → 기록 표 2/3 + 고른 기록 칸 1/3.
// 자료는 예시 러너 피리(미리 보기). 코랄 주 버튼은 고른 기록 칸의 "자세히 보기" 하나뿐이다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconChevronDown, IconChevronRight, IconClose, IconDownload, IconSortArrow } from "@/components/icons";
import { Connections } from "@/components/log/Connections";
import { IconGym, IconRobom, IconWatch } from "@/components/log/LogIcons";
import { RunMap } from "@/components/log/RunMap";
import { YearCard } from "@/components/log/YearCard";
import { OverlayButton } from "@/components/shell";
import { A, Chip, Segmented, buttonClass, toast } from "@/components/ui";
import {
  LOG_ENTRIES, LOG_SYNC, TODAY_DAY, clock, dayOf, logView, routeOf, splitsOf, toSec, weekdayOf, type LogView,
  type GymEntry, type LogEntry, type RunEntry,
} from "@/data/log";
import { INSTALL_QR_SRC } from "@/lib/site";
import { LogAnalysis } from "./LogAnalysis";

const PREVIEW_NOTE = "미리 보기 · 기록 가져오기는 새 앱에서";
const LIMIT = 15;

type Tab = "list" | "stats";
type SortKey = "date" | "name" | "km" | "time" | "pace" | "hr" | "el";
type Filters = { kind: string; dist: string; per: string; dev: string };
const DEFAULT_FILTERS: Filters = { kind: "전체", dist: "전체", per: "최근 5주", dev: "전체" };
const FILTER_GROUPS: { label: string; key: keyof Filters; options: string[] }[] = [
  { label: "종류", key: "kind", options: ["전체", "러닝", "헬스"] },
  { label: "거리", key: "dist", options: ["전체", "5km 아래", "5~10km", "10km 이상"] },
  // 기간: 최근 5주 · 이번 달 · 지난달(달 이름은 미리 보기 시계로 민 달, 화면에서 채운다)
  { label: "기간", key: "per", options: ["최근 5주", "이번 달", "지난달"] },
  { label: "기기", key: "dev", options: ["전체", "워치", "로봄"] },
];
const SORT_NAMES: Record<SortKey, string> = { date: "날짜", name: "이름", km: "거리", time: "시간", pace: "페이스", hr: "심박", el: "고도" };
const SORT_DIR: Record<SortKey, [string, string]> = { date: ["오래된순", "최신순"], name: ["가나다순", "가나다 거꾸로"], km: ["짧은순", "긴순"], time: ["짧은순", "긴순"], pace: ["빠른순", "느린순"], hr: ["낮은순", "높은순"], el: ["낮은순", "높은순"] };
const WEEK_NAMES = ["이번 주", "지난주", "2주 전", "3주 전", "4주 전"];

const isRun = (e: LogEntry): e is RunEntry => e.kind === "run";
const order = (e: LogEntry) => dayOf(e.date) * 10 + (isRun(e) ? 1 : 0);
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
/** 기간 칸 글자: "이번 달" → "12월", "지난달" → "11월"(민 달). */
const perLabel = (L: LogView, option: string) => (option === "이번 달" ? `${L.summary.month.m}월` : option === "지난달" ? `${L.summary.prev.m}월` : option);
function passes(L: LogView, e: LogEntry, f: Filters) {
  if (f.kind !== "전체" && (f.kind === "러닝") !== isRun(e)) return false;
  // 달은 민 날짜로 본다(이야기 날짜 12/3 은 12/7 에 보면 12/4).
  const month = L.monthKeyOf(e.date);
  if (f.per === "이번 달" && month !== L.monthKey) return false;
  if (f.per === "지난달" && month !== L.prevMonthKey) return false;
  if (f.dist !== "전체") {
    if (!isRun(e)) return false;
    if (f.dist === "5km 아래" && !(e.km < 5)) return false;
    if (f.dist === "5~10km" && !(e.km >= 5 && e.km < 10)) return false;
    if (f.dist === "10km 이상" && !(e.km >= 10)) return false;
  }
  if (f.dev !== "전체") {
    const src = isRun(e) ? e.src : "robom";
    if (f.dev === "워치" && src === "robom") return false;
    if (f.dev === "로봄" && src === "watch") return false;
  }
  return true;
}
const mondayOf = (e: LogEntry) => dayOf(e.date) - weekdayOf(dayOf(e.date));
const THIS_MONDAY = TODAY_DAY - weekdayOf(TODAY_DAY);

// 탭은 주소 뒤 #analysis 로도 열린다(오늘 화면 "기록 › 분석" 바로가기).
const subscribeHash = (callback: () => void) => { window.addEventListener("hashchange", callback); return () => window.removeEventListener("hashchange", callback); };
const readHash = () => window.location.hash;
function setTabHash(tab: Tab) {
  window.history.replaceState(null, "", tab === "stats" ? "#analysis" : window.location.pathname);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function SourceIcons({ src }: { src: RunEntry["src"] | "gym" }) {
  // 화면 읽기 이름은 role=img + aria-label 로(1px 숨은 글자가 옆 글자와 겹쳐 잡히지 않게)
  if (src === "gym" || src === "robom") return <span className="lg-src" data-s="robom" title="로봄" role="img" aria-label="로봄"><IconRobom size={15} /></span>;
  if (src === "watch") return <span className="lg-src" data-s="watch" title="갤럭시 워치" role="img" aria-label="갤럭시 워치"><IconWatch size={15} /></span>;
  return (
    <span className="lg-srcs" title="갤럭시 워치 + 로봄" role="img" aria-label="갤럭시 워치 + 로봄">
      <span className="lg-src" data-s="watch"><IconWatch size={15} /></span>
      <span className="lg-src" data-s="robom"><IconRobom size={15} /></span>
    </span>
  );
}

export const SRC_TEXT: Record<RunEntry["src"], string> = { merged: "갤럭시 워치 + 로봄", watch: "갤럭시 워치 · 헬스 커넥트", robom: "로봄 · 갤럭시 S24" };

export function LogScreen() {
  // 날짜 글자·이번 달·올해는 미리 보기 하나의 시계(lib/preview-clock)로 민 값. 주 묶음은 이야기 주(플랜 주) 그대로.
  const L = logView(usePreviewClock());
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const tab: Tab = hash === "#analysis" ? "stats" : "list";
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [sel, setSel] = useState<string>("r1");
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);

  const rows = useMemo(() => {
    const list = LOG_ENTRIES.filter((e) => passes(L, e, filters));
    return [...list].sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      if (x == null && y == null) return order(b) - order(a);
      if (x == null) return 1;
      if (y == null) return -1;
      const c = typeof x === "string" ? x.localeCompare(String(y), "ko") : x - (y as number);
      return (sort.dir === "asc" ? c : -c) || order(b) - order(a);
    });
  }, [L, filters, sort]);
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

  // 주 묶음(날짜순일 때만)
  type Item = { sep: true; monday: number } | { sep: false; entry: LogEntry };
  const items: Item[] = [];
  let lastMonday: number | null = null;
  for (const entry of shown) {
    const monday = mondayOf(entry);
    if (sort.key === "date" && monday !== lastMonday) { items.push({ sep: true, monday }); lastMonday = monday; }
    items.push({ sep: false, entry });
  }
  const weekHead = (monday: number) => {
    const inWeek = rows.filter((e) => mondayOf(e) === monday);
    const runs = inWeek.filter(isRun);
    const gyms = inWeek.length - runs.length;
    const [am, ad] = L.monthDayOf(monday);
    const [bm, bd] = L.monthDayOf(monday + 6);
    const parts = [];
    if (runs.length) parts.push(`러닝 ${runs.length}회 · ${runs.reduce((s, r) => s + r.km, 0).toFixed(1)}km`);
    if (gyms) parts.push(`헬스 ${gyms}회`);
    return { name: WEEK_NAMES[(THIS_MONDAY - monday) / 7] ?? "", range: `${am}.${ad} – ${bm}.${bd}`, sum: parts.join(" · ") };
  };
  const s = L.summary;
  return (
    <div className="lg">
      <header className="ui-head lg-head">
        <div className="lg-titlebar">
          <h1 id="page-title">기록</h1>
          <Segmented label="기록 보기" value={tab} onChange={setTabHash} options={[{ value: "list", label: "목록" }, { value: "stats", label: "분석" }]} />
        </div>
        <div className="ui-head-actions">
          <span className="lg-sync"><i aria-hidden="true" />{LOG_SYNC.device} <b>연결됨</b><span className="lg-sync-at"> · {LOG_SYNC.at}</span></span>
          <button type="button" className={buttonClass({ variant: "secondary" })} onClick={() => toast(PREVIEW_NOTE)}><IconDownload size={17} />지금 가져오기</button>
        </div>
      </header>

      {/* T2 이번 달 요약 */}
      <section className="ui-card lg-top" aria-label={`${s.month.m}월 요약`}>
        <dl className="lg-stats">
          <div><dt>{s.month.m}월 거리</dt><dd><b className="num">{s.month.km.toFixed(1)}</b><small>km</small></dd><dd className="lg-stat-cmp">{s.prev.m}월 {s.prev.km.toFixed(1)}km</dd></div>
          <div><dt>{s.month.m}월 달린 횟수</dt><dd><b className="num">{s.month.runs}</b><small>회</small></dd><dd className="lg-stat-cmp">헬스 {s.month.gyms}회 · {s.month.time}</dd></div>
          <div><dt>{s.month.m}월 평균 페이스</dt><dd><b className="num">{s.month.pace}</b><small>/km</small></dd><dd className="lg-stat-cmp">{s.prev.m}월 {s.prev.pace}</dd></div>
          <div><dt>{s.year.year} 누적</dt><dd><b className="num">{Math.round(s.year.km).toLocaleString("ko-KR")}</b><small>km</small></dd><dd className="lg-stat-cmp">{s.year.runs}회 · {s.year.hours}시간</dd></div>
        </dl>
      </section>

      {/* T3 올해 달린 거리: 12달 막대 + 고른 달 달력(24판 §40) */}
      <YearCard key={`${L.frame.year}-${L.summary.month.m}`} onPickRun={(id) => { if (tab === "stats") setTabHash("list"); setFilters(DEFAULT_FILTERS); setMore(true); pick(id); }} />

      {tab === "stats" ? <LogAnalysis selectedId={selected && isRun(selected) ? selected.id : "r1"} onSelect={(id) => setSel(id)} /> : (
        <>
          {/* T4 거르기 줄 */}
          <div className="lg-filters" role="group" aria-label="기록 거르기">
            {FILTER_GROUPS.map((group) => (
              <div key={group.key} className="lg-fgroup" role="group" aria-label={group.label}>
                <span aria-hidden="true">{group.label}</span>
                <div className="ui-seg">
                  {group.options.map((option) => <button key={option} type="button" aria-pressed={filters[group.key] === option} onClick={() => setFilter(group.key, option)}>{perLabel(L, option)}</button>)}
                </div>
              </div>
            ))}
            {filtered && <button type="button" className={buttonClass({ variant: "quiet", size: "sm" })} onClick={() => { setFilters(DEFAULT_FILTERS); setMore(false); }}><IconClose size={15} />필터 지우기</button>}
          </div>

          <div className="lg-body">
            <section className="ui-card ui-card--flush lg-list" aria-labelledby="lg-list-title">
              <div className="lg-list-head">
                <h2 id="lg-list-title">기록 <b>{rows.length}</b>개</h2>
                <span className="ui-meta" aria-live="polite">{SORT_NAMES[sort.key]} {SORT_DIR[sort.key][sort.dir === "asc" ? 0 : 1]}</span>
              </div>
              {rows.length === 0 ? (
                <div className="lg-none">
                  <p>조건 하나를 빼 볼까요?</p>
                  <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => setFilters(DEFAULT_FILTERS)}>필터 지우기</button>
                </div>
              ) : (
                <>
                  <div className="ui-table-wrap lg-table-wrap">
                    <table className="ui-table lg-table">
                      <caption className="sr-only">최근 5주 기록</caption>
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
                            const head = weekHead(item.monday);
                            return <tr key={`w${item.monday}`} className="lg-week"><th colSpan={8} scope="rowgroup"><span><b>{head.name}</b> {head.range}</span><span>{head.sum}</span></th></tr>;
                          }
                          const e = item.entry;
                          const run = isRun(e);
                          const on = selected?.id === e.id;
                          return (
                            <tr key={e.id} data-click aria-current={on ? "true" : undefined} onClick={() => pick(e.id)}>
                              <td className="c-date"><b className="num">{L.shortDate(e.date)}</b> <small>{L.weekdayName(dayOf(e.date))}</small></td>
                              <td className="c-name">
                                <button type="button" className="lg-rowbtn" aria-pressed={on} onClick={(event) => { event.stopPropagation(); pick(e.id); }}>
                                  <i className="lg-dot" data-t={run ? e.type : "gym"} aria-hidden="true" />{e.name}
                                </button>
                                {run && e.src === "merged" && <Chip tone="green">합쳐짐</Chip>}
                                {run && e.best && <Chip tone="gold">최고 기록</Chip>}
                              </td>
                              <td className="r c-km">{run ? <><b className="num">{e.km.toFixed(1)}</b><small>km</small></> : <span className="sr-only">없음</span>}</td>
                              <td className="r c-time"><b className="num">{run ? e.time : e.minutes}</b>{!run && <small>분</small>}</td>
                              <td className="r c-pace">{run ? <b className="num">{e.pace}</b> : <span className="sr-only">없음</span>}</td>
                              <td className="r c-hr">{run && e.hr ? <b className="num">{e.hr}</b> : <span className="sr-only">없음</span>}</td>
                              <td className="r c-el">{run ? <><b className="num">+{e.elev}</b><small>m</small></> : <span className="sr-only">없음</span>}</td>
                              <td className="c-src"><SourceIcons src={run ? e.src : "gym"} /></td>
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
                        const head = weekHead(item.monday);
                        return <li key={`cw${item.monday}`} className="lg-cweek"><span><b>{head.name}</b> {head.range}</span><span>{head.sum}</span></li>;
                      }
                      const e = item.entry;
                      const run = isRun(e);
                      const day = dayOf(e.date);
                      return (
                        <li key={`c${e.id}`}>
                          <button type="button" className="lg-card" onClick={() => pick(e.id)} aria-haspopup="dialog">
                            <span className="lg-card-day" data-run={run || undefined}><small>{L.weekdayName(day)}</small><b className="num">{L.monthDayOf(day)[1]}</b></span>
                            <span className="lg-card-main">
                              <b>{e.name}{run && e.best && <Chip tone="gold">최고 기록</Chip>}</b>
                              <span className="lg-card-src"><SourceIcons src={run ? e.src : "gym"} />{run ? (e.src === "merged" ? "워치 + 로봄" : e.src === "watch" ? "갤럭시 워치" : "로봄") : "로봄"}</span>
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

            <aside className="lg-side" aria-label="고른 기록과 연결">
              <div className="lg-pane-slot">
                {selected && <Pane entry={selected} />}
              </div>
              <Connections />
              <section className="ui-card lg-phone" aria-labelledby="lg-phone-title">
                <img src={INSTALL_QR_SRC} alt="" width={56} height={56} />
                <div>
                  <h2 id="lg-phone-title">휴대폰에서 이어 하기</h2>
                  <p>기록 가져오기·워치 연결은 앱에서</p>
                </div>
                <OverlayButton overlay="phone" className={buttonClass({ variant: "secondary", size: "sm" })}>QR 크게</OverlayButton>
              </section>
            </aside>
          </div>
        </>
      )}

      <dialog ref={sheetRef} className="lg-sheet" aria-labelledby="lg-sheet-title" onClose={() => setSheet(false)} onClick={(event) => { if (event.target === sheetRef.current) setSheet(false); }}>
        {sheet && selected && (
          <>
            <div className="lg-sheet-head">
              <h2 id="lg-sheet-title">{L.shortDate(selected.date)} {selected.name}</h2>
              <button type="button" className="ui-modal-close" onClick={() => setSheet(false)} aria-label="닫기" title="닫기"><IconClose size={20} /></button>
            </div>
            <Pane entry={selected} inSheet />
          </>
        )}
      </dialog>
    </div>
  );
}

/** 고른 기록 미리 보기(R1). 넓은 화면은 오른쪽 칸, 좁은 화면은 시트 안. */
function Pane({ entry, inSheet = false }: { entry: LogEntry; inSheet?: boolean }) {
  const L = logView(usePreviewClock());
  if (entry.kind === "gym") return <GymPane entry={entry} inSheet={inSheet} />;
  const r = entry;
  const splits = splitsOf(r);
  const full = splits.filter((sp) => sp.to - sp.from > 0.99);
  const paces = splits.map((sp) => sp.pace);
  const fastest = full.reduce((best, sp) => (sp.pace < best.pace ? sp : best), full[0]);
  const lo = Math.min(...paces);
  const hi = Math.max(...paces);
  const day = dayOf(r.date);
  const Wrap = inSheet ? "div" : "section";
  return (
    <Wrap className={inSheet ? "lg-pane lg-pane--sheet" : "ui-card ui-card--flush lg-pane"} aria-label={inSheet ? undefined : "고른 기록"}>
      <div className="lg-pane-map">
        <RunMap key={r.id} run={r} path={routeOf(r.id)} km={r.km} label={`${r.place} ${r.km.toFixed(2)}km 달린 길`} mini splits={splits} />
        <span className="lg-place"><i aria-hidden="true" />{r.place}</span>
      </div>
      <div className="lg-pane-body">
        <p className="ui-meta">{L.dateLabel(day)} · {r.start}</p>
        <h3 className="lg-pane-title">{r.name}{r.plan && <Chip tone="green">계획대로</Chip>}{r.best && <Chip tone="gold">최고 기록</Chip>}</h3>
        <p className="lg-pane-km"><b className="num">{r.km.toFixed(2)}</b><small>km</small></p>
        <dl className="lg-pane-3">
          <div><dt>시간</dt><dd className="num">{r.time}</dd></div>
          <div><dt>페이스</dt><dd><span className="num">{r.pace}</span><small>/km</small></dd></div>
          {r.hr ? <div><dt>심박</dt><dd><span className="num">{r.hr}</span><small>bpm</small></dd></div> : <div><dt>케이던스</dt><dd>{r.cad != null ? <><span className="num">{r.cad}</span><small>spm</small></> : "이 기기는 안 줌"}</dd></div>}
        </dl>
        <div className="lg-bars" role="img" aria-label={`1km마다 페이스. 가장 빠른 km ${fastest.label}km ${clock(fastest.pace)}`}>
          <div className="lg-bars-row">
            {splits.map((sp) => (
              <span key={sp.label} title={`${sp.label}km ${clock(sp.pace)}`} data-fast={sp === fastest || undefined} style={{ height: `${Math.round(34 + (66 * (hi - sp.pace)) / (hi - lo || 1))}%` }} />
            ))}
          </div>
          <p><span>1km마다</span><span>가장 빠른 km · {fastest.label}km <b className="num">{clock(fastest.pace)}</b></span></p>
        </div>
        <dl className="lg-pane-3 lg-pane-3--sub">
          <div><dt>오르막</dt><dd><span className="num">+{r.elev}</span><small>m</small></dd></div>
          {r.hr ? <div><dt>케이던스</dt><dd>{r.cad != null ? <><span className="num">{r.cad}</span><small>spm</small></> : "이 기기는 안 줌"}</dd></div> : <div><dt>기록</dt><dd>로봄만</dd></div>}
          <div><dt>체감</dt><dd className="num">{r.feel}</dd></div>
        </dl>
        <p className="lg-pane-src"><SourceIcons src={r.src} /><span>{SRC_TEXT[r.src]}</span>{r.src === "merged" && <Chip tone="green">합쳐진 기록</Chip>}</p>
        {r.detail
          ? <A className={buttonClass({ variant: "primary", block: true })} href={`/log/${r.detail}/`}>자세히 보기<IconChevronRight size={17} /></A>
          : <button type="button" className={buttonClass({ variant: "primary", block: true })} onClick={() => toast("미리 보기 · 최근 기록 8개만 상세")}>자세히 보기<IconChevronRight size={17} /></button>}
      </div>
    </Wrap>
  );
}

function GymPane({ entry, inSheet }: { entry: GymEntry; inSheet: boolean }) {
  const L = logView(usePreviewClock());
  const day = dayOf(entry.date);
  const Wrap = inSheet ? "div" : "section";
  return (
    <Wrap className={inSheet ? "lg-pane lg-pane--sheet" : "ui-card lg-pane lg-pane--gym"} aria-label={inSheet ? undefined : "고른 기록"}>
      <div className="lg-pane-body">
        <span className="lg-gym-ic" aria-hidden="true"><IconGym size={26} /></span>
        <p className="ui-meta">{L.dateLabel(day)} · {entry.start}</p>
        <h3 className="lg-pane-title">{entry.name}</h3>
        <p className="ui-meta">{entry.program}</p>
        <p className="lg-pane-km"><b className="num">{entry.minutes}</b><small>분</small></p>
        <ul className="lg-ex">
          {entry.exercises.map(([name, sets]) => <li key={name}><span>{name}</span><b className="num">{sets}</b></li>)}
        </ul>
        <p className="lg-pane-src"><SourceIcons src="gym" /><span>로봄 · 헬스 기록</span></p>
      </div>
    </Wrap>
  );
}
