// 근력 · 사전 카드의 작은 아이콘(§64-7 · Kit ⑨): 자리 · 도구 · 짚어도 됨 · 꼭 필요한 것 · 뜀 없음. 선 하나 굵기 · 색은 글자색(currentColor).
// 짚어도 됨 = 벽 선 + 손바닥(16px 에서도 읽히게 둘만 · 12/12 결정).
import type { CardIcon } from "./model";

export type KitIconKind = CardIcon["kind"] | "nojump" | "stop" | "reroll" | "play";

const PATHS: Record<KitIconKind, string> = {
  // 서서: 머리 · 몸 · 다리
  stand: "M12 4.2a1.7 1.7 0 1 0 0 .01M12 7.5v6.5M12 9.5l-3.5 2.5M12 9.5l3.5 2.5M12 14l-3 6M12 14l3 6",
  // 바닥: 누운 사람 + 바닥 선
  floor: "M5.5 12.5a1.6 1.6 0 1 0 0 .01M8 13.5h7l4-2.5M15 13.5l4 2.5M3 18h18",
  // 맨몸: 손바닥
  none: "M8 13V6.5a1.2 1.2 0 0 1 2.4 0V12M10.4 11V5a1.2 1.2 0 0 1 2.4 0v6M12.8 11V5.8a1.2 1.2 0 0 1 2.4 0V12M15.2 12V8.2a1.2 1.2 0 0 1 2.4 0V14c0 3.6-2.4 6-5.6 6-2.4 0-3.6-1-5-3.2L5 13.6a1.3 1.3 0 0 1 2.2-1.3L8 13.5",
  // 밴드: 고리
  band: "M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4-8-1.8-8-4zM6.5 12c0-1 2.5-1.8 5.5-1.8s5.5.8 5.5 1.8",
  // 덤벨
  dumbbell: "M8 12h8M5 8.5v7M8 7v10M16 7v10M19 8.5v7M3 12h2M19 12h2",
  // 폼롤러
  foam: "M4.5 9h15a3 3 0 0 1 0 6h-15a3 3 0 0 1 0-6zM7.5 9v6",
  // 짚어도 됨: 벽 선 + 손바닥
  aid: "M4 3.5v17M8.5 14.5V9.2a1.1 1.1 0 0 1 2.2 0v4M10.7 12.5V7.5a1.1 1.1 0 0 1 2.2 0v5M12.9 12.5V8.2a1.1 1.1 0 0 1 2.2 0v4.6M15.1 13V10.4a1.1 1.1 0 0 1 2.2 0V15c0 3-2 5-4.7 5-2 0-3.1-.9-4.2-2.7",
  // 계단
  step: "M3 19h5v-4.5h5V10h5V5.5h3",
  // 의자
  chair: "M7 3.5v17M7 12.5h10v8M17 12.5V3.5",
  // 문틀
  frame: "M6.5 20.5V3.5h11v17M4 20.5h16",
  // 걸 곳(밴드 거는 기둥 · 고리)
  anchor: "M12 3.5v10M9.5 6h5M12 13.5a3 3 0 1 0 .01 0M6 20.5h12",
  // 뜀 없음: 위 화살표 + 바닥 + 빗금
  nojump: "M12 15V5M8.5 8.5 12 5l3.5 3.5M7 19h10M5 4l14 16",
  // 아프면 멈춤: 동그라미 느낌표
  stop: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5v5.5M12 16.5v.01",
  // 다시 뽑기
  reroll: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4",
  // 따라 하기
  play: "M8 5.5v13l10.5-6.5z",
};

export function KitIcon({ kind, size = 16, label, className }: { kind: KitIconKind; size?: number; label?: string; className?: string }) {
  return (
    <svg
      className={className ? `kt-ic ${className}` : "kt-ic"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={kind === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={kind === "play" ? 0 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={PATHS[kind]} />
    </svg>
  );
}
