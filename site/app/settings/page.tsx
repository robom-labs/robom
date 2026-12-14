// 설정(24판 PcSettings·Settings·DeviceConnect, LAYOUT_MAP §13). 처음 열리는 칸은 알림. 표시 설정만 이 브라우저에 진짜로 저장된다.
// 목차 맨 아래 "자료 안내"(#data, §56) = 화면마다 지운 출처·기준일 모음(data/data-notes.ts).
import type { Metadata } from "next";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { AppShell } from "@/components/shell";
import { DATA_NOTES } from "@/data/data-notes";
import { pageMeta } from "@/lib/seo";
import "./settings.css";
import "@/components/auth/nickname.css";
import "@/components/notice/free-notice.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).

export const metadata: Metadata = pageMeta({
  title: "설정",
  description: "알림, 갤럭시 워치·삼성 헬스·가민·애플워치 연결, 계정과 공개 범위, 단위·시작 요일 같은 표시 설정을 고르는 로봄 설정 화면이에요. 표시 설정은 이 브라우저에 저장돼요.",
  path: "/settings/",
  index: false,
});

export default function SettingsPage() {
  return (
    <AppShell active="settings" preview>
      <SettingsScreen dataNotes={DATA_NOTES} />
    </AppShell>
  );
}
