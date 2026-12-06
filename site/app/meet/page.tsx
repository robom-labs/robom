// 모임 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconMeet } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "모임",
  description: "동네 러너와 톡방, 정모 일정을 함께 보는 로봄 모임 화면이에요. 지금은 준비 중이에요.",
  path: "/meet/",
  index: false,
});

export default function MeetPage() {
  return (
    <AppShell active="meet" preview>
      <PageHeader title="모임" />
      <Card>
        <EmptyState icon={<IconMeet size={28} />} title="준비 중" action={<Button variant="primary" href="/races/">대회 보기</Button>}>
          톡방과 정모 화면을 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
