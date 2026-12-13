"use client";
// 프리미엄 분석 칸: 원래 자리에 흐린 값 + "프리미엄" 칩 + "사전 체험하기 (남은 n/3)"(MASTER_PLAN §3-2·§17-3).
// 사전 체험으로 열면 칩이 "사전 체험 중 · 남은 n/3"으로 바뀌고 값이 또렷해진다. 기록 숫자(무료)는 이 틀을 쓰지 않는다.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 흐림 · 칩 · 버튼 없이 값을 그대로 보여 주고, 센 칸(state.ts)은 읽지 않아요.
import type { ReactNode } from "react";
import { PremiumChip, toast } from "@/components/ui";
import { PREMIUM_NOTIFY, TASTE_LIMIT, tasteTryLabel } from "@/lib/site";
import { LOCKS_ON, insightUnlock } from "@/lib/unlock";
import { openInsightTaste, useInsightTaste } from "./state";

const NO_TASTE: string[] = [];
/** 잠금이 꺼져 있으면 이 브라우저 저장 칸을 아예 읽지 않아요(빌드 때 정해지는 값이라 훅 순서는 늘 같아요). */
const useTaste: () => string[] = LOCKS_ON ? useInsightTaste : () => NO_TASTE;

export function useUnlocked(id: string) {
  return insightUnlock(id, useTaste());
}

/** 머리 오른쪽: 잠김이면 "프리미엄", 열렸으면 "사전 체험 중 · 남은 n/3" */
export function PremiumState({ id }: { id: string }) {
  const { open, left } = useUnlocked(id);
  if (!LOCKS_ON) return null;
  return open ? <span className="ins-tasting">사전 체험 중 · 남은 {left}/{TASTE_LIMIT}</span> : <PremiumChip />;
}

/** 잠긴 몸통: 흐린 값(화면 읽기에는 숨김) + 사전 체험 버튼. 열렸으면 그대로. */
export function LockedBody({ id, children, label, className }: { id: string; children: ReactNode; label: string; className?: string }) {
  const { open, left } = useUnlocked(id);
  if (open) return <div className={className}>{children}</div>;
  const tryIt = () => {
    if (openInsightTaste(id)) toast(`사전 체험 1번 사용 · 남은 ${Math.max(0, left - 1)}/${TASTE_LIMIT}`);
  };
  return (
    <div className={["ins-locked", className].filter(Boolean).join(" ")} role="group" aria-label={`${label} · 프리미엄 전용`}>
      <div className="ins-blur" aria-hidden="true" inert>{children}</div>
      <p className="ins-unlock">
        {left > 0
          ? <button type="button" className="ui-btn ui-btn--light ui-btn--sm" onClick={tryIt}>{tasteTryLabel(left)}</button>
          : <button type="button" className="ui-btn ui-btn--light ui-btn--sm" onClick={() => toast("사전 체험 3개를 다 썼어요")}>{PREMIUM_NOTIFY}</button>}
      </p>
    </div>
  );
}

/** 분석 칸 틀: 제목 + 상태 칩 + 보조 글 + 몸통. free 면 "무료" 칩, 아니면 잠금 틀. 잠금이 꺼져 있으면 칩 없이 몸통 그대로. */
export function InsightCard({ id, title, meta, free, span, children, className, label }: { id: string; title: string; meta?: ReactNode; free?: boolean; span?: 4 | 8 | 12; children: ReactNode; className?: string; label?: string }) {
  const titleId = `ins-${id}-t`;
  return (
    <section className={["ui-card ins-card", className].filter(Boolean).join(" ")} data-span={span} aria-labelledby={titleId}>
      <div className="ins-head">
        <h2 id={titleId} className="ui-card-title">{title}{!LOCKS_ON ? null : free ? <span className="ins-free">무료</span> : <PremiumState id={id} />}</h2>
        {meta && <span className="ui-meta">{meta}</span>}
      </div>
      {free ? children : <LockedBody id={id} label={label ?? title}>{children}</LockedBody>}
    </section>
  );
}
