// 맞춤 플랜 만들기(/plan/new): 거리·목표 기록·대회 날·주 횟수·지금 실력을 고르면 브라우저에서 바로 플랜을 짜서 보여 준다.
// 저장은 미리 보기(새 앱이 나오면 저장된다). LAYOUT_MAP "5. 플랜" · 보드 PlanMaker·PlanPreview.
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { DIST_GROUP, DISTS, type Dist } from "@/data/plan-maker";
import { RACES, RACES_TODAY, upcomingRaces } from "@/data/races";
import { pageMeta } from "@/lib/seo";
import { PlanMaker, type RacePick } from "./PlanMaker";
import "../plan.css";

export const metadata: Metadata = pageMeta({
  title: "맞춤 플랜 만들기",
  description: "목표 거리와 기록, 대회 날, 주 몇 번 달릴지, 지금 실력을 고르면 바탕부터 줄이기까지 주마다 할 일을 바로 짜 주는 로봄 맞춤 플랜 만들기예요.",
  path: "/plan/new/",
  index: false,
});

// 대회 날 빠른 고르기: 진짜 대회 자료에서 거리마다 다가오는 대회(가벼운 모양만 브라우저로 보낸다).
const upcoming = upcomingRaces(RACES.filter((race) => race.kind === "road"), RACES_TODAY).sort((a, b) => (a.date! < b.date! ? -1 : 1));
const RACE_PICKS = Object.fromEntries(DISTS.map((dist) => [dist, upcoming.filter((race) => race.distances.some((item) => item.group === DIST_GROUP[dist])).slice(0, 40).map((race) => ({ id: race.id, name: race.name, date: race.date!, place: [race.sido, race.city].filter(Boolean).join(" ") }))])) as Record<Dist, RacePick[]>;

export default function PlanNewPage() {
  return (
    <AppShell active="plan" preview>
      <PlanMaker races={RACE_PICKS} />
    </AppShell>
  );
}
