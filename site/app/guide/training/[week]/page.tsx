// 한 주 거리 하나에 한 쪽(PLAN_355): "한 주 30km 러닝 훈련 계획".
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/seo/Landing";
import { WeekPlan, daysOf, weekExamples } from "@/components/seo/WeekPlan";
import { SectionTitle } from "@/components/ui";
import { WEEK_LINKS } from "@/lib/search-links";
import { WEEKS } from "@/lib/search-slugs.mjs";
import { pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => WEEKS.map((km) => ({ week: `${km}km` }));
type Params = { params: Promise<{ week: string }> };
const find = (slug: string) => WEEKS.find((km) => `${km}km` === slug);
const sumOf = (km: number) => { const runs = weekExamples(km)[0].flat(), of = (n: string) => runs.filter((r) => r.n === n).reduce((t, r) => t + r.km, 0), fast = runs.find((r) => r.seg); return { long: of("롱런"), easy: of("이지런"), fast }; };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const km = find((await params).week);
  if (!km) return {};
  const s = sumOf(km);
  return pageMeta({
    title: `한 주 ${km}km 러닝 훈련 계획, ${daysOf(weekExamples(km)[0])}일 예시`,
    description: `한 주 ${km}km를 롱런 ${s.long}km, 이지런 ${s.easy}km${s.fast ? `, ${s.fast.n} ${s.fast.km}km` : ""}로 나눈 요일별 계획이에요. 로봄에서 뛰는 요일과 거리를 바꾸면 바로 다시 나눠요.`,
    path: `/guide/training/${km}km/`,
  });
}

export default async function WeekPage({ params }: Params) {
  const km = find((await params).week);
  if (!km) notFound();
  const s = sumOf(km);
  return (
    <Landing active="train" path={`/guide/training/${km}km/`} title={`한 주 ${km}km 훈련 계획`} crumbs={[{ label: "훈련", href: "/train/" }, { label: "러닝 훈련 계획", href: "/guide/training/" }]}
      answer={<>롱런 <b>{s.long}km</b>, 이지런 <b>{s.easy}km</b>{s.fast ? <>, {s.fast.n} <b>{s.fast.km}km</b></> : null}로 나눠요. <span className="nowrap">한 달이면 {km * 4}km쯤이에요.</span></>}
      rows={[{ name: "한 주", links: WEEK_LINKS }, { name: "용어", links: [{ href: "/dict/easy-run/", label: "이지런" }, { href: "/dict/long-run/", label: "롱런" }, { href: "/dict/tempo-run/", label: "템포런" }, { href: "/dict/interval/", label: "인터벌" }] }, { name: "내 계획", links: [{ href: "/train/", label: "내 거리로 짜기" }] }]}>
      {weekExamples(km).map((week, i) => (
        <section key={i} className="cx-sec" aria-labelledby={`e${i}`}>
          <SectionTitle id={`e${i}`}>{daysOf(week)}일 뛰는 주{i && daysOf(week) === daysOf(weekExamples(km)[0]) ? ", 다른 요일" : ""}</SectionTitle>
          <WeekPlan week={week} />
        </section>
      ))}
    </Landing>
  );
}
