"use client";
// 플랜 화면(미리 보기): 위 띠(머리줄·진행 중 플랜 카드) → 왼쪽 10주 달력·주간 거리 / 오른쪽 고른 날·매주 자동 조정·내 페이스 → 아래 플랜 고르기.
// 예시 러너 피리의 "10K 50분 깨기" 4주차. 날 바꾸기·건너뛰기는 이 화면 안에서만 바뀐다(새로고침하면 처음으로).
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { IconCalendar, IconCheck, IconChevronRight, IconPhone, IconPlan } from "@/components/icons";
import { AppLink, NoticeButton, OverlayButton } from "@/components/shell";
import { A, Button, Card, Chip, DistanceChip, LockedValue, PageHeader, PremiumChip, buttonClass, toast } from "@/components/ui";
import {
  ACTIVE_PLANS, COACH, PREVIEW_ANSWERS, recommendFor, GYM_MOVES, KIND_FEEL, KIND_NAME, KIND_HR, KIND_TONE, MY_PACES, PAST_MOVES, PAST_SKIPS, PHASES, PLAN_NOW_WEEK, PLAN_START, PLAN_TODAY, PLAN_TODAY_DAY, PLAN_WEEKS, SESSIONS, WEEK_KEY,
  amountOf, gymAt, gymStage, mmss, phaseOf, planDate, planDayNames, planRunMeta, previewAnswers, racePlanFor, segmentsOf, sessionKey, titleOf, type ActiveKey, type PlanSession,
} from "@/data/plan";
import { goalTitles, shortDate } from "@/data/plan-maker";
import { previewRunner } from "@/data/preview-runner";
import { daysUntil, formatDay } from "@/lib/dates";
import type { PreviewClock } from "@/lib/preview-clock";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { TASTE_LIMIT, tasteTryLabel } from "@/lib/site";
import { PlanGallery, makerHref } from "./PlanGallery";

const TASTE_MESSAGE = "사전 체험은 새 로봄 앱에서";
const PREVIEW_MOVE = "미리 보기 · 이 화면에서만 바뀜";
// 주·칸 번호는 이야기(12/6) 기준으로 늘 같고, 날짜·요일 글자만 미리 보기 시계(lib/preview-clock)로 민다.
const TODAY_INDEX = daysUntil(PLAN_TODAY, PLAN_START);
const idx = (week: number, day: number) => (week - 1) * 7 + day;
const fix = (value: number) => (Math.round(value * 10) / 10).toFixed(1);
/** "11/9–15", "11/30–12/6" (민 날짜) */
function WEEK_RANGE(clock: PreviewClock, week: number) {
  const from = planDate(clock, week, 0);
  const to = planDate(clock, week, 6);
  return `${shortDate(from)}–${from.slice(5, 7) === to.slice(5, 7) ? Number(to.slice(8, 10)) : shortDate(to)}`;
}

type Placed = PlanSession & { key: string; at: number; moved: boolean; skip: boolean; done: boolean; today: boolean };
type Sel = { week: number; day: number };

// ?view=empty 이면 "플랜이 없을 때" 화면을 보여 준다.
const subscribeUrl = (onChange: () => void) => { window.addEventListener("popstate", onChange); return () => window.removeEventListener("popstate", onChange); };
const useEmptyView = () => useSyncExternalStore(subscribeUrl, () => new URLSearchParams(window.location.search).get("view") === "empty", () => false);

function place(moves: Record<string, number>, skips: ReadonlySet<string>): Placed[] {
  return SESSIONS.map((session) => {
    const key = sessionKey(session);
    const at = PAST_MOVES[key] ?? moves[key] ?? session.day;
    const skip = skips.has(key);
    const i = idx(session.week, at);
    return { ...session, key, at, moved: at !== session.day, skip, done: i < TODAY_INDEX && !skip, today: i === TODAY_INDEX };
  });
}

export function PlanScreen() {
  const empty = useEmptyView();
  return empty ? <EmptyPlan /> : <ActivePlan />;
}

function ActivePlan() {
  const clock = usePreviewClock();
  const names = planDayNames(clock);
  const dateOf = (week: number, day: number) => planDate(clock, week, day);
  const [active, setActive] = useState<ActiveKey>("run");
  const [sel, setSel] = useState<Sel>({ week: PLAN_NOW_WEEK, day: PLAN_TODAY_DAY });
  const [chartWeek, setChartWeek] = useState<number>(PLAN_NOW_WEEK);
  const [moves, setMoves] = useState<Record<string, number>>({});
  const [skips, setSkips] = useState<ReadonlySet<string>>(() => new Set(PAST_SKIPS));
  const [allWeeks, setAllWeeks] = useState(false);

  const placed = useMemo(() => place(moves, skips), [moves, skips]);
  const at = (week: number, day: number) => placed.find((item) => item.week === week && item.at === day);
  const todaySession = at(PLAN_NOW_WEEK, PLAN_TODAY_DAY);
  const doneList = placed.filter((item) => item.done);
  const weekSum = (week: number, keep: (item: Placed) => boolean) => placed.filter((item) => item.week === week && keep(item)).reduce((sum, item) => sum + item.km, 0);

  const select = (week: number, day: number) => { setSel({ week, day }); setChartWeek(week); };
  const pickPlan = (key: ActiveKey) => {
    setActive(key);
    if (key === "gym") select(PLAN_NOW_WEEK + 1, 0);
    if (key === "run") select(PLAN_NOW_WEEK, PLAN_TODAY_DAY);
  };
  const move = (session: Placed, day: number) => {
    const other = at(session.week, day);
    const next = { ...moves };
    const put = (item: Placed, to: number) => { if (to === item.day) delete next[item.key]; else next[item.key] = to; };
    put(session, day);
    if (other && other !== session) put(other, session.at);
    setMoves(next);
    setSel({ week: session.week, day });
    toast(`${titleOf(session)} · ${names[day]}요일${other && other !== session ? ` · ${titleOf(other)}과 바꿈` : "로 옮김"}`);
  };
  const toggleSkip = (session: Placed) => {
    const next = new Set(skips);
    if (next.has(session.key)) next.delete(session.key); else next.add(session.key);
    setSkips(next);
    toast(`${titleOf(session)} · ${session.skip ? "다시 넣음" : "건너뜀"}`);
  };

  const weekLine = `${PLAN_NOW_WEEK}주차 · ${phaseOf(PLAN_NOW_WEEK).name} · ${placed.filter((item) => item.week === PLAN_NOW_WEEK && item.done).length}/${placed.filter((item) => item.week === PLAN_NOW_WEEK && !item.skip).length} 달림`;
  const headMeta = `${previewRunner.plan.name} · ${PLAN_WEEKS}주 중 ${PLAN_NOW_WEEK}주차 · 오늘은 ${todaySession && !todaySession.skip ? titleOf(todaySession) : "쉬는 날"}`;

  return (
    <>
      <PageHeader
        title="플랜"
        meta={headMeta}
        action={<><span className="plan-quota">무료 맞춤 플랜 <b className="num">1/1</b></span><Button href="/plan/new/">맞춤 플랜 만들기</Button></>}
      />

      <div className="plan-cards" role="group" aria-label="진행 중 플랜">
        <ActiveCard clock={clock} planKey="run" active={active} onPick={pickPlan} />
        <ActiveCard clock={clock} planKey="race" active={active} onPick={pickPlan} />
        <ActiveCard clock={clock} planKey="gym" active={active} onPick={pickPlan} />
      </div>

      <div className="plan-main">
        <div className="plan-left">
          <p className="plan-weekline"><b>{weekLine}</b><span className="num">{fix(weekSum(PLAN_NOW_WEEK, (item) => item.done))}</span>/{Math.round(weekSum(PLAN_NOW_WEEK, (item) => !item.skip))}km</p>
          {active === "race" ? <RacePlanCard clock={clock} /> : (
            <Card as="section" className="plan-cal-card" id="plan-cal" aria-labelledby="plan-cal-title">
              <div className="plan-card-head">
                <h2 className="ui-card-title" id="plan-cal-title">{PLAN_WEEKS}주 달력 <small>{shortDate(dateOf(1, 0))}–{shortDate(dateOf(PLAN_WEEKS, 6))} · 주 {previewRunner.plan.perWeek}회{active === "gym" ? " · 헬스 보기" : ""}</small></h2>
                <ul className="plan-legend" aria-label="표시">
                  <li><span className="plan-lg plan-lg--done" aria-hidden="true"><IconCheck size={10} strokeWidth={3} /></span>완료</li>
                  <li><span className="plan-lg plan-lg--today" aria-hidden="true" />오늘</li>
                  <li><span className="plan-lg" aria-hidden="true" />예정</li>
                  <li><span className="plan-lg plan-lg--gym" aria-hidden="true">A</span>헬스</li>
                </ul>
              </div>
              <ol className="plan-phases" aria-label="단계">
                {PHASES.map((phase) => <li key={phase.key} data-pl-phase={phase.key} style={{ flexGrow: phase.to - phase.from + 1 }}><b>{phase.name}</b><span className="plan-ph-r"> {phase.from}–{phase.to}주</span></li>)}
              </ol>
              <div className={`plan-cal${allWeeks ? " is-open" : ""}${active === "gym" ? " is-gym" : ""}`}>
                <table>
                  <caption className="sr-only">{previewRunner.plan.name} {PLAN_WEEKS}주 달력</caption>
                  <thead>
                    <tr><th scope="col" className="plan-wcol"><span className="sr-only">주</span></th>{names.map((name) => <th key={name} scope="col">{name}</th>)}<th scope="col" className="plan-kcol">km</th></tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: PLAN_WEEKS }, (_, index) => index + 1).map((week) => {
                      const now = week === PLAN_NOW_WEEK;
                      const past = week < PLAN_NOW_WEEK;
                      const target = weekSum(week, (item) => !item.skip);
                      const ran = weekSum(week, (item) => item.done);
                      const phase = phaseOf(week);
                      return (
                        <tr key={week} data-pl-phase={phase.key} className={[now && "is-now", sel.week === week && "is-sel", week !== sel.week && week !== PLAN_NOW_WEEK && "is-fold"].filter(Boolean).join(" ")}>
                          <th scope="row" className="plan-wcol">
                            <b>{week}주</b><small>{WEEK_RANGE(clock, week)}</small>{now && <em>지금</em>}
                            <span className="plan-wkm-phone num">{now || past ? fix(ran) : Math.round(target)}km</span>
                          </th>
                          {names.map((name, day) => <DayCell key={name} clock={clock} week={week} day={day} session={at(week, day)} from={placed.find((item) => item.week === week && item.day === day && item.moved)} selected={sel.week === week && sel.day === day} onPick={() => select(week, day)} />)}
                          <td className="plan-kcol">
                            <span className="num">{now || past ? fix(ran) : Math.round(target)}</span>
                            <small className={past ? "is-ok" : ""}>{now ? `/ ${Math.round(target)}` : past ? "달림" : "목표"}</small>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button type="button" className={`plan-fold ${buttonClass({ variant: "secondary", size: "sm", block: true })}`} aria-expanded={allWeeks} onClick={() => setAllWeeks(!allWeeks)}>{allWeeks ? "이번 주만 보기" : `${PLAN_WEEKS}주 모두 펼치기`}</button>
              <div className="plan-cal-foot">
                <ul className="row" aria-label="플랜 규칙">
                  {["하루 1개", `주 ${previewRunner.plan.perWeek}번`, "센 날 전날엔 하체 헬스 쉼"].map((rule) => <li key={rule}><Chip tone="green"><IconCheck size={13} strokeWidth={2.6} />{rule}</Chip></li>)}
                </ul>
                <span className="ui-meta">{doneList.length}번 달림 · {fix(doneList.reduce((sum, item) => sum + item.km, 0))}km</span>
              </div>
            </Card>
          )}

          <WeeklyChart clock={clock} placed={placed} week={chartWeek} onPick={(week) => setChartWeek(week)} />
        </div>

        <div className="plan-right">
          <DayCard key={`${sel.week}-${sel.day}`} clock={clock} sel={sel} session={at(sel.week, sel.day)} placed={placed} onMove={move} onSkip={toggleSkip} />
          <AutoAdjust clock={clock} />
          <MyPaces clock={clock} />
        </div>
      </div>

      <PlanGallery current={previewRunner.plan.name} />
      <p className="plan-statelink"><A href="/plan/?view=empty">플랜이 없을 때 화면 보기</A></p>
    </>
  );
}

function ActiveCard({ clock, planKey, active, onPick }: { clock: PreviewClock; planKey: ActiveKey; active: ActiveKey; onPick: (key: ActiveKey) => void }) {
  const on = active === planKey;
  const common = { type: "button" as const, className: `ui-card plan-pcard${on ? " is-on" : ""}`, "aria-pressed": on, onClick: () => onPick(planKey) };
  if (planKey === "run") {
    const plan = ACTIVE_PLANS.run;
    return (
      <button {...common}>
        <span className="plan-pc-top"><DistanceChip label={plan.tag} group={plan.tagGroup} /><span className="plan-pc-kind">{plan.kind}</span><Chip tone="green">진행 중</Chip></span>
        <span className="plan-pc-mid"><span><b className="plan-pc-name">{plan.name}</b><small>{planRunMeta(clock)}</small></span><Ring now={PLAN_NOW_WEEK} total={PLAN_WEEKS} tone="blue" /></span>
        <span className="plan-pc-bar" aria-hidden="true">{Array.from({ length: PLAN_WEEKS }, (_, i) => <i key={i} data-pl-phase={phaseOf(i + 1).key} className={i + 1 < PLAN_NOW_WEEK ? "is-done" : i + 1 === PLAN_NOW_WEEK ? "is-now" : ""} />)}</span>
        <span className="plan-pc-foot"><span>오늘 · <b>{planDayNames(clock)[PLAN_TODAY_DAY]} {previewRunner.plan.todaySession.name} {previewRunner.plan.todaySession.minutes}분</b></span><b>{plan.goal}</b></span>
      </button>
    );
  }
  if (planKey === "race") {
    const plan = ACTIVE_PLANS.race;
    const race = previewRunner.myRace;
    // 대회 날짜는 진짜 날짜: D-day 는 진짜로 줄고, 플랜 주도 함께 준다(racePlanFor — 10K 뒤 / 지금 바꾸면).
    const prep = racePlanFor(clock);
    return (
      <button {...common}>
        <span className="plan-pc-top"><DistanceChip label={plan.tag} group={plan.tagGroup} /><span className="plan-pc-kind">{plan.kind}</span><PremiumChip /><span className="plan-pc-when">{prep.ended ? "대회 끝남" : `${shortDate(prep.start)} 시작`}</span></span>
        <span className="plan-pc-mid"><span><b className="plan-pc-name">{plan.name}</b><small>{race.name} · {formatDay(race.date)}{prep.mode === "ended" ? "" : prep.mode === "now" ? ` · ${prep.label}` : ` · ${prep.weeks}주`}</small></span><span className="plan-pc-dday"><b className="num">{clock.dday(race.date)}</b><small>{prep.ended ? "지난 대회" : "대회까지"}</small></span></span>
        <span className="plan-pc-bar plan-pc-bar--line" aria-hidden="true" />
        <span className="plan-pc-foot"><span>목표 <b>{race.goal}</b> · 지금 예상 <LockedValue>{race.forecast}</LockedValue></span></span>
      </button>
    );
  }
  const plan = ACTIVE_PLANS.gym;
  return (
    <button {...common}>
      <span className="plan-pc-top"><Chip tone="green">{plan.tag}</Chip><span className="plan-pc-kind">{plan.kind}</span><Chip tone="green">진행 중</Chip></span>
      <span className="plan-pc-mid"><span><b className="plan-pc-name">{plan.name}</b><small>{plan.meta} · {plan.done}/{plan.total}번</small></span><Ring now={previewRunner.strengthProgram.week} total={previewRunner.strengthProgram.weeks} tone="green" /></span>
      <span className="plan-pc-bar plan-pc-bar--gym" aria-hidden="true">{Array.from({ length: previewRunner.strengthProgram.weeks }, (_, i) => <i key={i} className={i + 1 < previewRunner.strengthProgram.week ? "is-done" : i + 1 === previewRunner.strengthProgram.week ? "is-now" : ""} />)}</span>
      <span className="plan-pc-foot"><span>다음 · <b>{planDayNames(clock)[0]} {shortDate(planDate(clock, PLAN_NOW_WEEK + 1, 0))} A {gymStage(PLAN_NOW_WEEK + 1)}</b></span></span>
    </button>
  );
}

function Ring({ now, total, tone }: { now: number; total: number; tone: "blue" | "green" }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span className="plan-ring" data-tone={tone}>
      <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><circle cx="24" cy="24" r={r} className="plan-ring-bg" /><circle cx="24" cy="24" r={r} className="plan-ring-fg" strokeDasharray={`${(c * now) / total} ${c}`} transform="rotate(-90 24 24)" /></svg>
      <b className="num">{now}/{total}</b>
    </span>
  );
}

function DayCell({ clock, week, day, session, from, selected, onPick }: { clock: PreviewClock; week: number; day: number; session?: Placed; from?: Placed; selected: boolean; onPick: () => void }) {
  const gym = gymAt(week, day);
  const i = idx(week, day);
  const gymDone = !!gym && i < TODAY_INDEX;
  const names = planDayNames(clock);
  const date = shortDate(planDate(clock, week, day));
  let tone = "rest";
  let type = from ? `→ ${names[from.at]}` : "쉼";
  let amount = "";
  let mark: ReactNode = null;
  let state = "쉬는 날";
  if (session) {
    tone = KIND_TONE[session.kind];
    type = KIND_NAME[session.kind];
    amount = amountOf(session);
    if (session.skip) { amount = ""; mark = <em className="plan-skipped">건너뜀</em>; state = "건너뜀"; }
    else if (session.done) { mark = <em className="plan-mk plan-mk--ok"><IconCheck size={10} strokeWidth={3} /></em>; state = "완료"; }
    else if (session.today) { mark = <em className="plan-mk plan-mk--today">오늘</em>; state = "오늘"; }
    else { state = session.moved ? "예정, 옮김" : "예정"; if (session.moved) mark = <em className="plan-mk plan-mk--moved">옮김</em>; }
  } else if (gym) {
    tone = "gym";
    type = `헬스 ${gym}`;
    amount = "25분";
    state = gymDone ? "완료" : i === TODAY_INDEX ? "오늘" : "예정";
    if (gymDone) mark = <em className="plan-mk plan-mk--ok"><IconCheck size={10} strokeWidth={3} /></em>;
  }
  const cls = ["plan-day", `t-${tone}`, session?.done || gymDone ? "is-done" : "", session?.skip ? "is-skip" : "", session?.today ? "is-today" : "", gym ? "has-gym" : ""].filter(Boolean).join(" ");
  return (
    <td>
      <button type="button" className={cls} aria-pressed={selected} aria-label={`${date} ${names[day]}요일 ${type} ${amount}${session && gym ? ` · 헬스 ${gym}` : ""}, ${state}`} onClick={onPick}>
        <span className="plan-day-date"><span className="plan-dd-w" aria-hidden="true">{names[day]}</span><span className="plan-dd-l">{date}</span><span className="plan-dd-s" aria-hidden="true">{Number(date.split("/")[1])}</span></span>
        <span className="plan-day-type">{type}</span>
        {amount && <span className="plan-day-amt num">{amount}</span>}
        {session && gym && <span className="plan-day-gym" title={`헬스 ${gym} 25분`}>{gym}</span>}
        {mark}
      </button>
    </td>
  );
}

function WeeklyChart({ clock, placed, week, onPick }: { clock: PreviewClock; placed: Placed[]; week: number; onPick: (week: number) => void }) {
  const weeks = Array.from({ length: PLAN_WEEKS }, (_, index) => {
    const n = index + 1;
    const target = placed.filter((item) => item.week === n && !item.skip).reduce((sum, item) => sum + item.km, 0);
    const ran = placed.filter((item) => item.week === n && item.done).reduce((sum, item) => sum + item.km, 0);
    return { n, target, ran };
  });
  const max = 36;
  const picked = weeks[week - 1];
  const phase = phaseOf(week);
  return (
    <Card as="section" className="plan-chart" aria-labelledby="plan-chart-title">
      <div className="plan-card-head">
        <h2 className="ui-card-title" id="plan-chart-title">주간 거리 목표 <small>한 주 +10% 안</small></h2>
        <ul className="plan-legend" aria-label="표시"><li><span className="plan-lg plan-lg--ran" aria-hidden="true" />달린 거리</li><li><span className="plan-lg plan-lg--tgt" aria-hidden="true" />목표</li></ul>
      </div>
      <p className="plan-chart-pick" aria-live="polite">
        <b>{week}주차 · {phase.name}</b>
        <span>{WEEK_RANGE(clock, week)} · {WEEK_KEY[week]}</span>
        <span>목표 <b className="num">{fix(picked.target)}</b>km · 달림 <b className="num">{week > PLAN_NOW_WEEK ? "–" : fix(picked.ran)}</b>{week > PLAN_NOW_WEEK ? "" : "km"}</span>
      </p>
      <div className="plan-bars" role="group" aria-label="주 고르기">
        {weeks.map((item) => {
          const p = phaseOf(item.n).key;
          const label = item.n === PLAN_NOW_WEEK ? `${fix(item.ran)}/${Math.round(item.target)}` : item.n < PLAN_NOW_WEEK ? fix(item.ran) : String(Math.round(item.target));
          return (
            <button key={item.n} type="button" className={`plan-bar${item.n === PLAN_NOW_WEEK ? " is-now" : ""}`} data-pl-phase={p} aria-pressed={week === item.n} aria-label={`${item.n}주: 목표 ${Math.round(item.target)}km, 달린 거리 ${fix(item.ran)}km`} onClick={() => onPick(item.n)}>
              <span className="plan-bar-lab num">{label}</span>
              <span className="plan-bar-col" style={{ height: `${Math.round((item.target / max) * 100)}%` }}>
                <span className="plan-bar-ran" style={{ height: `${item.target ? Math.round((item.ran / item.target) * 100) : 0}%` }} />
              </span>
              <span className="plan-bar-x">{item.n}주</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function DayCard({ clock, sel, session, placed, onMove, onSkip }: { clock: PreviewClock; sel: Sel; session?: Placed; placed: Placed[]; onMove: (session: Placed, day: number) => void; onSkip: (session: Placed) => void }) {
  const [menu, setMenu] = useState(false);
  const names = planDayNames(clock);
  const dateOf = (week: number, day: number) => planDate(clock, week, day);
  const date = dateOf(sel.week, sel.day);
  const i = idx(sel.week, sel.day);
  const gym = gymAt(sel.week, sel.day);
  const head = `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 ${names[sel.day]} · ${sel.week}주차`;
  const send = (
    <>
      <OverlayButton overlay="phone" className={`plan-send-wide ${buttonClass({ variant: "primary", block: true })}`}><IconPhone size={18} />휴대폰으로 보내기</OverlayButton>
      <AppLink className={`plan-send-phone ${buttonClass({ variant: "primary", block: true })}`}><IconPhone size={18} />앱에서 시작하기</AppLink>
      <p className="plan-send-note">타이머·목소리 코치는 앱에서</p>
    </>
  );

  let status: [string, string] = ["예정", "plan"];
  let body: ReactNode;
  if (session) {
    status = session.skip ? ["건너뜀", "skip"] : session.done ? ["완료", "done"] : session.today ? ["오늘", "today"] : ["예정", "plan"];
    if (session.moved && !session.skip) status = [`${status[0]} · 옮김`, status[1]];
    const seg = segmentsOf(session);
    const total = seg.bar.reduce((sum, item) => sum + item.seconds, 0);
    const [feel, band] = KIND_FEEL[session.kind];
    const pace = session.kind === "int" && session.reps ? mmss(session.reps.p) : band;
    const coach = session.done ? (session.result ? "53:30 → 52:10 · 페이스 새로 맞춤" : session.key === "3-5" || session.key === "4-3" ? "힘듦 기록 · 다음 주는 조금 가볍게" : "계획대로 완료 · 이 흐름이면 50분") : COACH[session.kind];
    const canAct = !session.done && i >= TODAY_INDEX;
    body = (
      <>
        <h3 className="plan-day-title">{titleOf(session)}</h3>
        <p className="plan-day-sub">{feel} <b className="num">{pace}</b>/km · 약 <b className="num">{session.km.toFixed(1)}</b>km</p>
        <div className="plan-coach"><span className="plan-coach-ava" aria-hidden="true">봄</span><p><small>코치의 한마디 · 봄</small>{coach}</p></div>
        {session.done && session.record ? (
          <dl className="plan-rec">
            <div><dt>거리</dt><dd className="num">{session.km.toFixed(1)}</dd></div>
            <div><dt>시간</dt><dd className="num">{session.record.time}</dd></div>
            <div><dt>페이스</dt><dd className="num">{session.record.pace}</dd></div>
            <div><dt>심박</dt><dd className="num">{session.record.hr || "–"}</dd></div>
          </dl>
        ) : (
          <div className="plan-seg">
            <div className="plan-seg-head"><span>구성</span><span>{session.kind === "test" ? "준비·마무리 포함" : "모두"} <b className="num">{session.min}</b>분</span></div>
            <div className="plan-seg-bar" aria-hidden="true">{seg.bar.map((part, n) => <i key={n} data-pl-seg={part.tone} style={{ flexGrow: part.seconds / total }} />)}</div>
            <ul>
              {seg.rows.map((row) => <li key={row.name} data-pl-seg={row.tone}><span><b>{row.name}</b><small>{row.sub}</small></span><span className="num">{row.rep && <em>{row.rep}</em>}{Math.round(row.seconds / 60)}분</span></li>)}
            </ul>
            {session.adjust && !session.skip && <p className="plan-sug">조정 제안 · {session.min} → <LockedValue>{session.adjust}분</LockedValue></p>}
            {session.kind !== "int" && session.kind !== "test" && <p className="sr-only">예상 심박 {KIND_HR[session.kind]}</p>}
          </div>
        )}
        {gym && <p className="plan-also"><span className="plan-day-gym" aria-hidden="true">{gym}</span>달린 뒤 헬스 {gym} · 25분</p>}
        {session.done && <Button href="/log/" block>기록 보기</Button>}
        {canAct && (
          <>
            <div className="plan-acts">
              {!session.skip && <button type="button" className={buttonClass({ variant: "secondary" })} aria-expanded={menu} aria-controls="plan-move" onClick={() => setMenu(!menu)}>날 바꾸기</button>}
              <button type="button" className={buttonClass({ variant: "secondary" })} aria-pressed={session.skip} onClick={() => { setMenu(false); onSkip(session); }}>{session.skip ? "다시 넣기" : "건너뛰기"}</button>
            </div>
            {menu && !session.skip && (
              <div className="plan-move" id="plan-move">
                <p>옮길 날</p>
                <ul>
                  {names.map((name, day) => {
                    const busy = placed.find((item) => item.week === session.week && item.at === day);
                    const pastDay = idx(session.week, day) < TODAY_INDEX;
                    const here = day === session.at;
                    const swap = !!busy && busy !== session && !busy.skip;
                    return (
                      <li key={name}>
                        <button type="button" className={swap ? "is-swap" : ""} disabled={here || pastDay} onClick={() => { setMenu(false); onMove(session, day); }}>
                          <b>{name}</b><small>{here ? "지금 날" : pastDay ? "지난 날" : swap ? KIND_NAME[busy.kind] : shortDate(dateOf(session.week, day))}</small>
                          <span className="sr-only">{here ? "" : swap ? `요일 ${titleOf(busy)}과 서로 바꾸기` : "요일로 옮기기"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="ui-meta">파란 날 = 서로 바꾸기 · {PREVIEW_MOVE}</p>
              </div>
            )}
            {!session.skip && send}
          </>
        )}
      </>
    );
  } else if (gym) {
    const done = i < TODAY_INDEX;
    status = done ? ["완료", "done"] : i === TODAY_INDEX ? ["오늘", "today"] : ["예정", "plan"];
    const stage = gymStage(sel.week);
    body = (
      <>
        <h3 className="plan-day-title">헬스 {gym} · {stage} 25분</h3>
        <p className="plan-day-sub">{previewRunner.strengthProgram.name} · {sel.week - 1}주차 · {stage} 단계</p>
        <div className="plan-coach"><span className="plan-coach-ava" aria-hidden="true">봄</span><p><small>코치의 한마디 · 봄</small>{done ? "엉덩이 힘 = 후반 자세 지키기" : "러닝이 가벼운 날 · 하체 힘 채우기"}</p></div>
        <ul className="plan-gym">{GYM_MOVES[gym as "A" | "B"].map(([name, part, reps]) => <li key={name}><span><b>{name}</b><small>{part}</small></span><span className="num">{reps}</span></li>)}</ul>
        <Button href="/train/" block>훈련에서 보기</Button>
        {!done && send}
      </>
    );
  } else {
    status = ["쉬는 날", "rest"];
    const movable = i >= TODAY_INDEX ? placed.filter((item) => item.week === sel.week && !item.done && !item.skip && idx(item.week, item.at) >= TODAY_INDEX) : [];
    body = (
      <>
        <h3 className="plan-day-title">쉬는 날</h3>
        <p className="plan-day-sub">가벼운 걷기나 스트레칭</p>
        <div className="plan-coach"><span className="plan-coach-ava" aria-hidden="true">봄</span><p><small>코치의 한마디 · 봄</small>{movable.length ? "쉬는 날도 훈련 · 이 날로 옮기기 가능" : "쉬는 날도 훈련"}</p></div>
        {movable.length > 0 && (
          <ul className="plan-here">
            {movable.map((item) => <li key={item.key}><span><b>{titleOf(item)}</b><small>{names[item.at]} {shortDate(dateOf(item.week, item.at))}</small></span><button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => onMove(item, sel.day)}>이 날로 옮기기</button></li>)}
          </ul>
        )}
      </>
    );
  }
  return (
    <Card as="section" className="plan-daycard" aria-labelledby="plan-day-head">
      <div className="plan-day-head"><h2 id="plan-day-head" className="plan-day-date-h">{head}</h2><span className="plan-st" data-s={status[1]}>{status[0]}</span></div>
      {body}
    </Card>
  );
}

function AutoAdjust({ clock }: { clock: PreviewClock }) {
  const names = planDayNames(clock);
  return (
    <Card as="section" className="plan-adj" aria-labelledby="plan-adj-title">
      <div className="plan-card-head"><h2 className="ui-card-title" id="plan-adj-title">매주 자동 조정</h2><PremiumChip /></div>
      <ul className="plan-adj-list">
        <li><span className="plan-adj-ic" aria-hidden="true"><IconCalendar size={18} /></span><span><b>다음 주 가볍게</b><small>힘듦 2번 · {shortDate(clock.at("2026-11-28"))} 롱런 · {shortDate(clock.at("2026-12-03"))} 템포</small></span><LockedValue chip={false}>90 → 80분</LockedValue></li>
        <li><span className="plan-adj-ic" aria-hidden="true"><IconChevronRight size={18} /></span><span><b>놓친 훈련 옮김</b><small>같은 주 빈 날로</small></span><LockedValue chip={false}>{names[5]} → {names[6]}</LockedValue></li>
      </ul>
      <dl className="plan-adj-cmp">
        <div><dt>무료</dt><dd>날 바꾸기 · 건너뛰기</dd></div>
        <div><dt>프리미엄</dt><dd>알아서 조정 · 대회 맞춤</dd></div>
      </dl>
      <NoticeButton className={buttonClass({ variant: "secondary", block: true })} message={TASTE_MESSAGE}>{tasteTryLabel(TASTE_LIMIT)}</NoticeButton>
      <A className="plan-adj-more" href="/premium/">프리미엄 보기 <IconChevronRight size={14} /></A>
    </Card>
  );
}

function MyPaces({ clock }: { clock: PreviewClock }) {
  return (
    <Card as="section" className="plan-pace" aria-labelledby="plan-pace-title">
      <div className="plan-card-head"><h2 className="ui-card-title" id="plan-pace-title">내 페이스 <small>1km · 10K {previewRunner.best10k} 기준</small></h2></div>
      <ul>
        {MY_PACES.map((pace) => <li key={pace.key} data-tone={pace.tone}><span className="plan-pace-name">{pace.name}</span><b className="num">{pace.value}</b><span className="plan-pace-d">{pace.delta}</span></li>)}
      </ul>
      <p className="plan-pace-note"><IconPlan size={18} /><span><b>기록 향상 · 페이스 새로 맞춤</b><small>{shortDate(clock.at("2026-11-20"))} · 10K 53:30 → {previewRunner.best10k}</small></span></p>
    </Card>
  );
}

/** 안중근 하프 준비(대회 맞춤, 프리미엄): 10K 플랜이 끝난 다음 월요일부터 대회 날까지(12/6 이면 1/18부터 7주),
 *  그게 6주보다 짧으면 "지금 바꾸면 N주 하프 플랜"(오는 월요일부터, 1~5주는 날 세우기·줄이기). 주 거리만 보여 주고
 *  훈련 내용은 잠근다. 대회가 지나면 한 줄 안내. */
function RacePlanCard({ clock }: { clock: PreviewClock }) {
  const race = previewRunner.myRace;
  const prep = useMemo(() => racePlanFor(clock), [clock]);
  const plan = prep.plan;
  if (!plan) {
    return (
      <Card as="section" className="plan-race" aria-labelledby="plan-race-title">
        <div className="plan-card-head">
          <h2 className="ui-card-title" id="plan-race-title">{ACTIVE_PLANS.race.name} <small>{race.name} · {formatDay(race.date)}</small></h2>
          <PremiumChip />
        </div>
        <p className="plan-race-lead">{`대회 끝남 · ${race.distance} 목표 ${race.goal}`}</p>
      </Card>
    );
  }
  const max = Math.max(...plan.weeks.map((week) => week.km));
  return (
    <Card as="section" className="plan-race" aria-labelledby="plan-race-title">
      <div className="plan-card-head">
        <h2 className="ui-card-title" id="plan-race-title">{ACTIVE_PLANS.race.name}{prep.mode === "now" && <> · {prep.label}</>} <small>{shortDate(plan.start)}–{shortDate(plan.end)} · {plan.weeks.length}주 · 주 {plan.perWeek}회</small></h2>
        <PremiumChip />
      </div>
      <p className="plan-race-lead">{race.name} {race.distance} · {formatDay(race.date)} {race.startTime} · {race.venue}</p>
      <ol className="plan-race-weeks">
        {plan.weeks.map((week) => (
          <li key={week.n} data-pl-phase={week.phase}>
            <span className="plan-rw-n"><b>{week.n}주</b><small>{shortDate(week.start)}</small></span>
            <span className="plan-rw-bar" aria-hidden="true"><i style={{ width: `${Math.round((week.km / max) * 100)}%` }} /></span>
            <span className="plan-rw-km num">{Math.round(week.km)}km</span>
            <span className="plan-rw-key"><LockedValue>{week.key || "편하게"}</LockedValue></span>
          </li>
        ))}
      </ol>
      <div className="plan-race-foot">
        <span>목표 <b className="num">{race.goal}</b> · 지금 예상 <LockedValue>{race.forecast}</LockedValue></span>
        <NoticeButton className={buttonClass({ variant: "secondary" })} message={TASTE_MESSAGE}>{tasteTryLabel(TASTE_LIMIT)}</NoticeButton>
      </div>
    </Card>
  );
}

/** 플랜 없음: 가입 목표·요일로 고른 추천 3개(링크의 요일은 미리 보기 시계로 민 가입 요일). */
const QUICK_PLANS = recommendFor(PREVIEW_ANSWERS.goals, PREVIEW_ANSWERS.level, PREVIEW_ANSWERS.weekdays.length).runs.slice(0, 3).map(({ plan }) => plan);

function EmptyPlan() {
  const answerDays = previewAnswers(usePreviewClock()).weekdays;
  const QUICK = QUICK_PLANS.map((plan) => ({ label: plan.name, sub: `${plan.weeks}주 · 주 ${plan.perWeek}회`, href: makerHref(plan, answerDays) }));
  return (
    <>
      <PageHeader title="플랜" meta="아직 플랜이 없어요" action={<><span className="plan-quota">무료 맞춤 플랜 <b className="num">0/1</b></span><Button variant="primary" href="/plan/new/">맞춤 플랜 만들기</Button></>} />
      <Card as="section" className="plan-empty" aria-labelledby="plan-empty-title">
        <span className="ui-empty-icon" aria-hidden="true"><IconPlan size={28} /></span>
        <div>
          <h2 id="plan-empty-title">아직 플랜이 없어요</h2>
          <p>목표 {goalTitles(PREVIEW_ANSWERS.goals)} · 주 {PREVIEW_ANSWERS.weekdays.length}회 추천</p>
        </div>
        <ul className="plan-quick">
          {QUICK.map((item) => <li key={item.label}><A className="plan-quick-btn" href={item.href}><b>{item.label}</b><small>{item.sub}</small><IconChevronRight size={16} /></A></li>)}
        </ul>
      </Card>
      <PlanGallery current={null} />
      <p className="plan-statelink"><A href="/plan/">피리의 플랜 보기</A></p>
    </>
  );
}
