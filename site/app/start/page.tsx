// 초보 길(MASTER_PLAN_V2 ⑱-2 · ⑱-9 · 판 Easy ①②③): 첫 화면 그림 버튼 → 수준 고르기 그림 한 장 → 쉬운 화면 "오늘 이거 하나" →
// 따라 하기 타이머 → 끝난 뒤 느낌 한 번 → 시간 도장. 가입 없이 기기에 기록. 화면은 components/easy.
import type { Metadata } from "next";
import { StartFlow } from "@/components/easy/StartFlow";
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "러닝 초보, 걷기부터 30분 달리기까지",
  description: "쉬지 않고 몇 분 뛸 수 있는지만 고르면 오늘 할 것 하나가 나와요. 걷다 뛰다부터 30분 달리기까지 타이머로 따라 해요.",
  path: "/start/",
});

export default function StartPage() {
  return (
    <AppShell active="train" tools={false} mainClassName="ez-main">
      <StartFlow />
      <BreadcrumbLd items={[{ name: "처음 달리기", path: "/start/" }]} />
    </AppShell>
  );
}
