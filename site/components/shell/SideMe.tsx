"use client";
// PC 왼쪽 메뉴 맨 위(시안 2판 PcA): 큰 내 사진 + 이름. 회원 → 내 정보, 손님 → 로그인.
import { useMemberView } from "@/components/auth/member";
import { A } from "@/components/ui/A";
import { MyPhoto } from "./MyPhoto";

export function SideMe({ current }: { current?: boolean }) {
  const view = useMemberView();
  const member = view.status === "member";
  const name = member ? view.data.nickname?.trim() || "러너" : "로그인";
  return (
    <A className="sh-sme" href={member ? "/me/" : "/login/"} aria-current={current ? "page" : undefined} aria-label={member ? `${name}, 내 정보` : "로그인"}>
      <MyPhoto size={72} guest={!member} />
      <b>{name}</b>
    </A>
  );
}
