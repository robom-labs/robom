"use client";
// 플랜 시작하기(§57): 내 플랜 판의 "플랜 시작하기" → 처음 하는 사람 안내 4단계: ① 거리 → ② 지금 실력 → ③ 주 몇 번 · 요일 → ④ 확인하고 오늘부터 시작.
// 플랜은 맞춤 플랜 만들기와 같은 엔진(makePlan, §51 7절)으로 짠다. 주는 일~토, 1주차는 오늘 ~ 이번 주 토요일.
// 단계는 주소에 남겨요(/plan/new/?step=2&dist=10K …): 뒤로 가기 = 앞 단계, 새로고침해도 그 단계(findings 4-1 P1).
// 시작하면 이 기기에 저장하고 내 플랜(/plan/)으로 가요.
import { useCallback, useEffect, useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button } from "@/components/ui";
import { sundayToMonday } from "@/lib/dates";
import { DAY_SETS, DISTS, MAX_DAYS, MIN_DAYS, type Dist, type MadePlan } from "@/data/plan-maker";
import { REC_COUNT, START_DISTS, START_LEVELS, START_WEEKS, WEEK_ROW, buildStartPlan, toSundayIdx, type StartChoice } from "@/data/plan-start";

export type { StartChoice } from "@/data/plan-start";
export { startPlanJson } from "@/data/plan-start";

type Props = {
  /** 고른 값으로 플랜을 저장하고 true(이 기기 · 서버는 부르는 쪽이 정함). */
  onStart: (plan: MadePlan, choice: StartChoice) => Promise<boolean> | boolean;
};

type StartState = { step: number; dist: Dist | null; level: 0 | 1 | 2 | 3 | null; weekdays: number[] };

/** 주소 → 단계 · 고른 값. 앞 단계 값이 없으면 그 단계로 돌아가요. */
export function readStartQuery(search: string): StartState {
  const q = new URLSearchParams(search);
  const dist = (DISTS as readonly string[]).includes(q.get("dist") ?? "") ? (q.get("dist") as Dist) : null;
  const lv = Number(q.get("level"));
  const level = q.has("level") && [0, 1, 2, 3].includes(lv) ? (lv as 0 | 1 | 2 | 3) : null;
  const days = [...new Set((q.get("days") ?? "").split(",").filter(Boolean).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  const weekdays = days.length >= MIN_DAYS && days.length <= MAX_DAYS ? days : [...DAY_SETS[level !== null ? REC_COUNT[level] : 3]];
  const asked = Math.min(4, Math.max(1, Number(q.get("step")) || 1));
  const step = !dist ? 1 : level === null ? Math.min(asked, 2) : asked;
  return { step, dist, level, weekdays };
}

function startQuery(state: StartState) {
  const q = new URLSearchParams({ step: String(state.step) });
  if (state.dist) q.set("dist", state.dist);
  if (state.level !== null) q.set("level", String(state.level));
  if (state.step >= 3) q.set("days", state.weekdays.join(","));
  return `?${q.toString()}`;
}

export function PlanStart({ onStart }: Props) {
  const [state, setState] = useState<StartState>(() => readStartQuery(typeof window === "undefined" ? "" : window.location.search));
  const { step, dist, level, weekdays } = state;
  // 단계마다 주소 한 칸(뒤로 가기 = 앞 단계). 요일 바꾸기는 같은 칸을 고쳐 써요.
  const go = useCallback((patch: Partial<StartState>, push = true) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      const url = `${window.location.pathname}${startQuery(next)}`;
      if (push && next.step !== prev.step) window.history.pushState(null, "", url);
      else window.history.replaceState(window.history.state, "", url);
      return next;
    });
  }, []);
  // 단계 주소끼리 뒤로 · 앞으로는 여기서 먼저 받아 라우터에 넘기지 않아요. 넘기면 앱 라우터가 /plan/new.rsc?… 를
  // 받으러 가는데 정적 배포에는 없어 404 + 쪽 새로 읽기가 돼요. (app/layout.tsx HASH_NAV_GUARD 는 경로+? 가 같을 때만 막음)
  useEffect(() => {
    const path = window.location.pathname;
    const onPop = (e: PopStateEvent) => {
      if (window.location.pathname !== path || !new URLSearchParams(window.location.search).has("step")) return;
      e.stopImmediatePropagation();
      setState(readStartQuery(window.location.search));
      window.history.replaceState(window.history.state, "", window.location.href); // 라우터 · 틀이 아는 지금 주소도 맞춰요
    };
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, []);
  const setStep = (value: number) => (value < step ? window.history.back() : go({ step: value }));
  const setWeekdays = (value: number[]) => go({ weekdays: value }, false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const choice: StartChoice | null = dist && level !== null ? { dist, level, weekdays } : null;
  const plan = useMemo(() => (choice && step === 4 ? buildStartPlan(choice) : null), [choice?.dist, choice?.level, weekdays, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickLevel = (value: 0 | 1 | 2 | 3) => go({ level: value, weekdays: [...DAY_SETS[REC_COUNT[value]]], step: 3 });
  const toggleDay = (mondayIdx: number) => {
    const on = weekdays.includes(mondayIdx);
    const next = on ? weekdays.filter((d) => d !== mondayIdx) : [...weekdays, mondayIdx];
    if (next.length >= MIN_DAYS && next.length <= MAX_DAYS) setWeekdays(next.sort((a, b) => a - b));
  };
  const dayWords = WEEK_ROW.filter((_, sun) => weekdays.some((d) => toSundayIdx(d) === sun)).join("·");
  const makerHref = choice ? `/plan/new/?${new URLSearchParams({ dist: choice.dist, goal: "none", mode: "period", weeks: String(START_WEEKS[choice.dist]), days: choice.weekdays.join(","), level: String(choice.level), goals: "finish" })}` : "/plan/new/";

  async function start() {
    if (!plan || !choice) return;
    setBusy(true); setFailed(false);
    const ok = await onStart(plan, choice);
    if (!ok) { setBusy(false); setFailed(true); }
  }

  return (
    <section className="ui-card plan-go" aria-labelledby="plan-go-q">
      <div className="plan-go-top">
        <ol className="plan-go-steps" aria-label="안내 단계">
          {["거리", "실력", "요일", "시작"].map((name, i) => <li key={name} className={i + 1 === step ? "is-on" : i + 1 < step ? "is-done" : ""} aria-current={i + 1 === step ? "step" : undefined}><span className="num">{i + 1}</span>{name}</li>)}
        </ol>
        {step > 1 ? <Button size="sm" onClick={() => setStep(step - 1)}>이전으로</Button> : null}
      </div>

      {step === 1 && (
        <>
          <h2 id="plan-go-q">어디까지 달려 볼까요?</h2>
          <div className="plan-go-grid">
            {START_DISTS.map((item) => (
              <button key={item.dist} type="button" className="plan-go-opt" aria-pressed={dist === item.dist} onClick={() => go({ dist: item.dist, step: 2 })}>
                <b>{item.dist}</b><small>{item.sub} · {START_WEEKS[item.dist]}주</small>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2 id="plan-go-q">지금 얼마나 달려요?</h2>
          <div className="plan-go-grid">
            {START_LEVELS.map((item, i) => (
              <button key={item.name} type="button" className="plan-go-opt" aria-pressed={level === i} onClick={() => pickLevel(i as 0 | 1 | 2 | 3)}>
                <b>{item.name}</b><small>{item.sub}</small>
              </button>
            ))}
          </div>
          {dist && dist !== "5K" && <p className="plan-go-note">입문이면 {dist}보다 5K부터 권해요.</p>}
        </>
      )}

      {step === 3 && level !== null && (
        <>
          <h2 id="plan-go-q">일주일에 몇 번, 무슨 요일에 달릴까요?</h2>
          <div className="plan-go-chips" role="group" aria-label="주 횟수">
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className="plan-go-chip" aria-pressed={weekdays.length === n} onClick={() => setWeekdays([...DAY_SETS[n]])}>
                주 {n}번{n === REC_COUNT[level] && <small> 추천</small>}
              </button>
            ))}
          </div>
          <div className="plan-go-chips" role="group" aria-label="달리는 요일">
            {WEEK_ROW.map((name, sun) => {
              const mondayIdx = sundayToMonday(sun);
              return <button key={name} type="button" className={`plan-go-day${sun === 0 ? " is-sun" : sun === 6 ? " is-sat" : ""}`} aria-pressed={weekdays.includes(mondayIdx)} onClick={() => toggleDay(mondayIdx)}>{name}</button>;
            })}
          </div>
          <p className="plan-go-note">주 {weekdays.length}번 · {dayWords} · 긴 달리기는 토요일(없으면 일요일)</p>
          <Button variant="primary" size="lg" onClick={() => setStep(4)}>다음<IconArrowRight size={18} /></Button>
        </>
      )}

      {step === 4 && (
        <>
          <h2 id="plan-go-q">이 플랜으로 시작해요</h2>
          {plan ? (
            <div className="plan-go-sum">
              <b>{plan.name}</b>
              <p className="num">{plan.weeks.length}주 · 주 {plan.perWeek}번({dayWords}) · {level !== null ? START_LEVELS[level].name : ""} 기준</p>
              <p>1주차는 오늘부터 이번 주 토요일까지예요. 가장 많이 달리는 주 <span className="num">{Math.round(plan.peakKm)}km</span>.</p>
            </div>
          ) : <p className="plan-go-note" role="alert">이 값으로는 플랜을 짤 수 없어요. 요일을 다시 골라 주세요.</p>}
          <Button variant="primary" size="lg" disabled={!plan || busy} aria-busy={busy || undefined} onClick={() => void start()}>{busy ? "시작하는 중" : "오늘부터 시작하기"}<IconArrowRight size={18} /></Button>
          {failed && <p className="plan-go-note plan-go-err" role="alert">저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.</p>}
          <p className="plan-go-more">목표 기록·대회 날짜까지 정하려면 <A href={makerHref}>맞춤 플랜 만들기</A></p>
        </>
      )}
    </section>
  );
}
