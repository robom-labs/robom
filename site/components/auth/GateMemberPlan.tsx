"use client";
// 내 플랜(회원): 플랜이 있으면 이름 · 기간 · 이번 주 할 일, 없으면 플랜 시작하기(§57). MemberGate 에서 나눔(v2 틀 1차).
import { IconPlan } from "@/components/icons";
import { PlanStart, startPlanJson, type StartChoice } from "@/components/plan/PlanStart";
import { Card, PageHeader } from "@/components/ui";
import type { MadePlan } from "@/data/plan-maker";
import { PLAN_ENGINE_VERSION, WEEKDAYS } from "@/data/welcome-plan";
import { getAuthBackend, saveFirstPlan, type MemberToday as MemberData } from "@/lib/auth";
import { kstIso, sessionsOf } from "./gate-member-sessions";

/** 플랜 시작하기(§57): 고른 플랜을 저장하고 이 화면(/plan/)을 다시 연다. 오늘로 보내지 않는다. */
async function saveStartPlan(plan: MadePlan, choice: StartChoice) {
  const backend = await getAuthBackend();
  const error = backend ? await saveFirstPlan(backend, { title: plan.name, startOn: plan.start, endOn: plan.end, engineVersion: PLAN_ENGINE_VERSION, plan: startPlanJson(plan, choice) }) : { message: "no backend" };
  if (error) return false;
  window.location.reload();
  return true;
}

/** 내 플랜(회원): 이름 · 기간 · 이번 주 할 일. 주간 달력 전체는 §51 순서대로 다음에. */
function MemberPlanCard({ data }: { data: MemberData }) {
  const plan = data.plan!;
  const week = sessionsOf(data);
  const today = kstIso();
  return (
    <Card as="section" className="plan-mine" aria-labelledby="plan-mine-title">
      <span className="plan-go-icon" aria-hidden="true"><IconPlan size={28} /></span>
      <div>
        <h2 id="plan-mine-title">{plan.title}</h2>
        <p className="num">{plan.startOn.replaceAll("-", ".")} ~ {plan.endOn.replaceAll("-", ".")}</p>
      </div>
      {week.length > 0 && (
        <ul className="plan-mine-week" aria-label="1주차 할 일">
          {week.map((s) => (
            <li key={s.date} className={s.date === today ? "is-today" : s.date < today ? "is-past" : ""}>
              <span className="num">{Number(s.date.slice(5, 7))}/{Number(s.date.slice(8, 10))} {WEEKDAYS[s.day]}</span>
              <b>{s.title}</b>
              <small>{s.minutes}분 · {s.detail}</small>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function MemberPlan({ data }: { data: MemberData }) {
  return (
    <>
      <PageHeader title="플랜" />
      {data.plan ? <MemberPlanCard data={data} /> : <PlanStart onStart={saveStartPlan} />}
    </>
  );
}
