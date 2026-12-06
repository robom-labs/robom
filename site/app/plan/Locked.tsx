// 플랜 화면의 잠긴 프리미엄 값과 "프리미엄" 칩(12px). 공통 LockedValue 와 같은 모양이지만
// 화면 읽기 전용 글을 겹쳐 두지 않는다: 흐린 값은 읽지 않고 칩 글자 "프리미엄"만 읽는다.
import type { ReactNode } from "react";

export function PlanPremiumChip() {
  return <span className="plan-pchip">프리미엄</span>;
}

export function PlanLocked({ children, chip = true }: { children: ReactNode; chip?: boolean }) {
  return (
    <span className="plan-locked">
      <span className="plan-locked-value" aria-hidden="true">{children}</span>
      {chip && <PlanPremiumChip />}
    </span>
  );
}
