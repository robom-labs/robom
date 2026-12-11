// 러닝 사전 "동작" 칸(/dict/moves/, ⑱-17 · 판 Move ④): 묶음 5 · 근육 · 목적 · 도구로 거르기 · 카드 · 자세히.
// 목록은 서버에서 다 그려 두고(동작 쪽 60개 주소를 검색엔진이 봄) 거르기 · 옆 칸 자세히만 브라우저에서.
import { JsonLd } from "@/components/seo/JsonLd";
import { DictSwitch } from "@/components/moves/DictSwitch";
import { MoveBrowser } from "@/components/moves/MoveBrowser";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { MOVES, MOVES_PATH, movePath } from "@/lib/moves";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/dict/dict.css";
import "@/components/moves/moves.css";

export const metadata = pageMeta({
  title: "동작 사전 · 러너 준비 운동 · 드릴 · 근력 · 스트레칭",
  description: `러너가 하는 동작 ${MOVES.length}개(준비 운동 · 드릴 · 근력 · 스트레칭 · 폼롤러)를 쓰는 근육 · 목적 · 도구로 찾아요. 횟수 · 세트 기준과 흔한 실수, 더 쉬운 · 더 어려운 동작까지.`,
  path: MOVES_PATH,
});

export default function MovesPage() {
  return (
    <AppShell active="dict">
      <PageHeader breadcrumb={[{ label: "러닝 사전", href: "/dict/" }, { label: "동작" }]} title="동작 사전" />
      <DictSwitch current={MOVES_PATH} />
      <MoveBrowser />
      <JsonLd graph={[
        {
          "@type": "ItemList", name: "로봄 동작 사전", url: `${SITE_ORIGIN}${MOVES_PATH}`,
          itemListElement: MOVES.map((move, index) => ({ "@type": "ListItem", position: index + 1, name: move.name, url: `${SITE_ORIGIN}${movePath(move.id)}` })),
        },
        breadcrumbList([{ name: "러닝 사전", path: "/dict/" }, { name: "동작 사전", path: MOVES_PATH }]),
      ]} />
    </AppShell>
  );
}
