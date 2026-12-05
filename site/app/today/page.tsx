// 오늘 미리 보기 자리. 러닝 점수 카드는 고른 동네의 진짜 예보다. 다음 작업에서 전체 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconToday } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { TodayScore } from "./TodayScore";
import "./today.css";

export const metadata: Metadata = pageMeta({
  title: "오늘",
  description: "내 동네의 지금 러닝 점수와 뛰기 좋은 시간, 옷차림을 진짜 예보로 보여 주는 로봄 오늘 화면이에요. 훈련과 주간 계획은 준비 중이에요.",
  path: "/today/",
  index: false,
});

export default function TodayPage() {
  return (
    <AppShell active="today" preview>
      <PageHeader title="오늘" />
      <div className="grid">
        <Card className="col-5 col-md-12" as="section"><TodayScore /></Card>
        <Card className="col-7 col-md-12">
          <EmptyState icon={<IconToday size={28} />} title="준비 중" action={<Button variant="primary" href="/races/">대회 보기</Button>}>
            오늘 훈련과 주간 계획 화면을 만들고 있어요
          </EmptyState>
        </Card>
      </div>
    </AppShell>
  );
}
