"use client";
// 플랜이 없을 때(§57, 12/9 피리님): "아직 플랜이 없어요" + 큰 "플랜 시작하기" 하나.
// 누르면 처음 하는 사람 안내 4단계: ① 거리 → ② 지금 실력 → ③ 주 몇 번 · 요일 → ④ 확인하고 오늘부터 시작.
// 플랜은 맞춤 플랜 만들기와 같은 엔진(makePlan, §51 7절)으로 짠다. 주는 일~토, 1주차는 오늘 ~ 이번 주 토요일.
// 시작하면 이 화면(/plan/)에 그대로 남는다. 오늘 화면으로 보내지 않는다(예전 "플랜 고르기 → /today/" 잘못 고침).
import { useMemo, useState } from "react";
import { IconArrowRight, IconPlan } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button } from "@/components/ui";
import { sundayToMonday } from "@/lib/dates";
import { DAY_SETS, MAX_DAYS, MIN_DAYS, type Dist, type MadePlan } from "@/data/plan-maker";
import { REC_COUNT, START_DISTS, START_LEVELS, START_WEEKS, WEEK_ROW, buildStartPlan, toSundayIdx, type StartChoice } from "@/data/plan-start";

export type { StartChoice } from "@/data/plan-start";
export { startPlanJson } from "@/data/plan-start";

type Props = {
  /** 회원: 저장하고 true. 없으면(미리 보기) 맞춤 플랜 만들기로 그 값을 들고 간다. */
  onStart?: (plan: MadePlan, choice: StartChoice) => Promise<boolean>;
};

export function PlanStart({ onStart }: Props) {
  const [step, setStep] = useState(0);
  const [dist, setDist] = useState<Dist | null>(null);
  const [level, setLevel] = useState<0 | 1 | 2 | 3 | null>(null);
  const [weekdays, setWeekdays] = useState<number[]>([...DAY_SETS[3]]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const choice: StartChoice | null = dist && level !== null ? { dist, level, weekdays } : null;
  const plan = useMemo(() => (choice && step === 4 ? buildStartPlan(choice) : null), [choice?.dist, choice?.level, weekdays, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickLevel = (value: 0 | 1 | 2 | 3) => { setLevel(value); setWeekdays([...DAY_SETS[REC_COUNT[value]]]); setStep(3); };
  const toggleDay = (mondayIdx: number) => {
    const on = weekdays.includes(mondayIdx);
    const next = on ? weekdays.filter((d) => d !== mondayIdx) : [...weekdays, mondayIdx];
    if (next.length >= MIN_DAYS && next.length <= MAX_DAYS) setWeekdays(next.sort((a, b) => a - b));
  };
  const dayWords = WEEK_ROW.filter((_, sun) => weekdays.some((d) => toSundayIdx(d) === sun)).join("·");
  const makerHref = choice ? `/plan/new/?${new URLSearchParams({ dist: choice.dist, goal: "none", mode: "period", weeks: String(START_WEEKS[choice.dist]), days: choice.weekdays.join(","), level: String(choice.level), goals: "finish" })}` : "/plan/new/";

  async function start() {
    if (!plan || !choice) return;
    if (!onStart) { window.location.assign(makerHref); return; }
    setBusy(true); setFailed(false);
    const ok = await onStart(plan, choice);
    if (!ok) { setBusy(false); setFailed(true); }
  }

  if (step === 0) {
    return (
      <section className="ui-card plan-go plan-go--empty" aria-labelledby="plan-go-title">
        <span className="plan-go-icon" aria-hidden="true"><IconPlan size={36} /></span>
        <h2 id="plan-go-title">아직 플랜이 없어요</h2>
        <p>플랜은 목표까지 주마다 무엇을 얼마나 달릴지 짜 둔 달력이에요. 세 가지만 고르면 오늘부터 시작해요.</p>
        <Button variant="primary" size="lg" onClick={() => setStep(1)}>플랜 시작하기<IconArrowRight size={18} /></Button>
        <small>거리 → 지금 실력 → 주 몇 번 · 1분이면 끝나요</small>
      </section>
    );
  }

  return (
    <section className="ui-card plan-go" aria-labelledby="plan-go-q">
      <div className="plan-go-top">
        <ol className="plan-go-steps" aria-label="안내 단계">
          {["거리", "실력", "요일", "시작"].map((name, i) => <li key={name} className={i + 1 === step ? "is-on" : i + 1 < step ? "is-done" : ""} aria-current={i + 1 === step ? "step" : undefined}><span className="num">{i + 1}</span>{name}</li>)}
        </ol>
        <Button size="sm" onClick={() => setStep(step - 1)}>이전으로</Button>
      </div>

      {step === 1 && (
        <>
          <h2 id="plan-go-q">어디까지 달려 볼까요?</h2>
          <div className="plan-go-grid">
            {START_DISTS.map((item) => (
              <button key={item.dist} type="button" className="plan-go-opt" aria-pressed={dist === item.dist} onClick={() => { setDist(item.dist); setStep(2); }}>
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
          {dist && dist !== "5K" && <p className="plan-go-note">처음이면 {dist}보다 5K부터 시작하는 걸 권해요.</p>}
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
