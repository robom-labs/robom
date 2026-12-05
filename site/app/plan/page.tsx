// 플랜 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconPlan } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "플랜",
  description: "목표 대회와 주 횟수에 맞춘 로봄 플랜을 달력으로 보는 화면이에요. 지금은 준비 중이에요.",
  path: "/plan/",
  index: false,
});

export default function PlanPage() {
  return (
    <AppShell active="plan" preview>
      <PageHeader title="플랜" />
      <Card>
        <EmptyState icon={<IconPlan size={28} />} title="준비 중" action={<Button variant="primary" href="/races/">목표 대회 찾기</Button>}>
          목표에 맞춘 플랜 화면을 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
