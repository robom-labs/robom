"use client";
// 맞춤 플랜 만들기: 왼쪽 고르기(폼) · 오른쪽 미리 보기. 값이 바뀔 때마다 브라우저에서 플랜을 다시 짠다(data/plan-maker).
// 저장하기 = 이 기기에 저장(lib/plan-engine 같은 값) → 내 플랜 판. 이 기기에 플랜이 있으면 "지금 플랜과 바꾸기" 창을 먼저 띄워요.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) "사전 체험" 칩 · 흐린 예상 기록이 없다.
import { useId, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconCalendar, IconCheck, IconInfo } from "@/components/icons";
import { Button, Card, Chip, LockedValue, Modal, PageHeader, toast } from "@/components/ui";
import { saveDevicePlan } from "@/components/plan-day/save-plan";
import { useStoredPlan } from "@/components/plan-day/stores";
import { usePreviewToday } from "@/lib/use-preview-clock";
import type { GoalKind } from "@/lib/plan-engine/goals";
import type { PlanInput } from "@/lib/plan-engine/make";
import {
  DAY_SETS, GOALS, DISTS, DIST_KM, GOAL_RANGE, LEVEL_BASIS_10K, MAKER_LEVELS, PHASE_NAME, WEEK_RANGE,
  MAX_DAYS, MIN_DAYS, addDays, formatPace, formatTime, goalTitles, makePlan, parseTime, shortDate, type Dist, type GoalKey, type MadePlan, type MakerInput,
} from "@/data/plan-maker";
import { LOCKS_ON } from "@/lib/unlock";
import { SUNDAY_FIRST, calendarWeekNumber, dayTone, daysUntil, formatDay, mondayToSunday, sundayToMonday, weekSunday } from "@/lib/dates";

export type RacePick = { id: string; name: string; date: string; place: string };

type Form = {
  dist: Dist;
  /** 가입 목표(1~3개). 기록이 있으면 목표 기록 칸, 대회가 있으면 대회 날짜에 맞추기가 처음 값. */
  goals: GoalKey[];
  goal: string;
  mode: "race" | "period";
  raceDate: string;
  weeks: number;
  /** 달리는 요일(저장 번호 0 = 월, 가입 질문 Q3), 2~6개. 화면에는 일요일부터 그린다. */
  weekdays: number[];
  level: 0 | 1 | 2 | 3;
  recent: string;
};

/** 처음 값: 10K 완주 · 10주 · 월 · 수 · 금 · 초급(예시 러너 값이 아닌 빈 시작). */
const DEFAULT: Form = { dist: "10K", goals: ["finish"], goal: "49:59", mode: "period", raceDate: "", weeks: 10, weekdays: [...DAY_SETS[3]], level: 1, recent: "" };
const DEFAULT_GOAL: Record<Dist, string> = { "5K": "24:59", "10K": "49:59", 하프: "1:55:00", 풀: "3:59:59" };
const PERIODS = [8, 10, 12, 16, 20];

const noop = () => () => {};
const useSearch = () => useSyncExternalStore(noop, () => window.location.search, () => "");

const GOAL_KEYS = GOALS.map((item) => item.key) as readonly GoalKey[];
function parseDays(text: string | null) {
  if (!text) return null;
  const list = [...new Set(text.split(",").map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b);
  if (list.length === 1 && text.length === 1 && DAY_SETS[list[0]]) return [...DAY_SETS[list[0]]];
  return list.length >= MIN_DAYS && list.length <= MAX_DAYS ? list : null;
}

/** 갤러리 · 플랜 시작하기에서 넘어온 값(?dist=10K&goal=49:59&mode=period&weeks=10&days=1,3,5,6&level=2&goals=record,race). */
function fromQuery(search: string): Form {
  const start: Form = { ...DEFAULT };
  if (!search) return start;
  const q = new URLSearchParams(search);
  const dist = (DISTS as readonly string[]).includes(q.get("dist") ?? "") ? (q.get("dist") as Dist) : DEFAULT.dist;
  const goal = q.get("goal");
  const weekdays = parseDays(q.get("days"));
  const asked = (q.get("goals") ?? "").split(",").filter((key): key is GoalKey => GOAL_KEYS.includes(key as GoalKey)).slice(0, 3);
  const base = asked.length ? asked : DEFAULT.goals;
  const goals = goal === "none" ? base.filter((key) => key !== "record") : base.includes("record") || !goal ? base : [...base.slice(0, 2), "record" as const];
  const level = Number(q.get("level"));
  const weeks = Number(q.get("weeks"));
  const date = q.get("date");
  return {
    ...start,
    dist,
    goals: goals.length ? goals : ["finish"],
    goal: goal && goal !== "none" && parseTime(goal) ? goal : dist === DEFAULT.dist ? DEFAULT.goal : DEFAULT_GOAL[dist],
    mode: q.get("mode") === "period" ? "period" : date ? "race" : dist === DEFAULT.dist ? DEFAULT.mode : "period",
    raceDate: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : DEFAULT.raceDate,
    weeks: weeks >= 2 && weeks <= 24 ? weeks : WEEK_RANGE[dist].from + 2,
    weekdays: weekdays ?? start.weekdays,
    level: ([0, 1, 2, 3] as const).find((value) => value === level) ?? DEFAULT.level,
    recent: q.has("level") && level !== 2 ? "" : DEFAULT.recent,
  };
}

/** 고른 값 → 기기 플랜 엔진 입력. 목표: 기록이 있으면 기록, 대회만이면 완주, 건강 · 체중은 꾸준히 · 체중. */
function engineInput(form: Form, goalSeconds: number | null, recentSeconds: number | null, today: string): PlanInput {
  const goal: GoalKind = form.goals.includes("record") && goalSeconds ? "record" : form.goals.includes("diet") ? "weight" : form.goals.includes("health") ? "steady" : "finish";
  return {
    km: DIST_KM[form.dist], goal, goalSec: goal === "record" ? goalSeconds : null, level: form.level,
    recent: recentSeconds ? { km: 10, sec: recentSeconds } : null,
    mode: form.mode, raceDate: form.mode === "race" ? form.raceDate || null : null, weeks: form.weeks, weekdays: [...form.weekdays], today,
  };
}

export function PlanMaker({ races, onSaved }: { races: Record<Dist, RacePick[]>; onSaved: () => void }) {
  // 미리 보기 화면이라 미리 보기 시계를 쓴다: 정적 HTML은 이야기 날(12/6)로 늘 같게, 브라우저에서 진짜 오늘로.
  // 플랜은 오늘 시작하고 1주차는 오늘 ~ 토요일(달력 주 일 ~ 토, §51 7-1).
  // (자료 기준일·빌드 날을 따르면 자료가 갱신될 때마다 미리 보기가 흔들린다.)
  const today = usePreviewToday();
  const search = useSearch();
  const initial = useMemo(() => fromQuery(search), [search]);
  const current = useStoredPlan();
  const [edited, setEdited] = useState<Form | null>(null);
  const form = edited ?? initial;
  const set = (patch: Partial<Form>) => setEdited({ ...form, ...patch });
  const [saving, setSaving] = useState(false);
  const ids = { goal: useId(), recent: useId(), date: useId() };

  const record = form.goals.includes("record");
  const goalSeconds = record ? parseTime(form.goal) : null;
  const recentSeconds = form.recent.trim() ? parseTime(form.recent) : null;
  const recentBad = !!form.recent.trim() && (!recentSeconds || recentSeconds < 25 * 60 || recentSeconds > 120 * 60);
  const goalBad = record && !goalSeconds;
  const input: MakerInput = { dist: form.dist, goal: goalSeconds, mode: form.mode, raceDate: form.raceDate || null, weeks: form.weeks, weekdays: form.weekdays, goals: form.goals, level: form.level, recent10k: recentBad ? null : recentSeconds, today };
  // 짜는 데 1ms도 안 걸려서 값이 바뀔 때마다 그냥 다시 짠다.
  const result = goalBad ? { ok: false as const, error: "목표 기록 예: 1:55:00" } : makePlan(input);
  const save = () => {
    if (!result.ok) return;
    const saved = saveDevicePlan(engineInput(form, goalSeconds, recentBad ? null : recentSeconds, today));
    if (!saved.ok) { toast(saved.error); return; }
    toast(`이 기기에 저장: ${saved.name}`);
    onSaved();
  };
  const toggleGoal = (key: GoalKey) => {
    const on = form.goals.includes(key);
    if (on && form.goals.length === 1) return;
    const goals = on ? form.goals.filter((item) => item !== key) : [...form.goals, key];
    set({ goals, ...(key === "race" ? { mode: on ? "period" : "race" } : {}) });
  };
  const toggleDay = (day: number) => {
    const on = form.weekdays.includes(day);
    set({ weekdays: on ? form.weekdays.filter((item) => item !== day) : [...form.weekdays, day].sort((a, b) => a - b) });
  };
  // 롱런: 토, 없으면 일, 없으면 그 주 마지막 날(엔진과 같은 규칙, 칸 번호 일 = 0).
  const cells = form.weekdays.map(mondayToSunday).sort((a, b) => a - b);
  const longCell = cells.includes(6) ? 6 : cells.includes(0) ? 0 : cells[cells.length - 1];

  const range = GOAL_RANGE[form.dist];
  const step = (sign: 1 | -1) => {
    const now = goalSeconds ?? parseTime(DEFAULT_GOAL[form.dist])!;
    set({ goal: formatTime(Math.min(range.max, Math.max(range.min, now + sign * range.step))) });
  };
  const basis = recentBad || !recentSeconds ? LEVEL_BASIS_10K[form.level] : recentSeconds;
  const start = today;
  // 다가오는 대회 3개(고른 날의 대회가 있으면 그 대회를 꼭 넣는다). 대회까지 달력 주로 최소 주 이상.
  const reachable = races[form.dist].filter((race) => race.date > start && calendarWeekNumber(start, race.date) >= WEEK_RANGE[form.dist].min);
  const chosen = reachable.find((race) => race.date === form.raceDate);
  const picks = (chosen ? [chosen, ...reachable.filter((race) => race !== chosen).slice(0, 2)] : reachable.slice(0, 3)).sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "플랜", href: "/plan/" }, { label: "맞춤 플랜 만들기" }]}
        title="맞춤 플랜 만들기"
      />
      <div className="pn-layout">
        <Card as="section" className="pn-form" aria-labelledby="pn-form-title">
          <h2 className="sr-only" id="pn-form-title">고르기</h2>

          <Field label="만드는 방법">
            <div className="pn-modes">
              <Opt on={form.mode === "race"} onClick={() => set({ mode: "race", raceDate: form.raceDate || picks[0]?.date || "" })}><b>대회 날짜에 맞추기</b><small>대회에서 거꾸로 · 줄이기 2주</small>{LOCKS_ON && <Chip tone="coral">사전 체험</Chip>}</Opt>
              <Opt on={form.mode === "period"} onClick={() => set({ mode: "period" })}><b>기간으로 만들기</b><small>8 · 10 · 12 · 16주</small></Opt>
            </div>
          </Field>

          <Field label="거리">
            <div className="pn-dists">
              {DISTS.map((dist) => <button key={dist} type="button" className="pn-dist" data-g={dist} aria-pressed={form.dist === dist} onClick={() => set({ dist, goal: form.dist === dist ? form.goal : DEFAULT_GOAL[dist], weeks: Math.max(form.weeks, WEEK_RANGE[dist].min) })}>{dist}</button>)}
            </div>
          </Field>

          <Field label="목표" sub={`${form.goals.length}/3 · 가입 답`}>
            <div className="pn-chips">
              {GOALS.map((item) => {
                const on = form.goals.includes(item.key);
                return <button key={item.key} type="button" className="ui-chip" aria-pressed={on} disabled={(!on && form.goals.length >= 3) || (on && form.goals.length === 1)} onClick={() => toggleGoal(item.key)}>{item.title}</button>;
              })}
            </div>
          </Field>

          {record && (
            <Field label="목표 기록" htmlFor={ids.goal} sub={goalSeconds ? `1km ${formatPace(goalSeconds / DIST_KM[form.dist])}` : undefined}>
              <div className="pn-goal">
                <button type="button" className="pn-step" aria-label="목표 기록 당기기" onClick={() => step(-1)}>−</button>
                <input id={ids.goal} className="ui-input pn-goal-input num" inputMode="numeric" autoComplete="off" value={form.goal} aria-invalid={goalBad} aria-describedby={`${ids.goal}-now`} onChange={(event) => set({ goal: event.target.value })} />
                <button type="button" className="pn-step" aria-label="목표 기록 늦추기" onClick={() => step(1)}>+</button>
                <span className="pn-now" id={`${ids.goal}-now`}>지금 예상 {form.dist === "10K" || !LOCKS_ON ? <b className="num">{formatTime(basis)}</b> : <LockedValue>{formatTime(basis)}</LockedValue>}</span>
              </div>
              {goalBad && <p className="pn-err" role="alert">예: 1:55:00 · 49:59</p>}
            </Field>
          )}

          {form.mode === "race" ? (
            <Field label="대회 날" htmlFor={ids.date}>
              <input id={ids.date} type="date" className="ui-input pn-date" min={start} value={form.raceDate} onChange={(event) => set({ raceDate: event.target.value })} />
              {picks.length > 0 && (
                <ul className="pn-races" aria-label={`다가오는 ${form.dist} 대회`}>
                  {picks.map((race) => (
                    <li key={race.id}>
                      <button type="button" aria-pressed={form.raceDate === race.date} onClick={() => set({ raceDate: race.date })}>
                        <span className="pn-race-d"><small>{Number(race.date.slice(5, 7))}월</small><b className="num">{Number(race.date.slice(8, 10))}</b></span>
                        <span className="pn-race-n"><b>{race.name}</b><small>{race.place} · {formatDay(race.date)}</small></span>
                        <span className="pn-race-dd num">D-{daysUntil(race.date, today)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Field>
          ) : (
            <Field label="기간" sub={`${formatDay(start)} → ${formatDay(addDays(weekSunday(start), Math.max(form.weeks, WEEK_RANGE[form.dist].min) * 7 - 1))}`}>
              <div className="pn-chips">
                {[...new Set([...PERIODS, form.weeks])].filter((weeks) => weeks >= WEEK_RANGE[form.dist].min && weeks <= 24).sort((x, y) => x - y).map((weeks) => <Opt chip key={weeks} on={form.weeks === weeks} onClick={() => set({ weeks })}>{weeks}주</Opt>)}
              </div>
            </Field>
          )}

          <Field label="요일" sub={`주 ${form.weekdays.length}번 · 롱런 ${SUNDAY_FIRST[longCell]}`}>
            <div className="pn-days">
              {SUNDAY_FIRST.map((name, cell) => {
                const day = sundayToMonday(cell);
                const on = form.weekdays.includes(day);
                return <button key={name} type="button" className="pn-day" data-tone={dayTone(cell) || undefined} aria-pressed={on} aria-label={`${name}요일`} disabled={(on && form.weekdays.length <= MIN_DAYS) || (!on && form.weekdays.length >= MAX_DAYS)} onClick={() => toggleDay(day)}>{name}</button>;
              })}
            </div>
          </Field>

          <Field label="지금 실력" htmlFor={ids.recent}>
            <div className="pn-chips">{MAKER_LEVELS.map((name, level) => <Opt chip key={name} on={form.level === level} onClick={() => set({ level: level as Form["level"] })}>{name}</Opt>)}</div>
            <div className="pn-recent">
              <label htmlFor={ids.recent}>최근 10K 기록</label>
              <input id={ids.recent} className="ui-input num" inputMode="numeric" autoComplete="off" placeholder={formatTime(LEVEL_BASIS_10K[form.level])} value={form.recent} aria-invalid={recentBad} onChange={(event) => set({ recent: event.target.value })} />
              <span className="ui-meta">{form.recent.trim() && !recentBad ? "이 기록으로 계산" : `비우면 ${MAKER_LEVELS[form.level]} 기준 ${formatTime(LEVEL_BASIS_10K[form.level])}`}</span>
            </div>
            {recentBad && <p className="pn-err" role="alert">25:00~2:00:00 사이</p>}
            {result.ok && <p className="pn-paces"><span data-t="easy">편하게 <b className="num">{result.paces.easy}</b></span><span data-t="tempo">템포 <b className="num">{result.paces.tempo}</b></span><span data-t="int">인터벌 <b className="num">{result.paces.interval}</b></span></p>}
          </Field>
        </Card>

        <div className="pn-side">
          {result.ok ? <Preview plan={result} form={form} current={current?.plan.name ?? null} onSave={() => (current ? setSaving(true) : save())} /> : (
            <Card tone="dark" as="section" className="pn-preview" aria-labelledby="pn-prev-title">
              <p className="pn-kicker">미리 보기</p>
              <h2 id="pn-prev-title" className="pn-prev-name">플랜 짜기 전</h2>
              <p className="pn-error" role="status"><IconInfo size={18} />{result.error}</p>
            </Card>
          )}
        </div>
      </div>

      <Modal open={saving} onClose={() => setSaving(false)} title="지금 플랜과 바꾸기">
        {result.ok && (
          <div className="pn-swap">
            <ul>
              <li><small>지금</small><b>{current?.plan.name}</b><span className="ui-meta">{current?.plan.weeks.length}주</span></li>
              <li><small>새 플랜</small><b>{result.name}</b><span className="ui-meta">{result.weeks.length}주 · {shortDate(result.start)} 시작</span></li>
            </ul>
            <div className="pn-swap-acts">
              <Button onClick={() => setSaving(false)}>그대로 두기</Button>
              <Button variant="primary" onClick={() => { setSaving(false); save(); }}>지금 플랜과 바꾸기</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function Field({ label, sub, htmlFor, children }: { label: string; sub?: string; htmlFor?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="pn-field" role="group" aria-labelledby={id}>
      <div className="pn-label">{htmlFor ? <label id={id} htmlFor={htmlFor}>{label}</label> : <span id={id}>{label}</span>}{sub && <small>{sub}</small>}</div>
      <div className="pn-ctl">{children}</div>
    </div>
  );
}

function Opt({ on, onClick, chip, children }: { on: boolean; onClick: () => void; chip?: boolean; children: ReactNode }) {
  return <button type="button" className={chip ? "ui-chip" : "pn-opt"} aria-pressed={on} onClick={onClick}>{children}</button>;
}

function Preview({ plan, form, current, onSave }: { plan: MadePlan; form: Form; current: string | null; onSave: () => void }) {
  const [all, setAll] = useState(false);
  const max = Math.max(...plan.weeks.map((week) => week.km));
  const first = plan.weeks[0];
  const days = form.weekdays.map(mondayToSunday).sort((a, b) => a - b).map((cell) => SUNDAY_FIRST[cell]).join("·");
  return (
    <Card tone="dark" as="section" className="pn-preview" aria-labelledby="pn-prev-title">
      <p className="pn-kicker">미리 보기</p>
      <h2 id="pn-prev-title" className="pn-prev-name">{plan.name}</h2>
      <ul className="pn-tags">
        <li>목표 {goalTitles(form.goals)}</li><li>주 {plan.perWeek}회 · {days}</li><li>{MAKER_LEVELS[form.level]} · 10K {formatTime(plan.paces.basis)}</li><li>로봄 기본</li>
      </ul>
      <dl className="pn-stats">
        <div><dt>기간</dt><dd><b className="num">{plan.weeks.length}</b>주</dd></div>
        <div><dt>가장 많은 주</dt><dd><b className="num">{plan.peakKm}</b>km</dd></div>
        <div><dt>{plan.paces.race ? "목표 페이스" : "편한 페이스"}</dt><dd><b className="num">{plan.paces.race ?? plan.paces.easy.split("~")[0]}</b>/km</dd></div>
      </dl>
      {plan.notes.map((note) => <p key={note} className="pn-note"><IconInfo size={16} />{note}</p>)}

      <div className="pn-wk-head"><h3>주간 거리</h3><span>{shortDate(plan.start)} → {shortDate(plan.end)}</span></div>
      <div className="pn-bars" aria-hidden="true">
        {plan.weeks.map((week) => <span key={week.n} data-pl-phase={week.phase} className={week.n === plan.weeks.length ? "is-final" : ""}><i style={{ height: `${Math.max(8, Math.round((week.km / max) * 100))}%` }} /><small>{week.n}</small></span>)}
      </div>
      <ul className="pn-phases">{plan.phases.map((phase) => <li key={phase.key} data-pl-phase={phase.key}>{PHASE_NAME[phase.key]} {phase.from === phase.to ? `${phase.from}주` : `${phase.from}–${phase.to}주`}</li>)}</ul>

      <div className="pn-wk-head"><h3>{weekName(first)}</h3><span>{shortDate(first.start)} – {shortDate(first.end)}</span></div>
      {first.sessions.length
        ? <ul className="pn-sessions">{first.sessions.map((item) => <SessionRow key={item.date} item={item} />)}</ul>
        : <p className="pn-note"><IconInfo size={16} />이번 주는 쉬고 {shortDate(addDays(first.sunday, 7))}(일)부터 달려요</p>}

      <div className="pn-all">
        <button type="button" className="pn-all-btn" aria-expanded={all} aria-controls="pn-all-list" onClick={() => setAll(!all)}><IconCalendar size={16} />{all ? "접기" : `${plan.weeks.length}주 모두 보기`}</button>
        {all && <ol id="pn-all-list" tabIndex={0} aria-label={`${plan.weeks.length}주 모두`}>
          {plan.weeks.map((week) => (
            <li key={week.n}>
              <p className="pn-all-head"><b>{weekName(week)}</b><span>{shortDate(week.start)}–{shortDate(week.end)} · {PHASE_NAME[week.phase]}{week.light ? " · 회복 주" : ""}{week.race ? " · 대회 주" : ""}</span><b className="num">{week.km}km</b></p>
              <ul className="pn-sessions pn-sessions--sm">{week.sessions.map((item) => <SessionRow key={item.date} item={item} />)}</ul>
            </li>
          ))}
        </ol>}
      </div>

      {current ? <p className="pn-quota"><span>지금 플랜</span><span>{current}</span></p> : null}
      <div className="pn-acts" data-one>
        <Button variant="primary" onClick={onSave}><IconCheck size={18} />저장하기</Button>
      </div>
    </Card>
  );
}

/** "3주차", 짧은 주는 "1주차(4일)". */
const weekName = (week: MadePlan["weeks"][number]) => (week.days < 7 ? `${week.n}주차(${week.days}일)` : `${week.n}주차`);

function SessionRow({ item }: { item: MadePlan["weeks"][number]["sessions"][number] }) {
  return (
    <li data-k={item.kind}>
      <span className="pn-s-day" data-tone={dayTone(item.day) || undefined}>{SUNDAY_FIRST[item.day]}<small>{shortDate(item.date)}</small></span>
      <span className="pn-s-main"><b>{item.title}</b><small>{item.detail} · {item.pace}/km</small></span>
      <span className="pn-s-amt num">{item.kind === "race" ? `${item.km}km` : `${item.min}분`}</span>
    </li>
  );
}
