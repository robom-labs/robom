"use client";
// 내 플랜(/plan/): 머리줄(내 플랜 이름 · 이번 주 분 · 플랜 시작하기 또는 그만두기) + 내 플랜 판 + 플랜 고르기.
import { IconArrowRight } from "@/components/icons";
import { Button, PageHeader } from "@/components/ui";
import { PlanDay } from "@/components/plan-day/PlanDay";
import { PlanGallery } from "./PlanGallery";

export function PlanBoard() {
  return (
    <>
      <PlanDay
        header={({ planName, weekMin, onQuit }) => (
          <PageHeader
            title="내 플랜"
            meta={<span className="pd-head-meta">{planName ? <b>{planName}</b> : null}<span>이번 주 <b className="num">{weekMin}</b>분</span></span>}
            action={onQuit ? (
              <>
                <Button href="/plan/new/">새 플랜</Button>
                <Button onClick={onQuit}>그만두기</Button>
              </>
            ) : (
              <>
                <Button href="/plan/new/">맞춤 만들기</Button>
                <Button variant="primary" href="/plan/new/?step=1">플랜 시작하기<IconArrowRight size={18} /></Button>
              </>
            )}
          />
        )}
      />
      <PlanGallery current={null} />
    </>
  );
}
