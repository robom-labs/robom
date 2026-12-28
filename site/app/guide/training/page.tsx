// 러닝 훈련 계획 모음(PLAN_355): "마라톤 훈련 프로그램", "마라톤 훈련 종류".
import type { Metadata } from "next";
import { Landing } from "@/components/seo/Landing";
import { WeekPlan, daysOf, weekExamples } from "@/components/seo/WeekPlan";
import { A, SectionTitle } from "@/components/ui";
import { WEEK_LINKS } from "@/lib/search-links";
import { pageMeta } from "@/lib/seo";

const PATH = "/guide/training/";
export const metadata: Metadata = pageMeta({
  title: "마라톤 훈련 프로그램, 한 주 10~100km",
  description: "한 주에 뛸 거리만 고르면 이지런, 템포런, 인터벌, 롱런을 요일마다 나눠요. 10km부터 100km까지 러닝 훈련 계획 예시를 봐요.",
  path: PATH,
});
const KINDS = [["easy-run", "이지런", "옆 사람과 말할 수 있는 속도로 편하게"], ["long-run", "롱런", "한 주에서 가장 길게, 천천히"], ["tempo-run", "템포런", "조금 힘든 속도로 20~40분"], ["interval", "인터벌", "빠르게와 천천히를 번갈아"]] as const;

export default function TrainingPage() {
  return (
    <Landing active="train" path={PATH} title="러닝 훈련 계획" crumbs={[{ label: "훈련", href: "/train/" }]}
      answer={<><b>한 주에 뛸 거리</b>를 먼저 정하고 요일로 나눠요. 빠른 날은 하루, 나머지는 편하게 뛰어요.</>}
      rows={[{ name: "한 주", links: WEEK_LINKS }, { name: "대회", links: [{ href: "/races/distance/10k/", label: "10km 대회" }, { href: "/races/distance/half/", label: "하프 대회" }, { href: "/races/distance/full/", label: "풀코스 대회" }] }]}>
      {[20, 40, 60].map((km) => (
        <section key={km} className="cx-sec" aria-labelledby={`k${km}`}>
          <SectionTitle id={`k${km}`}>한 주 {km}km, {daysOf(weekExamples(km)[0])}일</SectionTitle>
          <WeekPlan week={weekExamples(km)[0]} />
        </section>
      ))}
      <section className="cx-sec" aria-labelledby="kinds">
        <SectionTitle id="kinds">마라톤 훈련 종류</SectionTitle>
        <ul className="cx-list">{KINDS.map(([id, name, what]) => <li key={id}><A href={`/dict/${id}/`}>{name}</A><span>{what}</span></li>)}</ul>
      </section>
    </Landing>
  );
}
