// 불러오는 동안의 뼈대(자리 표시). 뜬 뒤 화면이 밀리지 않게 높이를 미리 잡는다. 움직임 줄이기면 깜빡이지 않는다.
import type { CSSProperties } from "react";

export function Skeleton({ lines = 3, height, avatar, label = "불러오는 중", className }: {
  /** 글줄 수 */
  lines?: number;
  /** 상자 전체 최소 높이(px) — 실제 내용 높이와 맞춘다 */
  height?: number;
  /** 앞에 동그란 그림 자리 */
  avatar?: boolean;
  label?: string;
  className?: string;
}) {
  const style: CSSProperties | undefined = height ? { minHeight: height } : undefined;
  return (
    <div className={["ds-skel", className].filter(Boolean).join(" ")} role="status" aria-busy="true" style={style}>
      <span className="sr-only">{label}</span>
      {avatar && <i className="ds-skel-av" aria-hidden="true" />}
      <span className="ds-skel-lines" aria-hidden="true">
        {Array.from({ length: Math.max(1, lines) }, (_, index) => <i key={index} />)}
      </span>
    </div>
  );
}

/** 사진·지도·그래프 자리(가로세로 비율 고정). */
export function SkeletonBox({ ratio = "16 / 9", label = "불러오는 중", className }: { ratio?: string; label?: string; className?: string }) {
  return (
    <div className={["ds-skel-box", className].filter(Boolean).join(" ")} role="status" aria-busy="true" style={{ aspectRatio: ratio }}>
      <span className="sr-only">{label}</span>
    </div>
  );
}
