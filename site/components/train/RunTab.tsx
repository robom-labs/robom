"use client";
// 훈련 › 러닝 (LAYOUT_MAP §4, 보드 PcTrain·Train): 오늘 띠 → 지금 나에게 맞는 훈련 3 → 거르기 줄 → 카드 2열 + 오른쪽 상세 칸.
// 태블릿·휴대폰에서는 카드를 누르면 같은 설명이 시트로 올라온다. 모두 브라우저 안에서만 움직인다(미리 보기).
import { useMemo, useState, type MouseEvent } from "react";
import { IconChevronDown, IconClock, IconClose, IconFilter, IconLock, IconPhone, IconPin, IconSearch } from "@/components/icons";
import { AppLink, NoticeButton, OverlayButton } from "@/components/shell";
import { A, buttonClass, Segmented, toast } from "@/components/ui";
import { PREVIEW_WEEK_RUNS } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { previewRunner, previewWeek } from "@/data/preview-runner";
import { useMemberView } from "@/components/auth/member";
import { compose, minutesLabel } from "@/data/train-compose";
import {
  EFFORT_LABEL, MY_MADE_LIMIT, MY_WORKOUTS, PLACES, PURPOSE_ORDER, PURPOSES, WORKOUT_LIBRARY, effortDots, recommendationsFor, workoutById,
  type MyWorkout, type Place, type Purpose, type Workout,
} from "@/data/train-library";
import { PREMIUM_LIMITS, PREMIUM_NOTIFY, PREMIUM_STATUS, PREMIUM_STATUS_SHORT, TASTE_LIMIT, premiumHas, tasteTryLabel } from "@/lib/site";
import { Dots, Heart, PurposeChip, ReasonIcon, fmt } from "./bits";
import { openTaste, setHash, useTaste } from "./stores";
import { MiniChart, PlanBar } from "./WorkoutChart";
import { WorkoutDetail } from "./WorkoutDetail";

type Sort = "rec" | "like" | "short";
type TimeKey = "all" | "s" | "m" | "m2" | "l";
type Filters = { purpose: "all" | Purpose; time: TimeKey; effort: "all" | 1 | 2 | 3; place: "all" | Place };
const NO_FILTER: Filters = { purpose: "all", time: "all", effort: "all", place: "all" };
const LIMIT = 18;
const RECS = recommendationsFor();
/** 로그인한 회원(아직 플랜·기록 없음): 예시 러너(피리)의 플랜에서 나온 이유 대신 처음 시작 기준 3개. */
const MEMBER_RECS: typeof RECS = [
  { id: "run-walk", icon: "goal", reason: "처음 시작 · 걷기와 달리기 번갈아" },
  { id: "easy-run", icon: "feel", reason: "말할 수 있는 속도 · 꾸준히" },
  { id: "long-run", icon: "plan", reason: "주 1번 · 오래 달리는 힘" },
];
const SORTS = [{ value: "rec", label: "추천순" }, { value: "like", label: "좋아요 많은 순" }, { value: "short", label: "짧은 순" }] as const;
const TIMES: readonly { key: TimeKey; label: string; ok: (m: number) => boolean }[] = [
  { key: "all", label: "전체", ok: () => true },
  { key: "s", label: "20분 이하", ok: (m) => m <= 20 },
  { key: "m", label: "20~40분", ok: (m) => m > 20 && m <= 40 },
  { key: "m2", label: "40~60분", ok: (m) => m > 40 && m <= 60 },
  { key: "l", label: "60분 넘게", ok: (m) => m > 60 },
];
const FILTER_NAMES: Record<keyof Filters, string> = { purpose: "목적", time: "시간", effort: "난이도", place: "장소" };
/** 추천순: 추천 3개 → 지구력·속도 먼저(10K 플랜), 보통 난이도, 좋아요 미리 보기 숫자 */
const PURPOSE_WEIGHT: Record<Purpose, number> = { endu: 3, speed: 2.6, rec: 2, base: 1.6, hill: 1.3 };
const fit = (w: Workout, recs: typeof RECS) => {
  const ri = recs.findIndex((rec) => rec.id === w.id);
  if (ri >= 0) return 100 - ri;
  return PURPOSE_WEIGHT[w.purpose] + (w.effort === 2 ? 0.4 : 0) - (w.effort === 3 && w.purpose !== "speed" ? 0.6 : 0) + w.likes / 5000;
};
const matches = (w: Workout, minutes: number, f: Filters) =>
  (f.purpose === "all" || w.purpose === f.purpose) && TIMES.find((t) => t.key === f.time)!.ok(minutes) && (f.effort === "all" || effortDots(w.effort) === f.effort) && (f.place === "all" || w.place === f.place);

/** 시트는 화면 안에 하나뿐이라 id 로 찾는다(그리는 중에는 건드리지 않는다). */
const sheetEl = () => document.getElementById("tr-sheet") as HTMLDialogElement | null;
const isWide = () => typeof window !== "undefined" && window.matchMedia("(min-width: 1200px)").matches;

type Resolved = { key: string; workout: Workout; my: MyWorkout | null };
function resolve(key: string): Resolved | null {
  const my = MY_WORKOUTS.find((item) => item.id === key);
  if (my) { const w = workoutById(my.base); return w ? { key, workout: w, my } : null; }
  const w = workoutById(key);
  return w ? { key, workout: w, my: null } : null;
}

/** 로그인한 회원(QA 2): 예시 러너(피리)의 플랜·주간 대신 처음 시작 모습 — /today/ 첫 방문과 같은 "20분 걷뛰기". */
function MemberTodayStrip() {
  return (
    <section className="tr-today" aria-labelledby="tr-today-title">
      <div className="tr-today-main">
        <p className="tr-today-kick"><span className="tr-today-chip"><i aria-hidden="true" />처음 할 일</span><span>플랜 없이 시작</span></p>
        <h2 id="tr-today-title" className="tr-today-title">첫 달리기 20분 걷뛰기</h2>
        <p className="tr-today-pace">걷기 5분 · 1분 뛰고 2분 걷기 × 3 · 걷기 6분 · 말할 수 있는 속도</p>
      </div>
      <div className="tr-today-week">
        <p className="tr-today-wk"><b>이번 주</b><span>플랜 고르면 요일별 훈련</span></p>
        <div className="tr-today-acts">
          <AppLink className={buttonClass({ variant: "primary" })}>앱에서 첫 달리기</AppLink>
          <A className="tr-link" href="/today/#plan-pick">플랜 고르기</A>
        </div>
      </div>
    </section>
  );
}

function TodayStrip() {
  const session = previewRunner.plan.todaySession;
  const long = workoutById("long-run")!;
  const comp = compose(long, session.minutes);
  // 날짜·요일은 미리 보기 하나의 시계(lib/preview-clock)로 진짜 오늘에 맞춘다.
  const clock = usePreviewClock();
  const week = previewWeek(clock);
  const { month, day: date, weekday } = clock.day;
  return (
    <section className="tr-today" aria-labelledby="tr-today-title">
      <div className="tr-today-main">
        <p className="tr-today-kick"><span className="tr-today-chip"><i aria-hidden="true" />오늘 · {month}월 {date}일 {weekday}</span><span>{previewRunner.plan.name} · {previewRunner.plan.week}주차</span></p>
        <h2 id="tr-today-title" className="tr-today-title">{session.name} {session.minutes}분</h2>
        <p className="tr-today-pace">편하게 <b className="num">{session.pace}</b>/km · 약 <b className="num">{comp.km.toFixed(1)}</b>km</p>
        <PlanBar comp={comp} />
      </div>
      <div className="tr-today-week">
        <p className="tr-today-wk"><b>이번 주</b><span>{PREVIEW_WEEK_RUNS}</span></p>
        <ol className="tr-week">
          {week.map((day) => (
            <li key={day.date} data-s={day.state}>
              <span className="tr-week-d">{day.state === "today" ? "오늘" : day.day}</span>
              <span className="tr-week-dot" role="img" aria-label={day.state === "done" ? "완료" : day.state === "today" ? "오늘" : day.state === "rest" ? (day.title === "옮김" ? "옮김" : "쉬는 날") : "예정"} />
              <span className="tr-week-t" title={day.title}>{day.title.replace(/(이지|템포|회복)런/, "$1").replace(/(\d+)분$/, "$1")}</span>
            </li>
          ))}
        </ol>
        <div className="tr-today-acts">
          <OverlayButton overlay="phone" className={buttonClass({ variant: "secondary", size: "sm", className: "tr-only-wide" })}><IconPhone size={16} />휴대폰으로 보내기</OverlayButton>
          <AppLink className={buttonClass({ variant: "primary", className: "tr-only-phone" })}>앱에서 달리기 <small className="tr-btn-sub">{session.minutes}분</small></AppLink>
          <A className="tr-link" href="/plan/">플랜 보기</A>
        </div>
      </div>
    </section>
  );
}

export function RunTab({ hash }: { hash: string }) {
  const taste = useTaste();
  const tasteLeft = Math.max(0, TASTE_LIMIT - taste.length);
  const [minutesFor, setMinutesFor] = useState<Record<string, number>>({});
  const [list, setList] = useState<"all" | "mine">("all");
  const [filters, setFilters] = useState<Filters>(NO_FILTER);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("rec");
  const [more, setMore] = useState(false);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({ "tempo-run": true, "yasso-800": true });
  // 로그인한 회원은 예시 러너가 담은 훈련·만든 훈련 대신 내 것(처음엔 0개). 서버에 내 훈련 표가 생기기 전까지 이 화면 안에서만.
  const member = useMemberView().status === "member";
  const [savedMember, setSavedMember] = useState<Record<string, boolean>>({});
  const savedNow = member ? savedMember : saved;
  const myList = member ? [] : MY_WORKOUTS;
  const recs = member ? MEMBER_RECS : RECS;
  const [panelOpen, setPanelOpen] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState<string | null>(null);

  const selected = resolve(hash) ?? resolve(recs[0].id)!;
  const minutesOf = (r: Resolved) => minutesFor[r.key] ?? r.my?.minutes ?? r.workout.minutes;
  const likesOf = (w: Workout) => w.likes + (liked[w.id] ? 1 : 0);
  const lockedOf = (w: Workout) => Boolean(w.premium) && !taste.includes(w.id);

  const pick = (key: string) => {
    setHash(key);
    setPanelOpen(true);
    if (!isWide()) {
      setSheetKey(key);
      const dialog = sheetEl();
      if (dialog && !dialog.open) dialog.showModal();
    }
  };
  const closeSheet = () => { sheetEl()?.close(); };
  /** 카드 아무 곳이나 눌러도 고른다(안쪽 버튼은 제 일을 한다). 키보드는 제목 버튼으로. */
  const onCardClick = (event: MouseEvent<HTMLLIElement>, key: string) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    pick(key);
  };
  const tryTaste = (w: Workout) => {
    if (openTaste(w.id)) toast(`${w.name} · 사전 체험으로 열림 · 남은 ${Math.max(0, tasteLeft - 1)}/${TASTE_LIMIT}`);
    else toast(`사전 체험 ${TASTE_LIMIT}개 모두 사용 · ${PREMIUM_NOTIFY}`);
  };
  const toggleLike = (w: Workout) => setLiked((now) => ({ ...now, [w.id]: !now[w.id] }));
  const toggleSave = (w: Workout, title: string) => (member ? setSavedMember : setSaved)((now) => {
    const on = !now[w.id];
    toast(on ? `${title} · 내 훈련에 담음` : `${title} · 내 훈련에서 뺌`);
    return { ...now, [w.id]: on };
  });

  // 거르기·정렬
  const words = query.trim().toLowerCase();
  const pool = useMemo(() => {
    const base = WORKOUT_LIBRARY.filter((w) => (!words || `${w.name}${w.desc}${PURPOSES[w.purpose]}`.toLowerCase().includes(words)) && matches(w, w.minutes, filters));
    const sorted = [...base];
    if (sort === "like") sorted.sort((a, b) => b.likes - a.likes);
    else if (sort === "short") sorted.sort((a, b) => a.minutes - b.minutes || b.likes - a.likes);
    else sorted.sort((a, b) => fit(b, recs) - fit(a, recs));
    return sorted;
  }, [words, filters, sort, recs]);
  const filtered = filters.purpose !== "all" || filters.time !== "all" || filters.effort !== "all" || filters.place !== "all" || Boolean(words);
  const hashIndex = pool.findIndex((w) => w.id === hash);
  const showAll = more || hashIndex >= LIMIT;
  const shown = showAll ? pool : pool.slice(0, LIMIT);
  const activeCount = (Object.keys(NO_FILTER) as (keyof Filters)[]).filter((key) => filters[key] !== "all").length;

  // 결과 0개: 켜진 조건 하나를 빼면 가장 많이 늘어나는 것
  const suggestion = useMemo(() => {
    if (pool.length) return null;
    let best: { key: keyof Filters; n: number } | null = null;
    (Object.keys(NO_FILTER) as (keyof Filters)[]).filter((key) => filters[key] !== "all").forEach((key) => {
      const next = { ...filters, [key]: "all" } as Filters;
      const n = WORKOUT_LIBRARY.filter((w) => (!words || `${w.name}${w.desc}`.toLowerCase().includes(words)) && matches(w, w.minutes, next)).length;
      if (n && (!best || n > best.n)) best = { key, n };
    });
    return best as { key: keyof Filters; n: number } | null;
  }, [pool.length, filters, words]);

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => { setFilters((now) => ({ ...now, [key]: value })); setMore(false); };
  const clear = () => { setFilters(NO_FILTER); setQuery(""); setMore(false); };

  const similarOf = (w: Workout) => WORKOUT_LIBRARY.filter((other) => other.id !== w.id && other.purpose === w.purpose)
    .sort((a, b) => Math.abs(effortDots(a.effort) - effortDots(w.effort)) - Math.abs(effortDots(b.effort) - effortDots(w.effort)) || b.likes - a.likes)
    .slice(0, 3)
    .map((other) => ({ workout: other, locked: lockedOf(other), likes: likesOf(other) }));

  const detailFor = (r: Resolved, headingId: string, onClose?: () => void) => {
    const w = r.workout;
    const ri = recs.findIndex((rec) => rec.id === w.id);
    return (
      <WorkoutDetail
        workout={w}
        title={r.my?.title ?? w.name}
        minutes={minutesOf(r)}
        setMinutes={(value) => setMinutesFor((now) => ({ ...now, [r.key]: value }))}
        rec={!r.my && ri >= 0 ? { no: ri + 1, rec: recs[ri] } : null}
        locked={lockedOf(w)}
        tasted={Boolean(w.premium) && taste.includes(w.id)}
        tasteLeft={tasteLeft}
        onTaste={() => tryTaste(w)}
        likes={likesOf(w)}
        liked={Boolean(liked[w.id])}
        onLike={() => toggleLike(w)}
        saved={Boolean(savedNow[w.id])}
        onSave={() => toggleSave(w, r.my?.title ?? w.name)}
        similar={similarOf(w)}
        onPick={(id) => pick(id)}
        headingId={headingId}
        onClose={onClose}
      />
    );
  };

  const card = (w: Workout, opts: { title?: string; key: string; minutes?: number; sub?: string }) => {
    const minutes = opts.minutes ?? w.minutes;
    const comp = compose(w, minutes);
    const ri = recs.findIndex((rec) => rec.id === w.id);
    const locked = lockedOf(w);
    const on = selected.key === opts.key;
    const title = opts.title ?? w.name;
    return (
      <li key={opts.key} id={opts.key} className="tr-card" data-on={on || undefined} data-locked={locked || undefined} onClick={(event) => onCardClick(event, opts.key)}>
        <div className="tr-chips">
          <PurposeChip purpose={w.purpose} />
          {!opts.sub && ri >= 0 && <span className="tr-recno">추천 {ri + 1}</span>}
          {opts.sub && <span className="tr-src">{opts.sub}</span>}
          {w.premium && (locked ? <span className="tr-prem tr-push"><IconLock size={12} strokeWidth={2.4} />프리미엄</span> : <span className="tr-tasted tr-push">사전 체험으로 열림</span>)}
        </div>
        <h3 className="tr-card-title"><button type="button" className="tr-card-pick" onClick={() => pick(opts.key)} aria-current={on ? "true" : undefined}>{title}</button></h3>
        <p className="tr-card-desc">{opts.title ? `${w.name} · ${w.desc}` : w.desc}</p>
        <p className="tr-meta"><span className="tr-meta-it"><Dots effort={w.effort} />{EFFORT_LABEL[w.effort]}</span><span className="tr-meta-it"><IconClock size={14} />{minutesLabel(minutes)}</span><span className="tr-meta-it"><IconPin size={14} />{PLACES[w.place]}</span></p>
        <MiniChart comp={comp} />
        <p className="tr-card-who"><b>이런 분께</b>{w.who}</p>
        <div className="tr-card-foot">
          <button type="button" className="tr-like tr-like--sm" aria-pressed={Boolean(liked[w.id])} onClick={() => toggleLike(w)} aria-label={`${title} 좋아요 ${fmt(likesOf(w))} · 미리 보기 숫자`}><Heart on={Boolean(liked[w.id])} size={15} /><span className="num">{fmt(likesOf(w))}</span></button>
          {locked
            ? (tasteLeft > 0 ? <button type="button" className="tr-taste" onClick={() => tryTaste(w)}>{tasteTryLabel(tasteLeft)}</button> : <span className="tr-card-sum">프리미엄 · {PREMIUM_STATUS_SHORT}</span>)
            : <span className="tr-card-sum">{comp.summary}</span>}
        </div>
      </li>
    );
  };

  // 시트 안에서 비슷한 훈련을 누르면 pick 이 sheetKey 를 바꿔 시트 내용도 바뀐다.
  const sheetShown = sheetKey ? resolve(sheetKey) : null;
  const myMade = myList.filter((item) => item.source === "made").length;
  const savedCount = Object.values(savedNow).filter(Boolean).length;

  return (
    <>
      {member ? <MemberTodayStrip /> : <TodayStrip />}

      <section className="tr-recs" aria-labelledby="tr-recs-title">
        <div className="tr-sec-head">
          <h2 className="ui-h2" id="tr-recs-title">지금 나에게 맞는 훈련</h2>
          <span className="tr-small">{member ? "처음 시작 기준 · 플랜 고르면 맞춤" : `Lv.${previewRunner.level} · ${previewRunner.plan.name} ${previewRunner.plan.week}/${previewRunner.plan.weeks}주 · 이번 주 플랜 기준`}</span>
        </div>
        <ol className="tr-rec-list">
          {recs.map((rec, index) => {
            const w = workoutById(rec.id)!;
            const comp = compose(w);
            const locked = lockedOf(w);
            const on = selected.key === w.id;
            return (
              <li key={rec.id} className="tr-rec" data-on={on || undefined} onClick={(event) => onCardClick(event, w.id)}>
                <p className="tr-why-line"><ReasonIcon kind={rec.icon} />{rec.reason}</p>
                <h3 className="tr-rec-title"><span className="num" aria-hidden="true">{index + 1}</span><button type="button" className="tr-card-pick" onClick={() => pick(w.id)} aria-current={on ? "true" : undefined}>{w.name}</button>{w.premium && locked && <span className="tr-prem tr-push"><IconLock size={12} strokeWidth={2.4} />프리미엄</span>}</h3>
                <p className="tr-card-desc">{w.desc}</p>
                <p className="tr-meta"><PurposeChip purpose={w.purpose} /><span className="tr-meta-it"><Dots effort={w.effort} />{EFFORT_LABEL[w.effort]}</span><span className="tr-meta-it"><IconClock size={14} />{minutesLabel(w.minutes)}</span><span className="tr-meta-it"><IconPin size={14} />{PLACES[w.place]}</span></p>
                <MiniChart comp={comp} />
                <div className="tr-card-foot">
                  <button type="button" className="tr-like tr-like--sm" aria-pressed={Boolean(liked[w.id])} onClick={() => toggleLike(w)} aria-label={`${w.name} 좋아요 ${fmt(likesOf(w))} · 미리 보기 숫자`}><Heart on={Boolean(liked[w.id])} size={15} /><span className="num">{fmt(likesOf(w))}</span></button>
                  {locked && tasteLeft > 0 ? <button type="button" className="tr-taste" onClick={() => tryTaste(w)}>{tasteTryLabel(tasteLeft)}</button> : <span className="tr-card-sum">{comp.summary}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="tr-lib" aria-labelledby="tr-lib-title">
        <div className="tr-lib-head">
          <h2 className="ui-h2" id="tr-lib-title">훈련법</h2>
          <div className="ui-seg tr-libtabs" role="group" aria-label="훈련 목록">
            <button type="button" aria-pressed={list === "all"} onClick={() => { setList("all"); setMore(false); }}>전체 훈련 <span className="num">{WORKOUT_LIBRARY.length}</span></button>
            <button type="button" aria-pressed={list === "mine"} onClick={() => setList("mine")}>내 훈련 <span className="num">{myList.length}</span></button>
          </div>
          <p className="tr-taste-band"><IconLock size={14} strokeWidth={2.2} /><span>{PREMIUM_STATUS}</span><b>남은 {tasteLeft}/{TASTE_LIMIT}</b></p>
          {list === "all" && (
            <label className="ui-search tr-q">
              <IconSearch size={17} />
              <input className="ui-input" type="search" placeholder="훈련 찾기" aria-label="훈련 찾기" value={query} onChange={(event) => { setQuery(event.target.value); setMore(false); }} />
            </label>
          )}
        </div>

        {list === "all" ? (
          <>
            <div className="tr-filters">
              <button type="button" className="tr-ftoggle" aria-expanded={filtersOpen} aria-controls="tr-fbody" onClick={() => setFiltersOpen((now) => !now)}>
                <IconFilter size={17} />거르기{activeCount > 0 && <b className="num">{activeCount}</b>}<IconChevronDown size={16} />
              </button>
              <div className="tr-fbody" id="tr-fbody" data-open={filtersOpen || undefined}>
                <div className="tr-frow" role="group" aria-label="목적">
                  <span className="tr-fk" aria-hidden="true">목적</span>
                  {(["all", ...PURPOSE_ORDER] as const).map((key) => (
                    <button key={key} type="button" className="ui-chip" aria-pressed={filters.purpose === key} onClick={() => set("purpose", key)}>
                      {key === "all" ? "전체" : PURPOSES[key]} <small className="num">{key === "all" ? WORKOUT_LIBRARY.length : WORKOUT_LIBRARY.filter((w) => w.purpose === key).length}</small>
                    </button>
                  ))}
                </div>
                <div className="tr-frow" role="group" aria-label="시간">
                  <span className="tr-fk" aria-hidden="true">시간</span>
                  {TIMES.map((t) => <button key={t.key} type="button" className="ui-chip" aria-pressed={filters.time === t.key} onClick={() => set("time", t.key)}>{t.label}</button>)}
                </div>
                <div className="tr-frow" role="group" aria-label="난이도">
                  <span className="tr-fk" aria-hidden="true">난이도</span>
                  {(["all", 1, 2, 3] as const).map((value) => (
                    <button key={value} type="button" className="ui-chip" aria-pressed={filters.effort === value} onClick={() => set("effort", value)}>
                      {value === "all" ? "전체" : <><Dots effort={value} />{["", "쉬움", "보통", "힘듦"][value]}</>}
                    </button>
                  ))}
                </div>
                <div className="tr-frow" role="group" aria-label="장소">
                  <span className="tr-fk" aria-hidden="true">장소</span>
                  {(["all", "track", "park", "mill", "any"] as const).map((key) => <button key={key} type="button" className="ui-chip" aria-pressed={filters.place === key} onClick={() => set("place", key)}>{key === "all" ? "전체" : PLACES[key]}</button>)}
                </div>
              </div>
            </div>
            <div className="tr-resline">
              <p className="tr-count" aria-live="polite">{filtered ? <>{WORKOUT_LIBRARY.length}개 중 </> : <>훈련 </>}<b className="num">{pool.length}</b>개</p>
              {filtered && <button type="button" className="tr-clear" onClick={clear}><IconClose size={14} />필터 지우기</button>}
              <span className="tr-note"><Heart on size={12} />좋아요 수는 미리 보기 숫자</span>
              <Segmented label="정렬" value={sort} onChange={(value) => setSort(value)} options={SORTS} />
            </div>
          </>
        ) : (
          <div className="tr-resline tr-mine-head">
            <p className="tr-count">내가 만든 훈련 <b className="num">{myMade}/{MY_MADE_LIMIT}</b> · 담은 훈련 <b className="num">{savedCount}</b>개</p>
            <NoticeButton className={buttonClass({ variant: "secondary", size: "sm" })} message={`내가 만든 훈련 무료 ${MY_MADE_LIMIT}개까지 · ${premiumHas(PREMIUM_LIMITS.savedWorkouts)} · 새 훈련은 앱에서`}>새 훈련 만들기 <small className="tr-btn-sub">{myMade}/{MY_MADE_LIMIT} 모두 사용</small></NoticeButton>
          </div>
        )}

        <div className="tr-body" data-panel={panelOpen || undefined}>
          <div className="tr-listcol">
            {list === "all" ? (
              pool.length ? (
                <ul className="tr-cards">{shown.map((w) => card(w, { key: w.id }))}</ul>
              ) : (
                <div className="tr-empty">
                  <p><b>조건 하나를 빼 볼까요?</b></p>
                  {suggestion ? <button type="button" className={buttonClass({ variant: "secondary" })} onClick={() => set(suggestion.key, "all")}>{FILTER_NAMES[suggestion.key]} 조건 빼기 · {suggestion.n}개</button> : <button type="button" className={buttonClass({ variant: "secondary" })} onClick={clear}>필터 모두 지우기</button>}
                </div>
              )
            ) : (
              myList.length === 0 ? <div className="tr-empty"><p><b>내 훈련 0개</b></p><p>훈련 카드 담기 · 앱에서 만들기</p></div> : <ul className="tr-cards">
                {myList.map((my) => {
                  const w = workoutById(my.base)!;
                  return card(w, { key: my.id, title: my.title, minutes: my.minutes, sub: `${my.source === "made" ? "내가 만듦" : "담은 훈련"} · ${my.count}번 · 최근 ${my.last}` });
                })}
              </ul>
            )}
            {list === "all" && pool.length > LIMIT && (
              <button type="button" className={buttonClass({ variant: "secondary", block: true, className: "tr-more" })} aria-expanded={showAll} onClick={() => setMore(!showAll)}>
                {showAll ? "접기" : `나머지 ${pool.length - LIMIT}개 더 보기`}<IconChevronDown size={16} className={showAll ? "tr-flip" : undefined} />
              </button>
            )}
          </div>
          <aside className="tr-panel" aria-label="고른 훈련 설명">
            {panelOpen ? detailFor(selected, "tr-detail-title", () => setPanelOpen(false)) : (
              <div className="tr-panel-closed"><p>훈련을 누르면 여기에 설명</p><button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => setPanelOpen(true)}>{selected.my?.title ?? selected.workout.name} 다시 보기</button></div>
            )}
          </aside>
        </div>
      </section>

      <section className="tr-also" aria-label="훈련 날 같이 챙길 것">
        <span className="tr-also-k">{member ? "첫 달리기" : previewRunner.plan.todaySession.name} 날 같이 챙겨요</span>
        <A className="tr-also-it" href="#gym" onClick={(event) => { event.preventDefault(); setHash("gym"); window.scrollTo({ top: 0 }); }}><b>헬스</b>{member ? "하체 기본 · 달리기 없는 날" : "옆 엉덩이 30분 · 롱런 뒤 가볍게"}</A>
        <A className="tr-also-it" href="#diet" onClick={(event) => { event.preventDefault(); setHash("diet"); window.scrollTo({ top: 0 }); }}><b>식단</b>{member ? "달리기 1시간 전 가볍게" : "롱런 뒤 30분 안 간식"}</A>
      </section>

      <dialog id="tr-sheet" className="tr-sheet" aria-labelledby="tr-sheet-title" onClose={() => setSheetKey(null)} onClick={(event) => { if (event.target === event.currentTarget) closeSheet(); }}>
        {sheetShown && (
          <>
            <div className="tr-sheet-grip" aria-hidden="true" />
            {detailFor(sheetShown, "tr-sheet-title", closeSheet)}
          </>
        )}
      </dialog>
    </>
  );
}
