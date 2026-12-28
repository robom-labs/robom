// 동작 쪽(/dict/moves/<id>/, ⑱-17): 그림(있으면) · 쓰는 근육 · 하는 법 3줄 · 흔한 실수 · 더 쉽게/더 어렵게(서로 링크).
// 사전 133동작마다 한 쪽을 굽는다(generateStaticParams). 러닝 사전 › 동작(/dict/#moves) 카드를 누르면 여기로 와요.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArrowRight } from "@/components/icons";
import { MoveDetail } from "@/components/moves/MoveDetail";
import { JsonLd } from "@/components/seo/JsonLd";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/ds";
import { DICT_PATH, doseText, groupName, MOVE_LIST, moveById, MOVES_LIST_HREF, movePath, muscleName } from "@/lib/moves";
import { breadcrumbList, pageMeta } from "@/lib/seo";
import "@/components/moves/moves.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return MOVE_LIST.map((move) => ({ id: move.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const move = moveById((await params).id);
  if (!move) return {};
  return pageMeta({
    title: `${move.name} 하는 법, 러닝 동작 사전`,
    description: `${move.name}: ${groupName(move.group)} 동작 · 쓰는 근육 ${move.muscles.map(muscleName).join(", ")} · 기준 ${doseText(move)}. 흔한 실수는 ${move.mistake}.`,
    path: movePath(move.id),
  });
}

export default async function MovePage({ params }: { params: Promise<{ id: string }> }) {
  const move = moveById((await params).id);
  if (!move) notFound();
  return (
    <AppShell active="dict">
      <PageHeader
        breadcrumb={[{ label: "러닝 사전", href: DICT_PATH }, { label: "동작", href: MOVES_LIST_HREF }, { label: move.name }]}
        title={move.name}
      />
      <div className="mv-page">
        <MoveDetail move={move} />
        <p className="mv-page-more">
          <Button href={MOVES_LIST_HREF} variant="secondary" iconEnd={<IconArrowRight size={18} />}>동작 모두</Button>
        </p>
      </div>
      <JsonLd graph={[
        breadcrumbList([{ name: "러닝 사전", path: DICT_PATH }, { name: move.name, path: movePath(move.id) }]),
      ]} />
    </AppShell>
  );
}
