// 내 정보(24판 PcMe·Me·MyLevel, LAYOUT_MAP §11). 예시 러너 피리의 미리 보기. 레벨이 주인공, 러닝 온도는 "모임에서 보이는 나" 안에 작게.
import type { Metadata } from "next";
import { MeScreen } from "@/components/me/MeScreen";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import "./me.css";
import "./me-56.css";
import "@/components/notice/free-notice.css";

export const metadata: Metadata = pageMeta({
  title: "내 정보",
  description: "레벨과 다음 레벨까지 남은 XP, 곧 받을 배지, 대회 목표, 배지 38개 모음, 최고 기록과 올해 결산, 신발·연결된 기기를 한 화면에서 보는 로봄 내 정보예요.",
  path: "/me/",
  index: false,
});

export default function MePage() {
  return (
    <AppShell active="me" preview>
      <MeScreen />
    </AppShell>
  );
}
