// 가민 연결(OAuth 2.0 PKCE)에서 돌아오는 곳. 가민 개발자 포털에 이 주소를 그대로 등록한다(MASTER_PLAN §17-6, CONNECT_NOTES.md).
// 검색에 안 뜨게(noindex), 사이트맵에도 넣지 않는다.
import type { Metadata } from "next";
import { GarminCallback } from "@/components/insights/GarminCallback";
import { AppShell } from "@/components/shell";

export const metadata: Metadata = {
  title: { absolute: "가민 연결 · 로봄" },
  robots: { index: false, follow: false },
};

export default function GarminCallbackPage() {
  return (
    <AppShell active="settings">
      <GarminCallback />
    </AppShell>
  );
}
