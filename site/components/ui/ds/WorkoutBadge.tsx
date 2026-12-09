// 훈련 종류 표시: 종류 색 + 아이콘 + 띠 두께. 색을 못 봐도 아이콘·글자로 구분된다.
//  look="chip"  — [아이콘 칸] 이지런   (목록·카드 머리)
//  look="tile"  — 색 칸 안 흰 아이콘만(글자는 화면 읽기에만). 주간 7칸·달력
//  look="band"  — 카드 위쪽 띠만(장식)
import { Glyph } from "../../icons";
import { WORKOUTS, type WorkoutKind } from "./workout";

export function WorkoutBadge({ kind, look = "chip", size = 40, label, className }: {
  kind: WorkoutKind;
  look?: "chip" | "tile" | "band";
  /** tile·chip 아이콘 칸 크기(px) */
  size?: number;
  /** 이름을 바꿔 보일 때(예: "LSD 18km") */
  label?: string;
  className?: string;
}) {
  const meta = WORKOUTS[kind];
  const text = label ?? meta.label;
  if (look === "band") return <i className={["ds-wband", className].filter(Boolean).join(" ")} data-kind={kind} aria-hidden="true" />;
  const tile = (
    <span className="ds-wtile" data-kind={kind} style={{ width: size, height: size }} aria-hidden={look === "chip" ? true : undefined}>
      <Glyph name={kind} size={Math.round(size * 0.6)} strokeWidth={2.2} />
    </span>
  );
  if (look === "tile") return <span className={["ds-wbadge", "ds-wbadge--tile", className].filter(Boolean).join(" ")} data-kind={kind} role="img" aria-label={text}>{tile}</span>;
  return (
    <span className={["ds-wbadge", className].filter(Boolean).join(" ")} data-kind={kind}>
      {tile}
      <span className="ds-wbadge-tx">{text}</span>
    </span>
  );
}
