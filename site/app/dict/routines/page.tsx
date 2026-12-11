// 루틴 쪽(/dict/routines/, ⑱-17 · 판 Move ③ · ⑤): 처음부터 들어 있는 루틴 24 + 내 루틴(기기) · 열어서 고치기.
// 굽는 쪽에는 묶음 칩과 루틴 목록만(고친 것은 기기에만 있어 브라우저가 그려요). ?r=<루틴 id> 로 바로 열기.
import { JsonLd } from "@/components/seo/JsonLd";
import { DictSwitch } from "@/components/moves/DictSwitch";
import { RoutineScreen } from "@/components/moves/RoutineScreen";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { ROUTINE_LIST, ROUTINES_PATH } from "@/lib/moves";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import "@/components/dict/dict.css";
import "@/components/moves/moves.css";

export const metadata = pageMeta({
  title: "루틴 고치기 · 준비 운동 · 마무리 · 드릴 · 근력 루틴",
  description: `처음부터 들어 있는 루틴 ${ROUTINE_LIST.length}개(준비 운동 · 마무리 · 드릴 · 근력)를 열어 순서 · 횟수 · 세트 · 쉬는 시간을 내게 맞게 고치고 기기에 저장해요.`,
  path: ROUTINES_PATH,
});

export default function RoutinesPage() {
  return (
    <AppShell active="dict">
      <PageHeader breadcrumb={[{ label: "러닝 사전", href: "/dict/" }, { label: "루틴" }]} title="루틴 고치기" />
      <DictSwitch current={ROUTINES_PATH} />
      <RoutineScreen />
      <JsonLd graph={[breadcrumbList([{ name: "러닝 사전", path: "/dict/" }, { name: "루틴 고치기", path: ROUTINES_PATH }])]} />
    </AppShell>
  );
}
