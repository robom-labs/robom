// 예전부터 있던 설치 안내·정책 쪽이 쓰는 부품. 틀은 앱 틀(AppShell) — 대개편 0-B: 약관·안내 쪽도 손님·회원 모두 같은 메뉴.
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell";

export function PageShell({ children, current }: { children: ReactNode; current?: string }) {
  return <AppShell active={current === "help" ? "help" : undefined}>{children}</AppShell>;
}
