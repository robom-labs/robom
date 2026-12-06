// 기록 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconLog } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "기록",
  description: "달린 기록, 연간 히트맵, 페이스·심박 분석을 큰 화면으로 보는 로봄 기록 화면이에요. 지금은 준비 중이에요.",
  path: "/log/",
  index: false,
});

export default function LogPage() {
  return (
    <AppShell active="log" preview>
      <PageHeader title="기록" />
      <Card>
        <EmptyState icon={<IconLog size={28} />} title="준비 중" action={<Button variant="primary" href="/places/">달리기 장소 보기</Button>}>
          달린 기록과 분석 화면을 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
