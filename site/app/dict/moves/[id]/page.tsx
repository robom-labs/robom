// 동작 쪽(/dict/moves/<id>/, ⑱-17): 그림(있으면) · 쓰는 근육 · 하는 법 · 흔한 실수 · 더 쉽게/더 어렵게(서로 링크) · 이 동작이 든 루틴.
// 60쪽을 굽는다(generateStaticParams). 폰에서 동작 칸 카드를 누르면 여기로 와요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArrowRight } from "@/components/icons";
import { MoveDetail } from "@/components/moves/MoveParts";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/ds";
import { doseText, MOVE_GROUP_NAME, moveOf, MOVES, MOVES_PATH, movePath, muscleName } from "@/lib/moves";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import "@/components/moves/moves.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return MOVES.map((move) => ({ id: move.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const move = moveOf((await params).id);
  if (!move) return {};
  return pageMeta({
    title: `${move.name} 하는 법 · 동작 사전`,
    description: `${move.name}: ${MOVE_GROUP_NAME[move.group]} 동작 · 쓰는 근육 ${move.muscles.map(muscleName).join(", ")} · 기준 ${doseText(move)}. 흔한 실수는 ${move.mistake}.`,
    path: movePath(move.id),
  });
}

export default async function MovePage({ params }: { params: Promise<{ id: string }> }) {
  const move = moveOf((await params).id);
  if (!move) notFound();
  return (
    <AppShell active="dict">
      <PageHeader
        breadcrumb={[{ label: "러닝 사전", href: "/dict/" }, { label: "동작", href: MOVES_PATH }, { label: move.name }]}
        title={move.name}
      />
      <div className="mv-page">
        <MoveDetail move={move} level={2} />
        <p className="mv-page-more">
          <Button href={`${MOVES_PATH}?g=${move.group}`} variant="secondary" iconEnd={<IconArrowRight size={18} />}>{MOVE_GROUP_NAME[move.group]} 동작 모두</Button>
        </p>
      </div>
      <JsonLd graph={[
        breadcrumbList([{ name: "러닝 사전", path: "/dict/" }, { name: "동작 사전", path: MOVES_PATH }, { name: move.name, path: movePath(move.id) }]),
      ]} />
    </AppShell>
  );
}
