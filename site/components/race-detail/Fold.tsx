// 대회 상세 접는 칸(v2 5 대회 2차): 접수 · 날짜 · 코스 · 날씨만 펼쳐 두고, 준비 칸(참가비 · 페이스 · 가는 길 · 비슷한 대회 · 가까운 코스 · 후기)은
// 한 줄로 접는다(폰 쪽 길이 3,000px 이하). 자바스크립트 없이 <details> 로 열고 닫는다 — 안의 칸은 HTML 에 그대로 있어 검색·시험이 읽는다.
import type { ReactNode } from "react";
import { IconChevronDown } from "@/components/icons";

export function Fold({ name, label, hint, icon, children }: { name: string; label: string; hint?: ReactNode; icon?: ReactNode; children: ReactNode }) {
  return (
    <details className="rd-fold" data-fold={name}>
      <summary className="rd-fold-sum">
        {icon && <span className="rd-fold-ic" aria-hidden="true">{icon}</span>}
        <b>{label}</b>
        {hint != null && hint !== "" && <span className="rd-fold-hint">{hint}</span>}
        <IconChevronDown size={18} />
      </summary>
      <div className="rd-fold-body">{children}</div>
    </details>
  );
}
