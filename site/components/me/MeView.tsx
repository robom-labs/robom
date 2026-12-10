"use client";
// 내 정보 갈림길(대개편 9 · 1단계): 내 자료 한 창구 useRunner() 하나로 세 모습.
// - example: 손님 미리 보기 — 서버에서 그려 둔 예시 러너 화면(children) 그대로.
// - checking: 로그인 표시가 있는데 확인 중 — 회색 뼈대(예시 숫자를 잠깐이라도 보이지 않는다, 12/9 급한 것 4·5).
// - member: 내 화면(MeMember). 예시 러너 값 0.
// 자바스크립트가 돌기 전(정적 HTML)에도 로그인 표시가 있으면 예시 칸을 가린다: html[data-member="1"] [data-runner="example"](me.css).
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/ds";
import { useRunner } from "@/lib/runner";
import { MeMember } from "./MeMember";

export function MeView({ children }: { children: ReactNode }) {
  const runner = useRunner();
  if (runner.status === "member") return <MeMember me={runner.me} />;
  if (runner.status === "checking") {
    return (
      <div className="me me-mine" data-runner="checking">
        <Skeleton lines={2} avatar height={180} label="내 정보 불러오는 중" />
        <Skeleton lines={4} height={240} label="내 목표 불러오는 중" />
      </div>
    );
  }
  return <div className="me-ex" data-runner="example">{children}</div>;
}
