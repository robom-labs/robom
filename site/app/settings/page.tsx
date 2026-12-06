// 설정(24판 PcSettings·Settings·DeviceConnect, LAYOUT_MAP §13). 처음 열리는 칸은 알림. 표시 설정만 이 브라우저에 진짜로 저장된다.
import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { AccountActions } from "@/components/auth/AccountActions";
import "@/components/auth/auth.css";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";
import "./settings.css";

export const metadata: Metadata = pageMeta({
  title: "설정",
  description: "알림, 갤럭시 워치·삼성 헬스·가민·애플워치 연결, 계정과 공개 범위, 단위·시작 요일 같은 표시 설정을 고르는 로봄 설정 화면이에요. 표시 설정은 이 브라우저에 저장돼요.",
  path: "/settings/",
  index: false,
});

export default function SettingsPage() {
  return (
    <AppShell active="settings" preview>
      {/* 로그인한 회원에게만 계정 칸(로그인 방법·로그아웃·탈퇴). "설정" 제목 아래 D 틀의 "계정" 칸 맨 위(QA 13). 손님에게는 그리지 않는다. */}
      <SettingsScreen account={<AccountActions />} />
    </AppShell>
  );
}
