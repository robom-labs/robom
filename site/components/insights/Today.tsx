"use client";
// 오늘 화면의 회복 준비도(MASTER_PLAN §17-4): 위 날짜 줄 옆 칩 + 오늘 훈련에 한 줄 추천. 프리미엄(사전 체험으로 열람).
// 갤럭시는 HRV·안정 시 심박이 없어 수면 + 잠잘 때 심박으로 계산 → "갤럭시 기준"(§17-8).
import { readinessAdvice, type ReadinessLevel } from "@/lib/insights/readiness";
import { TASTE_LIMIT } from "@/lib/site";
import { toast } from "@/components/ui";
import { openInsightTaste } from "./state";
import { InfoDot } from "@/components/InfoDot";
import { useUnlocked } from "./Premium";
import { useInsights } from "./state";

const TONE: Record<ReadinessLevel, string> = { 좋음: "good", 보통: "mid", "쉬어 가기": "low" };

export function ReadinessChip() {
  const r = useInsights().readiness;
  const { open } = useUnlocked("readiness");
  if (!r) return null;
  return (
    <a className="ins-rd" href="#td-work-title" data-tone={open ? TONE[r.level] : undefined}>
      <i aria-hidden="true" />
      <span>준비도</span>
      {open ? <b>{r.level}</b> : <span className="ui-locked" role="img" aria-label="준비도 · 프리미엄 전용"><span className="ui-locked-value" aria-hidden="true">{r.level}</span><span className="ui-pchip">프리미엄</span></span>}
      {open && <small>{r.basis}</small>}
    </a>
  );
}

/** 오늘 훈련 칸 안 한 줄: "준비도 보통 → 템포런 대신 이지런 추천" */
export function ReadinessLine({ session }: { session: { kind: string; title: string; minutes: number } }) {
  const r = useInsights().readiness;
  const { open, left } = useUnlocked("readiness");
  if (!r) return null;
  const text = `준비도 ${r.level} → ${readinessAdvice(r.level, session)}`;
  const parts = r.parts.map((p) => (p.key === "sleep" ? `잠 ${Math.floor(p.value / 60)}시간 ${Math.round(p.value % 60)}분` : p.key === "hr" ? `${r.hrKind} ${Math.round(p.value)}` : `HRV ${Math.round(p.value)}`)).join(" · ");
  const tryIt = () => { if (openInsightTaste("readiness")) toast(`사전 체험 1번 사용 · 남은 ${Math.max(0, left - 1)}/${TASTE_LIMIT}`); };
  return (
    <div className="ins-rdl" data-tone={open ? TONE[r.level] : undefined} role={open ? undefined : "group"} aria-label={open ? undefined : "오늘 준비도 · 프리미엄 전용"}>
      {open ? (
        <>
          <p><b>{text}</b><small>{parts}</small></p>
          {/* 무엇으로 잰 값인지(갤럭시 기준 · HRV 포함)는 눌렀을 때만 — 글 규칙 ④-1 */}
          <InfoDot label="준비도 기준">{r.basis}</InfoDot>
        </>
      ) : (
        <>
          <p aria-hidden="true" className="ins-blur"><b>{text}</b></p>
          {left > 0 ? <button type="button" className="ui-btn ui-btn--light ui-btn--sm" onClick={tryIt}>준비도 · 사전 체험하기 (남은 {left}/{TASTE_LIMIT})</button> : <span className="ui-pchip">프리미엄</span>}
        </>
      )}
    </div>
  );
}
