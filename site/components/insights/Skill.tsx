"use client";
// 내 정보의 실력 카드(MASTER_PLAN §17-4): 예상 기록 4개. 잰 거리 1개는 무료, 나머지는 프리미엄(사전 체험으로 열람).
// 22-P1: 잠금이 꺼져 있으면 4개 모두 그대로 보여요(Premium.tsx).
import { A, DistanceChip } from "@/components/ui";
import { IconChevronRight } from "@/components/icons";
import { clockText, rangeText } from "@/lib/insights/format";
import { roundFor } from "@/lib/insights/predict";
import { LOCKS_ON } from "@/lib/unlock";
import { LockedBody, PremiumState } from "./Premium";
import { useInsights } from "./state";

const GROUP = { "5k": "5k", "10k": "10k", half: "half", full: "full" } as const;

export function SkillCard() {
  const ins = useInsights();
  const best = ins.best;
  const rows = ins.predictions.filter((p) => p.prediction && (!best || Math.abs(p.meters - best.meters) > 50));
  const measured = best ? ins.predictions.find((p) => Math.abs(p.meters - best.meters) < 50) : null;
  return (
    <section className="ui-card ins-skill" aria-labelledby="ins-skill-t">
      <div className="ins-head">
        <h2 id="ins-skill-t" className="ui-card-title">실력 카드<PremiumState id="predict" /></h2>
        <span className="ui-meta">예상 기록 4개 · 근거 3가지</span>
      </div>
      <ul className="ins-skill-list">
        {measured && best && (
          <li><DistanceChip label={measured.label} group={GROUP[measured.key]} /><b className="num">{clockText(best.sec)}</b><small>{LOCKS_ON ? "잰 기록 · 무료" : "잰 기록"}</small></li>
        )}
      </ul>
      <LockedBody id="predict" label="예상 기록">
        <ul className="ins-skill-list">
          {rows.map((p) => (
            <li key={p.key}><DistanceChip label={p.label} group={GROUP[p.key]} /><b className="num">{rangeText(roundFor(p.meters, p.prediction!.low), roundFor(p.meters, p.prediction!.high))}</b><small>{ins.goal && Math.abs(ins.goal.meters - p.meters) < 50 ? "내 대회" : "예상"}</small></li>
          ))}
        </ul>
      </LockedBody>
      <A className="ins-link" href="/log/#analysis">기록 › 분석에서 자세히<IconChevronRight size={15} /></A>
    </section>
  );
}
