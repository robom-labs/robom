"use client";
// ④ 내 첫 플랜 미리 보기(보드 PcWelcome 4): 답으로 만든 플랜. 1주차 · 몇 주 흐름 · "이렇게 짰어요" 3줄.
// "이 플랜으로 시작하기" → save_first_plan(plan_json.inputs 에 질문 답). 결제 이야기는 넣지 않는다(R5 §4-2).
import { useEffect, useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { A, Button, Chip } from "@/components/ui";
import { GOALS, LEVELS, WEEKDAYS, buildPreviewPlan, planJson, quizComplete } from "@/data/welcome-plan";
import { saveFirstPlan, stepPath } from "@/lib/auth";
import { useWelcome } from "./context";

export function PlanStep() {
  const { backend, draft, go, goNext, markSaved, reload } = useWelcome();
  const answers = draft.answers;
  const ready = quizComplete(answers);
  const plan = useMemo(() => buildPreviewPlan(answers), [answers]);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

  useEffect(() => { if (!ready) go(stepPath("quiz")); }, [ready, go]);
  if (!ready) return null;

  async function save() {
    if (!backend) return;
    setStatus("saving");
    const error = await saveFirstPlan(backend, { title: plan.name, startOn: plan.startOn, endOn: plan.endOn, engineVersion: plan.engineVersion, plan: planJson(plan) });
    if (error) return setStatus("error");
    markSaved();
    await reload();
    goNext("plan");
  }

  const goal = GOALS.find((item) => item.key === answers.goal)!;
  const level = LEVELS.find((item) => item.key === answers.level)!;
  return (
    <section className="wc-step wc-plan" aria-labelledby="wc-h">
      <h1 id="wc-h">내 첫 플랜이 나왔어요</h1>
      <p className="wc-answers">
        <span><b>1</b>{goal.title}</span><span><b>2</b>{level.title}</span><span><b>3</b>{answers.days.map((day) => WEEKDAYS[day]).join("·")} · 주 {answers.days.length}회</span>
        <A href={stepPath("quiz")}>바꾸기</A>
      </p>

      <div className="wc-plan-hero">
        <p className="wc-plan-tier"><Chip tone="coral">{plan.tier}</Chip>{plan.weeks}주 뒤 다시 재요</p>
        <h2>{plan.name}</h2>
        <p className="wc-plan-meta"><span>{plan.weeks}주</span><span>주 {plan.inputs.days.length}회</span><span>{plan.week1[0]?.title.replace("첫 달리기 · ", "")}</span></p>
        <p className="wc-plan-goal"><b>목표</b>{plan.goalText}</p>
      </div>

      <h3 className="wc-h3">1주차</h3>
      <ol className="wc-week1">
        {plan.week1.map((session) => (
          <li key={session.date} data-today={session.today || undefined}>
            <span className="wc-w1-day"><b>{WEEKDAYS[session.day]}</b><small>{Number(session.date.slice(5, 7))}.{Number(session.date.slice(8))}</small></span>
            <span className="wc-w1-body"><b>{session.title}{session.today && <em>오늘</em>}</b><small>{session.detail}</small></span>
            <span className="wc-w1-min"><b className="num">{session.minutes}</b>분</span>
          </li>
        ))}
      </ol>

      <h3 className="wc-h3">{plan.weeks}주 흐름</h3>
      <ol className="wc-ladder">{plan.ladder.map((step) => <li key={step.week}><b>{step.week}주</b><span>{step.text}</span></li>)}</ol>

      <h3 className="wc-h3">이렇게 짰어요</h3>
      <ul className="wc-reasons">{plan.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      <p className="wc-fine">처음 만든 플랜은 무리 없는 입문 안전 플랜이에요. 앱의 플랜 엔진이 나오면 같은 답으로 다시 맞춰요.</p>

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요. 다시 눌러 주세요.</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" disabled={status === "saving"} onClick={() => void save()}>
          {status === "saving" ? <><span className="au-spin" aria-hidden="true" />저장 중</> : <>이 플랜으로 시작하기<IconArrowRight size={18} /></>}
        </Button>
        <A className="wc-link" href={stepPath("quiz")}>다시 고르기</A>
      </div>
    </section>
  );
}
