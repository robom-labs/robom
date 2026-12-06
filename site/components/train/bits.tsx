// 훈련 쪽에서 여러 번 쓰는 작은 그림: 난이도 점 3개, 좋아요 하트, 목적 칩, 추천 이유 아이콘.
import { IconCalendar, IconChart } from "@/components/icons";
import { PURPOSES, effortDots, type Effort, type Purpose, type Recommendation } from "@/data/train-library";

export const fmt = (value: number) => value.toLocaleString("ko-KR");

export function Dots({ effort }: { effort: Effort }) {
  const n = effortDots(effort);
  return <span className="tr-dots" aria-hidden="true">{[1, 2, 3].map((index) => <i key={index} data-on={index <= n || undefined} />)}</span>;
}

export function Heart({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 20.3s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
    </svg>
  );
}

export function PurposeChip({ purpose }: { purpose: Purpose }) {
  return <span className="tr-pur" data-p={purpose}>{PURPOSES[purpose]}</span>;
}

export function ReasonIcon({ kind }: { kind: Recommendation["icon"] }) {
  if (kind === "plan") return <IconCalendar size={16} />;
  if (kind === "feel") return <IconChart size={16} />;
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4" /><path d="M12 11.5v1" strokeLinecap="round" />
    </svg>
  );
}
