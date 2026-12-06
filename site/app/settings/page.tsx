// 설정 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconSettings } from "@/components/icons";
import { AccountActions } from "@/components/auth/AccountActions";
import "@/components/auth/auth.css";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "설정",
  description: "단위, 시작 요일 같은 표시 설정과 계정·알림을 고르는 로봄 설정 화면이에요. 지금은 준비 중이에요.",
  path: "/settings/",
  index: false,
});

export default function SettingsPage() {
  return (
    <AppShell active="settings" preview>
      <PageHeader title="설정" />
      <AccountActions />
      <Card>
        <EmptyState icon={<IconSettings size={28} />} title="준비 중" action={<Button variant="primary" href="/help/">고객센터 보기</Button>}>
          표시 설정 화면을 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
