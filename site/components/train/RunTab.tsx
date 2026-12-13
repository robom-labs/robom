"use client";
// 훈련 › 러닝 (REVISION §50·§57, 보드 PcTrain25Run·PcTrain26Detail): 거르기 줄(목적 · 난이도 별 · 시간 · 장소 · 찾기) → 카드 40개
// → 내 훈련(로그인한 회원만). 카드를 누르면 자세히 보기가 크게 열린다(PC 가운데 큰 창 · 휴대폰 꽉 찬 화면).
// 오른쪽에 붙어 따라오던 좁은 칸은 없앴다(§57: 잘 안 보이고 쓰는 법이 안 읽힘). 모두 브라우저 안에서만 움직인다(미리 보기).
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 대회 속도 훈련 3개도 열리고, 내 훈련 개수 한도 · 한도 글이 없다.
import { useUnits } from "@/lib/prefs/display";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { IconChevronDown, IconClose, IconFilter, IconLock, IconSearch } from "@/components/icons";
import { NoticeButton } from "@/components/shell";
import { buttonClass, Segmented, toast } from "@/components/ui";
import { previewRunner } from "@/data/preview-runner";
import { useMemberView } from "@/components/auth/member";
import { compose, minutesLabel } from "@/data/train-compose";
import { PLACES, PURPOSE_ORDER, PURPOSES, STAR_LABEL, WORKOUT_LIBRARY, workoutById, type Place, type Purpose, type Stars as StarN, type Workout } from "@/data/train-library";
import { PREMIUM_LIMITS, premiumHas } from "@/lib/site";
import { LOCKS_ON, canSaveMore, workoutLocked } from "@/lib/unlock";
import { PurposeChip, Stars } from "./bits";
import { setHash } from "./stores";
import { MiniChart } from "./WorkoutChart";
import { WorkoutDetail } from "./WorkoutDetail";

type Sort = "base" | "short";
type TimeKey = "all" | "s" | "m" | "m2" | "l";
type Filters = { purpose: "all" | Purpose; stars: StarN[]; time: TimeKey; place: "all" | Place };
const NO_FILTER: Filters = { purpose: "all", stars: [], time: "all", place: "all" };
const SORTS = [{ value: "base", label: "기본순" }, { value: "short", label: "짧은 순" }] as const;
const TIMES: readonly { key: TimeKey; label: string; ok: (m: number) => boolean }[] = [
  { key: "all", label: "전체", ok: () => true },
  { key: "s", label: "20분까지", ok: (m) => m <= 20 },
  { key: "m", label: "20~40분", ok: (m) => m > 20 && m <= 40 },
  { key: "m2", label: "40~60분", ok: (m) => m > 40 && m <= 60 },
  { key: "l", label: "60분 넘게", ok: (m) => m > 60 },
];
const FILTER_NAMES: Record<keyof Filters, string> = { purpose: "목적", stars: "난이도", time: "시간", place: "장소" };
const STAR_KEYS = [1, 2, 3, 4, 5] as const;
/** 내 훈련 무료 한도(담은 것 + 만든 것) */
const MY_FREE = previewRunner.limits.savedWorkouts;
/** 오늘 플랜의 훈련(예시 러너 피리: 롱런 90분) */
const TODAY_ID = /롱런/.test(previewRunner.plan.todaySession.name) ? "long-run" : "easy-run";

const isActive = (f: Filters, key: keyof Filters) => (key === "stars" ? f.stars.length > 0 : f[key] !== "all");
const matches = (w: Workout, f: Filters, words: string) =>
  (!words || `${w.name}${w.desc}${PURPOSES[w.purpose]}`.toLowerCase().includes(words))
  && (f.purpose === "all" || w.purpose === f.purpose)
  && (!f.stars.length || f.stars.includes(w.stars))
  && TIMES.find((t) => t.key === f.time)!.ok(w.minutes)
  && (f.place === "all" || w.place === f.place);
const ORDER = new Map(WORKOUT_LIBRARY.map((w, index) => [w.id, index]));

/** 자세히 보기 창은 화면 안에 하나뿐이라 id 로 찾는다(그리는 중에는 건드리지 않는다). */
const sheetEl = () => document.getElementById("tr-sheet") as HTMLDialogElement | null;

export function RunTab({ hash }: { hash: string }) {
  const member = useMemberView().status === "member";
  const [minutesFor, setMinutesFor] = useState<Record<string, number>>({});
  const [filters, setFilters] = useState<Filters>(NO_FILTER);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("base");
  const [saved, setSaved] = useState<string[]>([]);
  const [planned, setPlanned] = useState<Record<string, boolean>>({});
  const [filtersOpen, setFiltersOpen] = useState(false);

  const todayId = member ? null : TODAY_ID;
  // 고른 훈련 = #조각(찾기에서 /train/#id 로 들어와도 열린다). 닫으면 비운다.
  const shown = workoutById(hash);
  const minutesOf = (w: Workout) => minutesFor[w.id] ?? w.minutes;

  useEffect(() => {
    const dialog = sheetEl();
    if (!shown || !dialog) return;
    if (!dialog.open) dialog.showModal();
    // 비슷한 훈련으로 바꾸면 맨 위부터 보이게
    dialog.scrollTop = 0;
  }, [shown]);

  const pick = (id: string) => setHash(id);
  const closeSheet = () => { sheetEl()?.close(); };
  const onSheetClose = () => {
    setHash("");
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  };
  /** 카드 아무 곳이나 눌러도 고른다(안쪽 버튼은 제 일을 한다). 키보드는 제목 버튼으로. */
  const onCardClick = (event: MouseEvent<HTMLLIElement>, id: string) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    pick(id);
  };
  const toggleSave = (w: Workout) => {
    const on = !saved.includes(w.id);
    if (on && !canSaveMore(saved.length, MY_FREE)) { toast(`내 훈련은 무료 ${MY_FREE}개까지 · ${premiumHas(PREMIUM_LIMITS.savedWorkouts)}`); return; }
    setSaved((now) => (on ? [...now, w.id] : now.filter((id) => id !== w.id)));
    toast(on ? `${w.name} · 내 훈련에 담음${member ? "" : " · 로그인하면 계속 남아요"}` : `${w.name} · 내 훈련에서 뺌`);
  };
  const togglePlan = (w: Workout) => {
    const on = !planned[w.id];
    setPlanned((now) => ({ ...now, [w.id]: on }));
    toast(on ? `${w.name} · 플랜에 넣음 · 날짜는 플랜 쪽에서 옮겨요` : `${w.name} · 플랜에서 뺌`);
  };

  // 거르기·정렬
  const words = query.trim().toLowerCase();
  const pool = useMemo(() => {
    const list = WORKOUT_LIBRARY.filter((w) => matches(w, filters, words));
    return [...list].sort((a, b) => (sort === "short" ? a.minutes - b.minutes : 0) || a.stars - b.stars || ORDER.get(a.id)! - ORDER.get(b.id)!);
  }, [words, filters, sort]);
  const filtered = (Object.keys(NO_FILTER) as (keyof Filters)[]).some((key) => isActive(filters, key)) || Boolean(words);
  const activeCount = (Object.keys(NO_FILTER) as (keyof Filters)[]).filter((key) => isActive(filters, key)).length;

  // 결과 0개: 켜진 조건 하나를 빼면 가장 많이 늘어나는 것
  const suggestion = useMemo(() => {
    if (pool.length) return null;
    let best: { key: keyof Filters; n: number } | null = null;
    for (const key of (Object.keys(NO_FILTER) as (keyof Filters)[]).filter((k) => isActive(filters, k))) {
      const next = { ...filters, [key]: NO_FILTER[key] } as Filters;
      const n = WORKOUT_LIBRARY.filter((w) => matches(w, next, words)).length;
      if (n && (!best || n > best.n)) best = { key, n };
    }
    return best;
  }, [pool.length, filters, words]);

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((now) => ({ ...now, [key]: value }));
  const toggleStar = (n: StarN) => setFilters((now) => ({ ...now, stars: now.stars.includes(n) ? now.stars.filter((x) => x !== n) : [...now.stars, n].sort() }));
  const clear = () => { setFilters(NO_FILTER); setQuery(""); };

  const similarOf = (w: Workout) => WORKOUT_LIBRARY.filter((other) => other.id !== w.id && other.purpose === w.purpose)
    .sort((a, b) => Math.abs(a.stars - w.stars) - Math.abs(b.stars - w.stars) || ORDER.get(a.id)! - ORDER.get(b.id)!)
    .slice(0, 3);

  const detailFor = (w: Workout, headingId: string, onClose?: () => void) => (
    <WorkoutDetail
      workout={w}
      title={w.name}
      minutes={minutesOf(w)}
      setMinutes={(value) => setMinutesFor((now) => ({ ...now, [w.id]: value }))}
      locked={workoutLocked(w)}
      inPlan={Boolean(planned[w.id])}
      onPlan={() => togglePlan(w)}
      saved={saved.includes(w.id)}
      onSave={() => toggleSave(w)}
      similar={similarOf(w)}
      onPick={pick}
      headingId={headingId}
      onClose={onClose}
    />
  );

  const units = useUnits();
  const card = (w: Workout, sub?: string) => {
    const comp = compose(w, w.minutes);
    const on = shown?.id === w.id;
    const locked = workoutLocked(w);
    return (
      <li key={w.id} id={w.id} className="tr-card" data-on={on || undefined} data-locked={locked || undefined} onClick={(event) => onCardClick(event, w.id)}>
        <div className="tr-chips">
          <PurposeChip purpose={w.purpose} />
          <Stars n={w.stars} />
          {sub ? <span className="tr-src tr-push">{sub}</span>
            : w.id === todayId ? <span className="tr-today-tag tr-push">오늘 플랜</span>
            : locked ? <span className="tr-lock tr-push"><IconLock size={13} strokeWidth={2.4} />프리미엄</span> : null}
        </div>
        <h3 className="tr-card-title"><button type="button" className="tr-card-pick" onClick={() => pick(w.id)} aria-current={on ? "true" : undefined}>{w.name}</button></h3>
        <p className="tr-card-desc">{w.desc}</p>
        <MiniChart comp={comp} />
        <p className="tr-card-foot"><b className="num">{minutesLabel(w.minutes)}</b><i aria-hidden="true" />약 {units.kmText(comp.km)}<i aria-hidden="true" />{PLACES[w.place]}</p>
      </li>
    );
  };

  // 창 안에서 비슷한 훈련을 누르면 pick 이 #조각을 바꿔 창 내용도 바뀐다.
  const mine = saved.map((id) => workoutById(id)!).filter(Boolean);

  return (
    <>
      <section className="tr-filters" aria-label="훈련 거르기">
        <div className="tr-fhead">
          <button type="button" className="tr-ftoggle" aria-expanded={filtersOpen} aria-controls="tr-fbody" onClick={() => setFiltersOpen((now) => !now)}>
            <IconFilter size={17} />거르기{activeCount > 0 && <b className="num">{activeCount}</b>}<IconChevronDown size={16} />
          </button>
          <label className="ui-search tr-q">
            <IconSearch size={17} />
            <input className="ui-input" type="search" placeholder="훈련 이름 찾기" aria-label="훈련 이름 찾기" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="tr-fbody" id="tr-fbody" data-open={filtersOpen || undefined}>
          <div className="tr-frow" role="group" aria-label="목적">
            <span className="tr-fk" aria-hidden="true">목적</span>
            {(["all", ...PURPOSE_ORDER] as const).map((key) => (
              <button key={key} type="button" className="ui-chip" aria-pressed={filters.purpose === key} onClick={() => set("purpose", key)}>{key === "all" ? "전체" : PURPOSES[key]}</button>
            ))}
          </div>
          <div className="tr-frow" role="group" aria-label="난이도 (여러 개 고르기)">
            <span className="tr-fk" aria-hidden="true">난이도</span>
            {STAR_KEYS.map((n) => (
              <button key={n} type="button" className="ui-chip tr-starchip" aria-pressed={filters.stars.includes(n)} onClick={() => toggleStar(n)} title={STAR_LABEL[n]} aria-label={`별 ${n}개 · ${STAR_LABEL[n]}`}>
                <span aria-hidden="true">★</span><span className="num">{n}</span>
              </button>
            ))}
          </div>
          <div className="tr-frow" role="group" aria-label="시간">
            <span className="tr-fk" aria-hidden="true">시간</span>
            {TIMES.map((t) => <button key={t.key} type="button" className="ui-chip" aria-pressed={filters.time === t.key} onClick={() => set("time", t.key)}>{t.label}</button>)}
          </div>
          <div className="tr-frow" role="group" aria-label="장소">
            <span className="tr-fk" aria-hidden="true">장소</span>
            {(["all", "track", "park", "mill", "any"] as const).map((key) => <button key={key} type="button" className="ui-chip" aria-pressed={filters.place === key} onClick={() => set("place", key)}>{key === "all" ? "전체" : PLACES[key]}</button>)}
          </div>
        </div>
      </section>
      <div className="tr-resline">
        <p className="tr-count" aria-live="polite">{filtered ? <>{WORKOUT_LIBRARY.length}개 중 </> : <>훈련 </>}<b className="num">{pool.length}</b>개</p>
        {filtered && <button type="button" className="tr-clear" onClick={clear}><IconClose size={14} />조건 지우기</button>}
        <Segmented label="정렬" value={sort} onChange={(value) => setSort(value)} options={SORTS} />
      </div>

      <div className="tr-body">
        <div className="tr-listcol">
          {pool.length ? (
            <ul className="tr-cards">{pool.map((w) => card(w))}</ul>
          ) : (
            <div className="tr-empty">
              <p><b>조건 하나를 빼 볼까요?</b></p>
              {suggestion ? <button type="button" className={buttonClass({ variant: "secondary" })} onClick={() => set(suggestion.key, NO_FILTER[suggestion.key])}>{FILTER_NAMES[suggestion.key]} 조건 빼기 · {suggestion.n}개</button> : <button type="button" className={buttonClass({ variant: "secondary" })} onClick={clear}>조건 모두 지우기</button>}
            </div>
          )}

          {member && (
            <section className="tr-mine" aria-labelledby="tr-mine-title">
              <div className="tr-sec-head"><h2 className="ui-h2" id="tr-mine-title">내 훈련</h2><span className="tr-small">담은 {mine.length} · 만든 0{LOCKS_ON && ` (${MY_FREE}개까지 무료)`}</span></div>
              <ul className="tr-cards">
                {mine.map((w) => card(w, "담음"))}
                <li className="tr-add"><NoticeButton className="tr-add-btn" message="내 훈련 만들기는 새 로봄 앱에서 · 구간을 골라 저장하면 여기에도 보여요"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>내 훈련 만들기</NoticeButton></li>
              </ul>
            </section>
          )}
        </div>
      </div>

      <dialog id="tr-sheet" className="tr-sheet" aria-labelledby="tr-detail-title" onClose={onSheetClose} onClick={(event) => { if (event.target === event.currentTarget) closeSheet(); }}>
        {shown && detailFor(shown, "tr-detail-title", closeSheet)}
      </dialog>
    </>
  );
}
