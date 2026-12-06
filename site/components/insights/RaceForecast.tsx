"use client";
// 대회 상세의 "내 예상 기록" 칸(MASTER_PLAN §17-4): 내 대회일 때만. 지금은 미리 보기 러너 피리의 내 대회만 해당.
import { clockText, paceText, rangeText } from "@/lib/insights/format";
import { roundFor } from "@/lib/insights/predict";
import { useMemberView } from "@/components/auth/member";
import { LockedBody, PremiumState } from "./Premium";
import { useInsights, useInsightsSource } from "./state";

export function MyRaceForecast({ raceId }: { raceId: string }) {
  const src = useInsightsSource();
  const ins = useInsights();
  // 로그인한 회원에게는 예시 러너(피리)의 내 대회·예상 기록을 "내 것"처럼 보이지 않는다(회원 분석 자료가 붙기 전까지 숨김).
  const member = useMemberView().status === "member" && src.mode === "preview";
  const g = ins.goal;
  if (member || !g || g.raceId !== raceId || !ins.goalPred || !ins.goalCheck) return null;
  const c = ins.goalCheck;
  return (
    <div className="ins-myrace">
      <p className="ins-sub">내 예상 기록<PremiumState id="goal" />{src.mode === "preview" && <span className="ui-chip">미리 보기 · {src.profile.nickname}</span>}</p>
      <p className="ins-myrace-goal"><span>내 대회 · {g.label}</span><b>목표 <span className="num">{clockText(g.goalSec)}</span></b></p>
      <LockedBody id="goal" label="내 예상 기록">
        <p className="ins-myrace-v"><b className="num">{rangeText(roundFor(g.meters, ins.goalPred.low), roundFor(g.meters, ins.goalPred.high))}</b><span className="ins-status" data-s={c.status}>{c.status === "가능" ? "목표 가능" : c.status}</span></p>
        <p className="ins-myrace-pace">지금 실력 기준 · {paceText((ins.goalPred.low / g.meters) * 1000)}~{paceText((ins.goalPred.high / g.meters) * 1000)}/km</p>
      </LockedBody>
    </div>
  );
}
