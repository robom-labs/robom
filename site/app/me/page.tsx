// 내 정보 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconMe } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "내 정보",
  description: "레벨, 러닝 온도, 배지, 신발을 한곳에서 보는 로봄 내 정보 화면이에요. 지금은 준비 중이에요.",
  path: "/me/",
  index: false,
});

export default function MePage() {
  return (
    <AppShell active="me" preview>
      <PageHeader title="내 정보" />
      <Card>
        <EmptyState icon={<IconMe size={28} />} title="준비 중" action={<Button variant="primary" href="/races/">대회 보기</Button>}>
          레벨·배지·신발 화면을 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
