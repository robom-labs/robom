// 옛 주소: 열면 곧바로 훈련 › 프로그램(/train/#program)으로 넘겨요(QA U4 · lib/train-week/race-link). 아래 옛 화면 코드는 지우지 않고 둬요.
// 맞춤 플랜 만들기(/plan/new): 거리·목표 기록·대회 날·주 횟수·지금 실력을 고르면 브라우저에서 바로 플랜을 짜서 보여 준다.
// ?step= 이면 플랜 시작하기 4단계. 저장은 이 기기(lib/plan-store) → 내 플랜 판. 회원도 같은 화면(미리 보기 가림 없음).
import type { Metadata } from "next";
import { AppShell } from "@/components/shell";
import { DIST_GROUP, DISTS, type Dist } from "@/data/plan-maker";
import { RACES, RACES_TODAY, upcomingRaces } from "@/data/races";
import { pageMeta } from "@/lib/seo";
import { OLD_PLAN_SCRIPT } from "@/lib/train-week/race-link";
import type { RacePick } from "./PlanMaker";
import { PlanNew } from "./PlanNew";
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
    <AppShell active="plan">
      <script dangerouslySetInnerHTML={{ __html: OLD_PLAN_SCRIPT }} />
      <PlanNew races={RACE_PICKS} />
    </AppShell>
  );
}
