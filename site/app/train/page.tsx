// 훈련 미리 보기 자리. 다음 작업에서 진짜 화면으로 바뀐다.
import type { Metadata } from "next";
import { IconTrain } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "훈련",
  description: "이지런부터 인터벌까지, 러닝 훈련법과 헬스·식단을 모아 보는 로봄 훈련 화면이에요. 지금은 준비 중이에요.",
  path: "/train/",
  index: false,
});

export default function TrainPage() {
  return (
    <AppShell active="train" preview>
      <PageHeader title="훈련" />
      <Card>
        <EmptyState icon={<IconTrain size={28} />} title="준비 중" action={<Button variant="primary" href="/places/">달리기 장소 보기</Button>}>
          훈련법 라이브러리를 만들고 있어요
        </EmptyState>
      </Card>
    </AppShell>
  );
}
